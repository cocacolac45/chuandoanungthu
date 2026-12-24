from pathlib import Path
from typing import Literal
from time import perf_counter
from threading import Lock
from functools import lru_cache

import json
import joblib
import numpy as np

from fastapi import FastAPI, HTTPException, Request
from fastapi.staticfiles import StaticFiles
from fastapi.responses import (
    FileResponse,
    RedirectResponse,
    JSONResponse
)

from pydantic import BaseModel, Field

from sklearn.datasets import load_breast_cancer

from sklearn.model_selection import (
    train_test_split,
    StratifiedKFold,
    cross_val_score
)

from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline
from sklearn.svm import SVC

from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    confusion_matrix,
    roc_auc_score,
    roc_curve
)

from app.auth import (
    router as auth_router,
    init_db,
    get_current_user,
    is_guest
)


# ========================================
# DUONG DAN
# ========================================

BASE_DIR = Path(__file__).resolve().parents[1]

MODEL_PATH = (
    BASE_DIR / "artifacts" / "breast_cancer_svm.joblib"
)

META_PATH = (
    BASE_DIR / "artifacts" / "metadata.json"
)

FRONTEND_DIR = BASE_DIR / "frontend"


# ========================================
# LOAD MODEL VA METADATA
# ========================================

model = joblib.load(MODEL_PATH)

with open(META_PATH, "r", encoding="utf-8") as f:
    metadata = json.load(f)

RS = metadata.get("random_state", 110)

evaluation_lock = Lock()


# ========================================
# LOAD DATASET
# ========================================

dataset = load_breast_cancer()

X = dataset.data
y = dataset.target

X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.2,
    stratify=y,
    random_state=RS
)


# ========================================
# FASTAPI
# ========================================

app = FastAPI(
    title="Breast Cancer SVM API",
    version=metadata["model_version"],
    description="Educational demonstration only"
)

app.mount(
    "/static",
    StaticFiles(directory=FRONTEND_DIR),
    name="static"
)


# ========================================
# DATABASE VA AUTHENTICATION
# ========================================

init_db()

app.include_router(auth_router)


# ========================================
# REQUEST VA RESPONSE
# ========================================

class PredictionRequest(BaseModel):

    features: dict[str, float] = Field(
        ...,
        description="Exactly 30 named numeric features"
    )


class PredictionResponse(BaseModel):

    predicted_class: int
    predicted_label: str

    probability_malignant: float
    probability_benign: float

    model_version: str
    warning: str


class EvaluationRequest(BaseModel):

    kernel: Literal[
        "linear",
        "poly",
        "rbf",
        "sigmoid"
    ] = "rbf"

    C: float = Field(
        default=10,
        ge=0.01,
        le=100
    )

    gamma: Literal[
        "scale",
        "auto"
    ] | float = 0.001

    degree: int = Field(
        default=3,
        ge=2,
        le=5
    )


# ========================================
# BUILD FEATURE VECTOR
# ========================================

def build_vector(
    payload: PredictionRequest
) -> np.ndarray:

    expected = metadata["feature_names"]

    received = set(payload.features)

    missing = sorted(set(expected) - received)

    extra = sorted(received - set(expected))

    if missing or extra:

        raise HTTPException(
            status_code=422,
            detail={
                "missing": missing,
                "extra": extra
            }
        )

    values = np.array(
        [[payload.features[name] for name in expected]],
        dtype=float
    )

    if not np.isfinite(values).all():

        raise HTTPException(
            status_code=422,
            detail="Features must be finite numbers"
        )

    return values


# ========================================
# HEALTH
# ========================================

@app.get("/health")
def health():

    return {
        "status": "ok",
        "model_loaded": model is not None,
        "model_version": metadata["model_version"]
    }


# ========================================
# METADATA
# ========================================

@app.get("/metadata")
def get_metadata():

    return metadata


# ========================================
# MODEL EVALUATION
# ========================================

