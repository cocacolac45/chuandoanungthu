"use strict";

const $ = id => document.getElementById(id);

let STORAGE_KEY = null;
let currentUser = null;
let isGuest = false;

const kernelNames = {
    linear: "Linear",
    poly: "Polynomial",
    rbf: "RBF",
    sigmoid: "Sigmoid"
};

const kernelDescriptions = {
    linear: "Phân loại bằng siêu phẳng tuyến tính.",
    poly: "Phân loại bằng hàm nhân đa thức.",
    rbf: "Phân loại phi tuyến bằng hàm nhân Gaussian.",
    sigmoid: "Phân loại bằng hàm nhân sigmoid."
};

let metadata = null;
let featureNames = [];
let sampleId = null;
let actualLabel = null;
let history = [];
let busy = false;


/* =========================================
   UTILITY FUNCTIONS
========================================= */

function escapeHTML(value) {

    return String(value ?? "").replace(
        /[&<>"']/g,
        char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]
    );
}


function percent(value) {

    return (Number(value) * 100).toFixed(2) + "%";
}


function labelName(label) {

    if (label === "benign") {
        return "Lành tính";
    }

    if (label === "malignant") {
        return "Ác tính";
    }

    return "Chưa biết";
}


function createId() {

    if (window.crypto && crypto.randomUUID) {
        return crypto.randomUUID();
    }

    return Date.now().toString(36)
        + Math.random().toString(36).slice(2);
}


async function requestJSON(url, options = {}) {

    const response = await fetch(url, {
        credentials: "same-origin",
        ...options
    });

    if (response.status === 401) {

        window.location.replace("/login");

        throw new Error(
            "Phiên truy cập đã hết hạn."
        );
    }

    if (!response.ok) {

        let message = "HTTP " + response.status;

        try {

            const data = await response.json();

            message = typeof data.detail === "string"
                ? data.detail
                : JSON.stringify(data.detail);

        } catch (_) {}

        throw new Error(message);
    }

    return response.json();
}


/* =========================================
   SAMPLE INPUTS
========================================= */

function renderFeatures() {

    const groups = [
        {
            name: "Mean — Giá trị trung bình",
            features: featureNames.slice(0, 10)
        },
        {
            name: "SE — Sai số chuẩn",
            features: featureNames.slice(10, 20)
        },
        {
            name: "Worst — Nhóm giá trị lớn nhất",
            features: featureNames.slice(20, 30)
        }
    ];

    $("featureGroups").innerHTML = groups.map(
        (group, index) => `

        <details class="feature-group"
                 ${index === 0 ? "open" : ""}>

            <summary>
                ${group.name} — 10 đặc trưng
            </summary>

            <div class="feature-grid">

                ${group.features.map(name => {

                    const i = featureNames.indexOf(name);

                    return `
                        <div class="input-card">

                            <label for="feature-${i}">
                                ${escapeHTML(name)}
                            </label>

                            <input
                                type="number"
                                id="feature-${i}"
                                step="any"
                                min="0"
                                placeholder="Nhập giá trị"
                                required
                            >

                        </div>
                    `;

                }).join("")}

            </div>

        </details>

    `).join("");

    featureNames.forEach((name, index) => {

        $("feature-" + index).addEventListener(
            "input",
            () => {

                sampleId = null;
                actualLabel = null;

                updateSampleInfo();
            }
        );
    });
}


function updateSampleInfo() {

    const count = featureNames.filter(
        (_, i) => $("feature-" + i).value !== ""
    ).length;

    $("sampleId").textContent =
        sampleId || "Mẫu mới";

    $("actualLabel").textContent =
        labelName(actualLabel);

    $("featureCount").textContent =
        count + " / " + featureNames.length;
}


function fillFeatures(features) {

    featureNames.forEach((name, index) => {

        $("feature-" + index).value =
            features[name] ?? "";
    });

    updateSampleInfo();
}


