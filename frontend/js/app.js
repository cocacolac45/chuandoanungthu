
"use strict";

const $ = id => document.getElementById(id);

let STORAGE_KEY = null;

let currentUser = null;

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

    const response = await fetch(url, options);

    // Kiểm tra phiên đăng nhập
    if (response.status === 401) {

        window.location.replace("/login");

        throw new Error("Phiên đăng nhập đã hết hạn.");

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

    $("sampleId").textContent = sampleId || "Mẫu mới";

    $("actualLabel").textContent = labelName(actualLabel);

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

        showMessage("Đã nạp mẫu dữ liệu.", "success");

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

function showMessage(message, type) {

    $("predictionMessage").className =
        "message " + type;

    $("predictionMessage").textContent = message;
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

    if (busy) return;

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

        history.unshift(record);

        const saved = saveHistory();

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

    $("savedStatus").textContent = saved
        ? "Kết quả đã được lưu vào lịch sử."
        : "Kết quả chưa được lưu lâu dài trên trình duyệt.";
}

/* =========================================
   HISTORY STORAGE
========================================= */

function loadHistory() {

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

    const selected = $("historyFilter").value;

    return selected === "all"
        ? history
        : history.filter(
            r => r.sample_id === selected
        );
}

function renderHistory() {

    refreshHistoryFilter();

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

                    <td>${escapeHTML(r.sample_id)}</td>

                    <td>
                        ${escapeHTML(kernelNames[p.kernel])}
                    </td>

                    <td>${escapeHTML(p.C)}</td>

                    <td>${escapeHTML(p.gamma ?? "—")}</td>

                    <td>${escapeHTML(p.degree ?? "—")}</td>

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

function renderComparison() {

    const selected = $("historyFilter").value;

    const panel = $("comparisonPanel");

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

function restoreRecord(id) {

    if (busy) return;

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

function deleteRecord(id) {

    if (!confirm("Xóa kết quả này?")) return;

    history = history.filter(r => r.id !== id);

    saveHistory();

    renderHistory();
}

function clearHistory() {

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
        {type: "text/csv;charset=utf-8;"}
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
   INITIALIZATION
========================================= */
async function initializeUser() {

    const response = await fetch("/auth/me", {
        credentials: "same-origin"
    });

    if (response.status === 401) {

        window.location.replace("/login");

        throw new Error("Phiên đăng nhập đã hết hạn.");

    }

    if (!response.ok) {

        throw new Error("Không thể tải thông tin tài khoản.");

    }

    currentUser = await response.json();

    $("userFullName").textContent =
    currentUser.username;

    $("userAvatar").textContent =
        currentUser.username
            .trim()
            .charAt(0)
            .toUpperCase();

    STORAGE_KEY =
        "breastcare_history_user_" + currentUser.id;

    history = loadHistory();

}


async function logout() {

    try {

        const response = await fetch("/auth/logout", {

            method: "POST",

            credentials: "same-origin"

        });

        if (!response.ok) {

            throw new Error("Không thể đăng xuất.");

        }

        window.location.replace("/login");

    } catch (error) {

        alert(error.message);

    }

}


$("logoutBtn").addEventListener("click", logout);


window.addEventListener("pageshow", event => {

    if (event.persisted) {

        window.location.reload();

    }

});


async function initialize() {

    try {

        $("predictBtn").disabled = true;

        await initializeUser();

        metadata = await requestJSON("/metadata");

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

        $("serverStatus").textContent =
            "Không thể kết nối";

        showMessage(
            "Lỗi khởi tạo: " + error.message,
            "error"
        );
    }
}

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

$("resetModel").addEventListener(
    "click",
    resetModel
);

$("predictBtn").addEventListener(
    "click",
    predict
);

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

document.querySelectorAll(
    'input[name="kernel"]'
).forEach(input => {

    input.addEventListener("change", updateKernel);
});

$("historyBody").addEventListener("click", event => {

    const button = event.target.closest(
        "button[data-action]"
    );

    if (!button) return;

    const id = button.dataset.id;

    if (button.dataset.action === "load") {

        restoreRecord(id);

    } else if (button.dataset.action === "delete") {

        deleteRecord(id);
    }
});

$("featureForm").addEventListener(
    "submit",
    event => event.preventDefault()
);

initialize();