@app.post("/evaluate")
def evaluate_model(payload: EvaluationRequest):

    kernel = payload.kernel

    C = payload.C

    gamma = payload.gamma

    degree = payload.degree

    if isinstance(gamma, float):

        if not np.isfinite(gamma) or not (
            0.0001 <= gamma <= 1
        ):

            raise HTTPException(
                status_code=422,
                detail="Gamma must be between 0.0001 and 1"
            )

    if not evaluation_lock.acquire(blocking=False):

        raise HTTPException(
            status_code=429,
            detail="Another evaluation is running"
        )

    try:

        start_time = perf_counter()

        # --------------------------------
        # TAO PIPELINE
        # --------------------------------

        pipeline = Pipeline([

            (
                "scaler",
                StandardScaler()
            ),

            (
                "svc",
                SVC(
                    kernel=kernel,
                    C=C,
                    gamma=gamma,
                    degree=degree,
                    probability=True,
                    class_weight="balanced",
                    random_state=RS,
                    cache_size=100
                )
            )

        ])

        # --------------------------------
        # CROSS VALIDATION
        # --------------------------------

        cv = StratifiedKFold(
            n_splits=5,
            shuffle=True,
            random_state=RS
        )

        cv_scores = cross_val_score(
            pipeline,
            X_train,
            y_train,
            cv=cv,
            scoring="recall_macro",
            n_jobs=1,
            error_score="raise"
        )

        # --------------------------------
        # TRAIN MODEL
        # --------------------------------

        pipeline.fit(
            X_train,
            y_train
        )

        training_time = (
            perf_counter() - start_time
        )

        # --------------------------------
        # PREDICTION
        # --------------------------------

        pred = pipeline.predict(X_test)

        proba = pipeline.predict_proba(X_test)

        classes = list(
            pipeline.named_steps["svc"].classes_
        )

        malignant_index = classes.index(0)

        proba_malignant = proba[
            :,
            malignant_index
        ]

        # --------------------------------
        # CONFUSION MATRIX
        # --------------------------------

        cm = confusion_matrix(
            y_test,
            pred,
            labels=[0, 1]
        )

        tp = int(cm[0, 0])

        fn = int(cm[0, 1])

        fp = int(cm[1, 0])

        tn = int(cm[1, 1])

        # --------------------------------
        # METRICS
        # --------------------------------

        accuracy = accuracy_score(
            y_test,
            pred
        )

        precision = precision_score(
            y_test,
            pred,
            pos_label=0,
            zero_division=0
        )

        sensitivity = recall_score(
            y_test,
            pred,
            pos_label=0,
            zero_division=0
        )

        specificity = recall_score(
            y_test,
            pred,
            pos_label=1,
            zero_division=0
        )

        f1 = f1_score(
            y_test,
            pred,
            pos_label=0,
            zero_division=0
        )

        y_binary = (
            y_test == 0
        ).astype(int)

        roc_auc = roc_auc_score(
            y_binary,
            proba_malignant
        )

        # --------------------------------
        # ROC CURVE
        # --------------------------------

        fpr, tpr, _ = roc_curve(
            y_binary,
            proba_malignant
        )

        # --------------------------------
        # RETURN RESULT
        # --------------------------------

        return {

            "model_name": f"SVM - {kernel.upper()}",

            "parameters": {

                "kernel": kernel,

                "C": C,

                "gamma": (
                    None
                    if kernel == "linear"
                    else gamma
                ),

                "degree": (
                    degree
                    if kernel == "poly"
                    else None
                )

            },

            "dataset": {

                "total_samples": int(len(X)),

                "train_samples": int(len(X_train)),

                "test_samples": int(len(X_test)),

                "features": int(X.shape[1]),

                "random_state": RS

            },

            "metrics": {

                "accuracy": float(accuracy),

                "cv_score": float(cv_scores.mean()),

                "cv_std": float(cv_scores.std()),

                "precision": float(precision),

                "sensitivity": float(sensitivity),

                "specificity": float(specificity),

                "f1_score": float(f1),

                "roc_auc": float(roc_auc),

                "training_time": float(training_time)

            },

            "confusion_matrix": {

                "matrix": cm.tolist(),

                "tp": tp,

                "fn": fn,

                "fp": fp,

                "tn": tn

            },

            "roc_curve": {

                "fpr": fpr.tolist(),

                "tpr": tpr.tolist()

            },

            "cv_scores": cv_scores.tolist(),

            "warning": metadata["warning"]

        }

    finally:

        evaluation_lock.release()


# ========================================
# PREDICT
# ========================================