async function loadSample(label) {

    if (busy) return;

    try {

        const data = await requestJSON(
            "/sample/" + label
        );

        sampleId = data.sample_id;
        actualLabel = data.actual_label;

        fillFeatures(data.features);

        showMessage(
            "Đã nạp mẫu dữ liệu.",
            "success"
        );

    } catch (error) {

        showMessage(error.message, "error");
    }
}


function clearSample() {

    $("featureForm").reset();

    sampleId = null;
    actualLabel = null;

    updateSampleInfo();
}


function collectFeatures() {

    const features = {};

    featureNames.forEach((name, index) => {

        const input = $("feature-" + index);

        const value = Number(input.value);

        if (
            input.value.trim() === ""
            || !Number.isFinite(value)
            || value < 0
        ) {

            input.closest("details").open = true;

            input.focus();

            throw new Error(
                "Vui lòng nhập giá trị hợp lệ cho " + name
            );
        }

        features[name] = value;
    });

    return features;
}


/* =========================================
   MODEL CONFIGURATION
========================================= */

function selectedKernel() {

    return document.querySelector(
        'input[name="kernel"]:checked'
    ).value;
}


function updateKernel() {

    const kernel = selectedKernel();

    $("gammaGroup").classList.toggle(
        "hidden",
        kernel === "linear"
    );

    $("degreeGroup").classList.toggle(
        "hidden",
        kernel !== "poly"
    );

    $("kernelDescription").textContent =
        kernelDescriptions[kernel];
}


function resetModel() {

    document.querySelector(
        'input[name="kernel"][value="rbf"]'
    ).checked = true;

    $("modelC").value = String(
        metadata?.best_params?.["svc__C"] ?? 10
    );

    $("modelGamma").value = String(
        metadata?.best_params?.["svc__gamma"] ?? 0.001
    );

    $("modelDegree").value = "3";

    updateKernel();
}


function getParameters() {

    const gamma = $("modelGamma").value;

    return {

        kernel: selectedKernel(),

        C: Number($("modelC").value),

        gamma: ["scale", "auto"].includes(gamma)
            ? gamma
            : Number(gamma),

        degree: Number($("modelDegree").value)
    };
}


/* =========================================
   NOTIFICATION
========================================= */

function showMessage(message, type) {

    $("predictionMessage").className =
        "message " + type;

    $("predictionMessage").textContent =
        message;
}


function hideMessage() {

    $("predictionMessage").className =
        "message hidden";
}


function setBusy(value) {

    busy = value;

    $("predictBtn").disabled = value;

    $("predictBtn").textContent = value
        ? "Đang huấn luyện và dự đoán..."
        : "Thực hiện dự đoán";

    document.querySelectorAll(
        "#analysis input, #analysis button, " +
        "#model input, #model select, #resetModel"
    ).forEach(element => {

        element.disabled = value;
    });
}


/* =========================================
   PREDICTION
========================================= */

async function predict() {

    if (busy || !currentUser || !metadata) return;

    hideMessage();

    try {

        const features = collectFeatures();

        const parameters = getParameters();

        const currentSample = sampleId
            || "CUSTOM-" + createId().slice(0, 8);

        const currentActualLabel = actualLabel;

        setBusy(true);

        const result = await requestJSON(
            "/predict-interactive",
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    features,
                    ...parameters
                })
            }
        );

        sampleId = currentSample;

        updateSampleInfo();

        const record = {

            id: createId(),

            timestamp: new Date().toISOString(),

            sample_id: currentSample,

            actual_label: currentActualLabel,

            features,

            parameters: result.parameters,

            predicted_label: result.predicted_label,

            probability_benign:
                result.probability_benign,

            probability_malignant:
                result.probability_malignant
        };


        // Chỉ lưu lịch sử khi có tài khoản

        let saved = false;

        if (!isGuest && STORAGE_KEY) {

            history.unshift(record);

            saved = saveHistory();
        }


        // Khách vẫn được xem kết quả dự đoán

        renderResult(record, saved);

        renderHistory();

        showMessage(
            "Dự đoán hoàn tất.",
            "success"
        );

        $("result").scrollIntoView({
            behavior: "smooth"
        });

    } catch (error) {

        showMessage(
            "Không thể dự đoán: " + error.message,
            "error"
        );

    } finally {

        setBusy(false);
    }
}