@app.post(
    "/predict",
    response_model=PredictionResponse
)
def predict(payload: PredictionRequest):

    x = build_vector(payload)

    predicted_class = int(
        model.predict(x)[0]
    )

    probabilities = model.predict_proba(x)[0]

    classes = list(
        model.named_steps["svc"].classes_
    )

    probability_map = {

        int(c): float(p)

        for c, p in zip(
            classes,
            probabilities
        )

    }

    return PredictionResponse(

        predicted_class=predicted_class,

        predicted_label=metadata[
            "class_mapping"
        ][str(predicted_class)],

        probability_malignant=probability_map[0],

        probability_benign=probability_map[1],

        model_version=metadata[
            "model_version"
        ],

        warning=metadata[
            "warning"
        ]

    )


# ========================================
# HOME PAGE
# ========================================

@app.get("/")
def root():

    return FileResponse(
        FRONTEND_DIR / "index.html"
    )


# ========================================
# INTERACTIVE SVM PREDICTION
# ========================================

interactive_data = load_breast_cancer()

interactive_X = interactive_data.data

interactive_y = interactive_data.target

INTERACTIVE_RS = int(
    metadata.get("random_state", 110)
)

interactive_train, interactive_test = train_test_split(
    np.arange(len(interactive_y)),
    test_size=0.2,
    random_state=INTERACTIVE_RS,
    stratify=interactive_y
)


# ========================================
# INTERACTIVE REQUEST
# ========================================

class InteractivePredictionRequest(BaseModel):

    features: dict[str, float]

    kernel: Literal[
        "linear",
        "poly",
        "rbf",
        "sigmoid"
    ] = "rbf"

    C: float = Field(
        default=10,
        ge=0.01,
        le=100
    )

    gamma: Literal[
        "scale",
        "auto"
    ] | float = 0.001

    degree: int = Field(
        default=3,
        ge=2,
        le=5
    )


# ========================================
# INTERACTIVE MODEL CACHE
# ========================================

@lru_cache(maxsize=16)
def get_interactive_model(kernel, C, gamma, degree):

    pipeline = Pipeline([

        (
            "scaler",
            StandardScaler()
        ),

        (
            "svc",
            SVC(
                kernel=kernel,
                C=C,
                gamma=gamma,
                degree=degree,
                probability=True,
                class_weight="balanced",
                random_state=INTERACTIVE_RS,
                cache_size=100
            )
        )

    ])

    pipeline.fit(
        interactive_X[interactive_train],
        interactive_y[interactive_train]
    )

    return pipeline


# ========================================
# GET SAMPLE DATA
# ========================================

@app.get("/sample/{label}")
def get_sample(
    label: Literal["benign", "malignant", "random"]
):

    if label == "random":

        candidates = interactive_test

    else:

        target = 1 if label == "benign" else 0

        candidates = interactive_test[
            interactive_y[interactive_test] == target
        ]

    index = int(np.random.choice(candidates))

    features = {

        name: float(value)

        for name, value in zip(
            interactive_data.feature_names,
            interactive_X[index]
        )
    }

    actual_label = (
        "benign"
        if interactive_y[index] == 1
        else "malignant"
    )

    return {

        "sample_id": f"WDBC-{index + 1:03d}",

        "features": features,

        "actual_label": actual_label,

        "source": "Wisconsin Diagnostic Breast Cancer"
    }


# ========================================
# INTERACTIVE PREDICT API
# ========================================