/* =========================================
   PREDICTION RESULT
========================================= */

function renderResult(record, saved = true) {

    const benign = record.probability_benign;

    const malignant = record.probability_malignant;

    const isBenign =
        record.predicted_label === "benign";

    const probability = isBenign
        ? benign
        : malignant;

    const p = record.parameters;

    $("emptyResult").classList.add("hidden");

    $("resultContent").classList.remove("hidden");

    $("resultProbability").textContent =
        percent(probability);

    $("resultRingLabel").textContent =
        labelName(record.predicted_label);

    $("resultLabel").textContent =
        "DỰ ĐOÁN " +
        labelName(record.predicted_label).toUpperCase();

    $("resultLabel").style.color = isBenign
        ? "#174c3c"
        : "#b42318";

    $("resultProbability").style.color = isBenign
        ? "#174c3c"
        : "#b42318";

    $("resultSample").textContent =
        "Mẫu: " + record.sample_id;

    $("benignProbability").textContent =
        percent(benign);

    $("malignantProbability").textContent =
        percent(malignant);

    $("probabilityRing").style.background =
        `conic-gradient(
            #34866b 0% ${benign * 100}%,
            #b65c57 ${benign * 100}% 100%
        )`;

    $("resultConfig").textContent =
        `SVM – ${kernelNames[p.kernel]}
         | C = ${p.C}
         | Gamma = ${p.gamma ?? "—"}
         | Degree = ${p.degree ?? "—"}`;


    // Thông báo lưu lịch sử

    $("savedStatus").textContent = isGuest

        ? "Bạn đang ở chế độ khách. Kết quả không được lưu vào lịch sử."

        : saved

            ? "Kết quả đã được lưu vào lịch sử."

            : "Kết quả chưa được lưu lâu dài trên trình duyệt.";
}


/* =========================================
   HISTORY STORAGE
========================================= */

function loadHistory() {

    // Không đọc lịch sử khi là khách

    if (isGuest || !STORAGE_KEY) {
        return [];
    }

    try {

        const data = JSON.parse(
            localStorage.getItem(STORAGE_KEY) || "[]"
        );

        return Array.isArray(data) ? data : [];

    } catch (_) {

        return [];
    }
}


function saveHistory() {

    // Không lưu lịch sử khi là khách

    if (isGuest || !STORAGE_KEY) {
        return false;
    }

    try {

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(history)
        );

        return true;

    } catch (_) {

        return false;
    }
}


function refreshHistoryFilter() {

    const selected = $("historyFilter").value;

    const samples = [
        ...new Set(history.map(r => r.sample_id))
    ];

    $("historyFilter").innerHTML =
        '<option value="all">Tất cả mẫu</option>'
        + samples.map(sample => `

            <option value="${escapeHTML(sample)}">
                ${escapeHTML(sample)}
            </option>

        `).join("");

    if (samples.includes(selected)) {

        $("historyFilter").value = selected;
    }
}


function filteredHistory() {

    if (isGuest || !STORAGE_KEY) {
        return [];
    }

    const selected = $("historyFilter").value;

    return selected === "all"
        ? history
        : history.filter(
            r => r.sample_id === selected
        );
}


/* =========================================
   HISTORY TABLE
========================================= */