@app.post("/predict-interactive")
def predict_interactive(
    payload: InteractivePredictionRequest
):

    names = metadata["feature_names"]

    missing = [

        name for name in names

        if name not in payload.features
    ]

    extra = [

        name for name in payload.features

        if name not in names
    ]

    if missing or extra:

        raise HTTPException(
            status_code=400,
            detail="Invalid feature names"
        )

    vector = np.array([

        payload.features[name]

        for name in names

    ], dtype=float).reshape(1, -1)

    if not np.isfinite(vector).all():

        raise HTTPException(
            status_code=400,
            detail="Features must be finite numbers"
        )

    gamma = payload.gamma

    if isinstance(gamma, (float, int)):

        if not np.isfinite(gamma):

            raise HTTPException(
                status_code=400,
                detail="Invalid Gamma"
            )

        if not 0.0001 <= gamma <= 1:

            raise HTTPException(
                status_code=400,
                detail="Gamma must be between 0.0001 and 1"
            )

    if payload.kernel == "linear":

        gamma = "scale"

    degree = (
        payload.degree
        if payload.kernel == "poly"
        else 3
    )

    selected_model = get_interactive_model(
        payload.kernel,
        payload.C,
        gamma,
        degree
    )

    prediction = int(
        selected_model.predict(vector)[0]
    )

    probabilities = selected_model.predict_proba(
        vector
    )[0]

    classes = selected_model.named_steps[
        "svc"
    ].classes_

    probability_map = {

        int(cls): float(prob)

        for cls, prob in zip(
            classes,
            probabilities
        )
    }

    return {

        "predicted_class": prediction,

        "predicted_label": (
            "malignant"
            if prediction == 0
            else "benign"
        ),

        "probability_malignant": probability_map[0],

        "probability_benign": probability_map[1],

        "parameters": {

            "kernel": payload.kernel,

            "C": payload.C,

            "gamma": (
                None
                if payload.kernel == "linear"
                else gamma
            ),

            "degree": (
                degree
                if payload.kernel == "poly"
                else None
            )
        },

        "warning": (
            "Educational use only; "
            "not a medical diagnosis."
        )
    }


# ========================================
# LOGIN PAGE
# ========================================

@app.get("/login")
def login_page(request: Request):

    user = get_current_user(request)

    # Tai khoan da dang nhap
    # se duoc chuyen den trang chu

    if user:

        return RedirectResponse(
            url="/",
            status_code=303
        )

    # Khach van co the mo trang dang nhap
    # de dang nhap hoac dang ky tai khoan

    response = FileResponse(
        FRONTEND_DIR / "login.html"
    )

    response.headers["Cache-Control"] = "no-store"

    return response


# ========================================
# AUTHENTICATION MIDDLEWARE
# ========================================

@app.middleware("http")
async def authentication_middleware(
    request: Request,
    call_next
):

    path = request.url.path

    method = request.method.upper()


    # ====================================
    # PUBLIC ROUTES
    # ====================================

    public_routes = {

        ("GET", "/login"),

        ("POST", "/auth/login"),

        ("POST", "/auth/register"),

        ("POST", "/auth/logout"),

        ("POST", "/auth/guest"),

        ("GET", "/health"),

        ("GET", "/favicon.ico")

    }


    # ====================================
    # GUEST ROUTES
    # ====================================

    guest_routes = {

        ("GET", "/"),

        ("GET", "/metadata"),

        ("GET", "/auth/me"),

        ("POST", "/predict"),

        ("POST", "/predict-interactive"),

        ("POST", "/evaluate")

    }


    # ====================================
    # ALLOW PUBLIC ACCESS
    # ====================================

    if (
        (method, path) in public_routes
        or path.startswith("/static/")
    ):

        return await call_next(request)


    # ====================================
    # CHECK REGISTERED USER
    # ====================================

    user = get_current_user(request)

    if user:

        request.state.user = user

        request.state.is_guest = False

        response = await call_next(request)

        response.headers["Cache-Control"] = "no-store"

        return response


    # ====================================
    # CHECK GUEST MODE
    # ====================================

    if is_guest(request):

        allowed = (

            (method, path) in guest_routes

            or (

                method == "GET"

                and path in {

                    "/sample/benign",

                    "/sample/malignant",

                    "/sample/random"

                }

            )

        )

        if not allowed:

            return JSONResponse(

                status_code=403,

                content={

                    "detail": (
                        "Chức năng này yêu cầu "
                        "đăng nhập tài khoản."
                    )

                }
            )

        request.state.user = None

        request.state.is_guest = True

        response = await call_next(request)

        response.headers["Cache-Control"] = "no-store"

        return response


    # ====================================
    # NO LOGIN AND NO GUEST SESSION
    # ====================================

    if path == "/":

        return RedirectResponse(

            url="/login",

            status_code=303

        )

    return JSONResponse(

        status_code=401,

        content={

            "detail": (
                "Vui lòng đăng nhập hoặc "
                "truy cập với tư cách khách "
                "để sử dụng hệ thống."
            )

        }

    )