function renderHistory() {

    refreshHistoryFilter();


    // Giao diện lịch sử dành cho khách

    if (isGuest) {

        $("historyBody").innerHTML = `

            <tr>

                <td colspan="10"
                    class="empty-state">

                    Bạn đang ở chế độ khách.
                    Vui lòng đăng nhập để lưu và
                    xem lịch sử dự đoán.

                </td>

            </tr>
        `;

        $("comparisonPanel").classList.add("hidden");

        return;
    }


    // Giao diện lịch sử dành cho tài khoản

    const records = filteredHistory();

    if (records.length === 0) {

        $("historyBody").innerHTML = `

            <tr>

                <td colspan="10"
                    class="empty-state">

                    Chưa có lịch sử dự đoán.

                </td>

            </tr>
        `;

    } else {

        $("historyBody").innerHTML = records.map(r => {

            const p = r.parameters;

            const type = r.predicted_label === "benign"
                ? "text-benign"
                : "text-malignant";

            return `

                <tr>

                    <td>
                        ${escapeHTML(
                            new Date(r.timestamp)
                            .toLocaleString("vi-VN")
                        )}
                    </td>

                    <td>
                        ${escapeHTML(r.sample_id)}
                    </td>

                    <td>
                        ${escapeHTML(kernelNames[p.kernel])}
                    </td>

                    <td>
                        ${escapeHTML(p.C)}
                    </td>

                    <td>
                        ${escapeHTML(p.gamma ?? "—")}
                    </td>

                    <td>
                        ${escapeHTML(p.degree ?? "—")}
                    </td>

                    <td class="text-benign">
                        ${percent(r.probability_benign)}
                    </td>

                    <td class="text-malignant">
                        ${percent(r.probability_malignant)}
                    </td>

                    <td class="${type}">
                        ${labelName(r.predicted_label)}
                    </td>

                    <td>

                        <button
                            class="table-button"
                            data-action="load"
                            data-id="${escapeHTML(r.id)}">

                            Nạp lại

                        </button>

                        <button
                            class="table-button delete"
                            data-action="delete"
                            data-id="${escapeHTML(r.id)}">

                            Xóa

                        </button>

                    </td>

                </tr>

            `;

        }).join("");
    }

    renderComparison();
}


/* =========================================
   MODEL COMPARISON
========================================= */

function renderComparison() {

    const panel = $("comparisonPanel");

    if (isGuest) {

        panel.classList.add("hidden");

        return;
    }

    const selected = $("historyFilter").value;

    if (selected === "all") {

        panel.classList.add("hidden");

        return;
    }

    const records = filteredHistory();

    if (records.length < 2) {

        panel.classList.add("hidden");

        return;
    }

    panel.classList.remove("hidden");

    $("comparisonBars").innerHTML = records.map(r => {

        const p = r.parameters;

        const benign = r.probability_benign * 100;

        const malignant = r.probability_malignant * 100;

        return `

            <div class="comparison-row">

                <div class="comparison-label">

                    <strong>

                        ${escapeHTML(kernelNames[p.kernel])}

                        · C=${escapeHTML(p.C)}

                        · Gamma=${escapeHTML(p.gamma ?? "—")}

                        · Degree=${escapeHTML(p.degree ?? "—")}

                    </strong>

                    <span>

                        ${percent(r.probability_benign)}

                        /

                        ${percent(r.probability_malignant)}

                    </span>

                </div>

                <div class="comparison-bar">

                    <div class="benign-part"
                         style="width:${benign}%">
                    </div>

                    <div class="malignant-part"
                         style="width:${malignant}%">
                    </div>

                </div>

            </div>

        `;

    }).join("");
}


/* =========================================
   RESTORE HISTORY RECORD
========================================= */

function restoreRecord(id) {

    if (busy || isGuest || !STORAGE_KEY) return;

    const record = history.find(r => r.id === id);

    if (!record) return;

    sampleId = record.sample_id;

    actualLabel = record.actual_label;

    fillFeatures(record.features);

    const p = record.parameters;

    document.querySelector(
        `input[name="kernel"][value="${p.kernel}"]`
    ).checked = true;

    $("modelC").value = String(p.C);

    $("modelGamma").value =
        String(p.gamma ?? "scale");

    $("modelDegree").value =
        String(p.degree ?? 3);

    updateKernel();

    renderResult(record);

    $("analysis").scrollIntoView({
        behavior: "smooth"
    });
}


/* =========================================
   DELETE HISTORY RECORD
========================================= */

function deleteRecord(id) {

    if (isGuest || !STORAGE_KEY) return;

    if (!confirm("Xóa kết quả này?")) return;

    history = history.filter(r => r.id !== id);

    saveHistory();

    renderHistory();
}


/* =========================================
   CLEAR HISTORY
========================================= */

function clearHistory() {

    if (isGuest || !STORAGE_KEY) {

        alert(
            "Vui lòng đăng nhập để quản lý lịch sử."
        );

        return;
    }

    if (!confirm("Xóa toàn bộ lịch sử dự đoán?")) {

        return;
    }

    history = [];

    saveHistory();

    renderHistory();
}


/* =========================================
   EXPORT CSV
========================================= */

function exportCSV() {

    if (isGuest || !STORAGE_KEY) {

        alert(
            "Vui lòng đăng nhập để xuất lịch sử."
        );

        return;
    }

    const records = filteredHistory();

    if (!records.length) {

        alert("Chưa có dữ liệu để xuất.");

        return;
    }

    const header = [

        "Timestamp",
        "Sample",
        "Actual Label",
        "Kernel",
        "C",
        "Gamma",
        "Degree",
        "Predicted Label",
        "Benign (%)",
        "Malignant (%)"
    ];

    const rows = records.map(r => [

        r.timestamp,

        r.sample_id,

        r.actual_label ?? "",

        r.parameters.kernel,

        r.parameters.C,

        r.parameters.gamma ?? "",

        r.parameters.degree ?? "",

        r.predicted_label,

        (r.probability_benign * 100).toFixed(2),

        (r.probability_malignant * 100).toFixed(2)

    ]);

    const csv = [header, ...rows].map(

        row => row.map(

            value => '"' +

                String(value).replace(/"/g, '""') +

                '"'

        ).join(",")

    ).join("\r\n");

    const blob = new Blob(

        ["\uFEFF", csv],

        {
            type: "text/csv;charset=utf-8;"
        }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = "breastcare_history.csv";

    link.click();

    setTimeout(

        () => URL.revokeObjectURL(url),

        1000
    );
}


/* =========================================
   INITIALIZE USER
========================================= */

async function initializeUser() {

    const response = await fetch("/auth/me", {

        credentials: "same-origin"
    });

    if (response.status === 401) {

        window.location.replace("/login");

        throw new Error(
            "Phiên truy cập đã hết hạn."
        );
    }

    if (!response.ok) {

        throw new Error(
            "Không thể tải thông tin tài khoản."
        );
    }

    currentUser = await response.json();

    isGuest = currentUser.guest === true;


    /* =====================================
       GUEST MODE
    ====================================== */

    if (isGuest) {

        $("userFullName").textContent =
            "Khách";

        $("userAvatar").textContent =
            "K";

        $("logoutBtn").textContent =
            "Đăng nhập";

        $("logoutBtn").title =
            "Đăng nhập hoặc đăng ký tài khoản";

        STORAGE_KEY = null;

        history = [];


        // Vô hiệu hóa chức năng lịch sử

        $("clearHistory").disabled = true;

        $("exportHistory").disabled = true;

        $("historyFilter").disabled = true;

        $("comparisonPanel").classList.add(
            "hidden"
        );

        return;
    }


    /* =====================================
       REGISTERED USER
    ====================================== */

    if (currentUser.id == null) {

        currentUser = null;

        throw new Error(
            "Thông tin tài khoản không hợp lệ."
        );
    }

    const username = String(
        currentUser.username || "Người dùng"
    );

    $("userFullName").textContent =
        username;

    $("userAvatar").textContent =
        username
            .trim()
            .charAt(0)
            .toUpperCase();

    $("logoutBtn").textContent =
        "Đăng xuất";

    $("logoutBtn").title =
        "Đăng xuất khỏi hệ thống";

    STORAGE_KEY =
        "breastcare_history_user_" + currentUser.id;

    history = loadHistory();

    $("clearHistory").disabled = false;

    $("exportHistory").disabled = false;

    $("historyFilter").disabled = false;
}


/* =========================================
   LOGOUT / RETURN TO LOGIN
========================================= */

async function logout() {

    const button = $("logoutBtn");

    button.disabled = true;

    try {

        const response = await fetch("/auth/logout", {

            method: "POST",

            credentials: "same-origin"
        });

        if (!response.ok) {

            throw new Error(
                "Không thể kết thúc phiên truy cập."
            );
        }


        // Chỉ xóa dữ liệu trong bộ nhớ hiện tại.
        // Không xóa lịch sử đã lưu của tài khoản.

        currentUser = null;

        STORAGE_KEY = null;

        history = [];

        isGuest = false;

        window.location.replace("/login");

    } catch (error) {

        alert(error.message);

        button.disabled = false;
    }
}


/* =========================================
   PAGE SESSION
========================================= */

$("logoutBtn").addEventListener(
    "click",
    logout
);


window.addEventListener("pageshow", event => {

    if (event.persisted) {

        window.location.reload();
    }
});


/* =========================================
   INITIALIZATION
========================================= */

async function initialize() {

    try {

        $("predictBtn").disabled = true;

        await initializeUser();

        metadata = await requestJSON(
            "/metadata"
        );

        featureNames = metadata.feature_names;

        await requestJSON("/health");

        $("serverStatus").textContent =
            "Hệ thống trực tuyến";

        renderFeatures();

        updateSampleInfo();

        resetModel();

        renderHistory();

        $("predictBtn").disabled = false;

    } catch (error) {

        $("predictBtn").disabled = true;

        $("serverStatus").textContent =
            "Không thể kết nối";

        showMessage(

            "Lỗi khởi tạo: " + error.message,

            "error"
        );
    }
}


/* =========================================
   SAMPLE EVENTS
========================================= */

$("sampleBenign").addEventListener(

    "click",

    () => loadSample("benign")
);


$("sampleMalignant").addEventListener(

    "click",

    () => loadSample("malignant")
);


$("sampleRandom").addEventListener(

    "click",

    () => loadSample("random")
);


$("clearSample").addEventListener(

    "click",

    clearSample
);


/* =========================================
   MODEL EVENTS
========================================= */

$("resetModel").addEventListener(

    "click",

    resetModel
);


$("predictBtn").addEventListener(

    "click",

    predict
);


document.querySelectorAll(

    'input[name="kernel"]'

).forEach(input => {

    input.addEventListener(

        "change",

        updateKernel
    );
});


/* =========================================
   HISTORY EVENTS
========================================= */

$("historyFilter").addEventListener(

    "change",

    renderHistory
);


$("clearHistory").addEventListener(

    "click",

    clearHistory
);


$("exportHistory").addEventListener(

    "click",

    exportCSV
);


$("historyBody").addEventListener(
    "click",
    event => {

        if (isGuest || !STORAGE_KEY) return;

        const button = event.target.closest(
            "button[data-action]"
        );

        if (!button) return;

        const id = button.dataset.id;

        if (button.dataset.action === "load") {

            restoreRecord(id);

        } else if (
            button.dataset.action === "delete"
        ) {

            deleteRecord(id);
        }
    }
);


/* =========================================
   FORM EVENTS
========================================= */

$("featureForm").addEventListener(

    "submit",

    event => event.preventDefault()
);


/* =========================================
   START APPLICATION
========================================= */

initialize();
