# BreastCare AI – DA2

## 1. Giới thiệu

BreastCare AI là hệ thống web ứng dụng Support Vector Machine (SVM) để hỗ trợ phân loại khối u tuyến vú thành hai nhóm: lành tính và ác tính. Đề tài kết hợp huấn luyện, đánh giá mô hình học máy và triển khai ứng dụng trực tuyến phục vụ học tập, nghiên cứu và demo.

- Mã đề tài: DA2
- Website: https://chuandoanungthu.onrender.com/
- Mã nguồn: https://github.com/cocacolac45/chuandoanungthu

**Lưu ý:** Sản phẩm không thay thế chẩn đoán của bác sĩ và không được sử dụng để đưa ra quyết định điều trị.

## 2. Chức năng chính

- Đăng ký, đăng nhập, đăng xuất và hiển thị thông tin người dùng.
- Tổng quan bộ dữ liệu và phân bố hai lớp.
- Nhập 30 đặc trưng hoặc lấy mẫu lành tính, ác tính, ngẫu nhiên từ tập kiểm tra.
- Lựa chọn bốn hàm nhân SVM: Linear, Polynomial, RBF và Sigmoid; điều chỉnh C, Gamma và Degree tùy hàm nhân.
- Hiển thị nhãn dự đoán và xác suất ước lượng của hai lớp.
- Lưu, xem lại, so sánh lịch sử dự đoán và xuất CSV.

## 3. Công nghệ sử dụng

| Thành phần | Công nghệ |
|---|---|
| Ngôn ngữ | Python 3.12.6, JavaScript |
| Học máy | Scikit-learn, NumPy, SciPy |
| Lưu mô hình | Joblib |
| Backend | FastAPI, Uvicorn, Pydantic |
| Frontend | HTML, CSS, JavaScript |
| Tài khoản và phiên đăng nhập | SQLite |
| Lịch sử dự đoán | LocalStorage của trình duyệt |
| Quản lý mã nguồn | Git, GitHub |
| Triển khai | Render Free |

## 4. Cấu trúc thư mục

```text
chuandoanungthu/ (test da2 khi phát triển cục bộ)
├── app/
│   ├── __init__.py
│   ├── main.py
│   └── auth.py
├── artifacts/
│   ├── breast_cancer_svm.joblib
│   └── metadata.json
├── frontend/
│   ├── index.html
│   ├── login.html
│   ├── css/
│   │   └── style.css
│   └── js/
│       └── app.js
├── scripts/
│   ├── train.py
│   ├── create_sample.py
│   └── sample_request.json
├── tests/
│   └── test_api.py
├── data/                  # Tự tạo khi chạy, không đưa lên GitHub
│   └── users.db
├── dulieu.py
├── pytest.ini
├── requirements.txt
├── render.yaml
├── .python-version
├── .gitignore
└── README.md
```

### 4.1. Thư mục `app/` – Backend

| File | Mô tả |
|---|---|
| `__init__.py` | Đánh dấu package Python. |
| `main.py` | Khởi tạo FastAPI, tải mô hình và metadata, phục vụ giao diện, cung cấp API kiểm tra hệ thống, lấy mẫu, đánh giá và dự đoán SVM. Tích hợp router xác thực và kiểm tra phiên đăng nhập. |
| `auth.py` | Khởi tạo cơ sở dữ liệu SQLite, xử lý đăng ký, đăng nhập, đăng xuất, kiểm tra người dùng hiện tại và quản lý phiên đăng nhập. Mật khẩu được lưu dưới dạng băm, không lưu mật khẩu gốc. |

### 4.2. Thư mục `artifacts/` – Kết quả huấn luyện

| File | Mô tả |
|---|---|
| `breast_cancer_svm.joblib` | Pipeline RBF đã huấn luyện gồm StandardScaler và SVC; được tải để dự đoán mà không cần huấn luyện lại. |
| `metadata.json` | Danh sách 30 đặc trưng, ánh xạ nhãn, tham số tối ưu, chỉ số đánh giá, phiên bản mô hình và Scikit-learn. |

### 4.3. Thư mục `frontend/` – Giao diện

| File | Mô tả |
|---|---|
| `index.html` | Giao diện chính gồm Tổng quan, Phân tích mẫu, Mô hình, Kết quả và Lịch sử. |
| `login.html` | Giao diện đăng nhập và đăng ký tài khoản. |
| `css/style.css` | Định dạng bố cục, màu Medical Green, biểu đồ, bảng, biểu mẫu và giao diện thích ứng kích thước màn hình. |
| `js/app.js` | Gọi API, tạo trường nhập liệu, lựa chọn mẫu và tham số, hiển thị kết quả, quản lý lịch sử cục bộ, xuất CSV và xử lý phiên đăng nhập. |

### 4.4. Thư mục `scripts/` – Huấn luyện và dữ liệu mẫu

| File | Mô tả |
|---|---|
| `train.py` | Tải WDBC, chia tập dữ liệu, chuẩn hóa, tìm tham số RBF bằng GridSearchCV, đánh giá và lưu mô hình cùng metadata. |
| `create_sample.py` | Tạo JSON chứa 30 đặc trưng của một mẫu từ WDBC; file đầu ra được ghi vào thư mục làm việc hiện tại. |
| `sample_request.json` | Dữ liệu JSON mẫu để tham khảo cấu trúc yêu cầu dự đoán. |

### 4.5. Thư mục `tests/` và `data/`

- `tests/test_api.py`: các kiểm thử API ban đầu cho health, metadata, dự đoán hợp lệ và thiếu đặc trưng. Cần cập nhật xác thực trước khi sử dụng bộ kiểm thử này cho phiên bản có đăng nhập.
- `data/users.db`: cơ sở dữ liệu tài khoản và phiên đăng nhập, được tạo tự động. Không lưu lịch sử dự đoán tại đây và không commit file này lên GitHub.

### 4.6. Các file tại thư mục gốc

| File | Mô tả |
|---|---|
| `dulieu.py` | Tải và in bộ dữ liệu WDBC để khảo sát. |
| `pytest.ini` | Cấu hình đường dẫn import khi chạy pytest. |
| `requirements.txt` | Danh sách thư viện cần thiết để vận hành ứng dụng. |
| `render.yaml` | Cấu hình dịch vụ web, lệnh build/start, health check và biến môi trường trên Render. |
| `.python-version` | Chỉ định Python 3.12.6. |
| `.gitignore` | Loại trừ môi trường ảo, cache, cơ sở dữ liệu và file cục bộ không cần triển khai. |
| `README.md` | Tài liệu giới thiệu, cấu trúc và hướng dẫn sử dụng dự án. |

## 5. Dữ liệu và phương pháp

Dữ liệu Wisconsin Diagnostic Breast Cancer (WDBC) được tải trực tiếp bằng `sklearn.datasets.load_breast_cancer`, không cần tải CSV riêng.

| Thuộc tính | Giá trị |
|---|---:|
| Tổng số mẫu | 569 |
| Số đặc trưng | 30 |
| Lành tính (nhãn 1) | 357 |
| Ác tính (nhãn 0) | 212 |
| Tập huấn luyện | 455 mẫu |
| Tập kiểm tra | 114 mẫu |

Ba nhóm đặc trưng gồm Mean, Standard Error và Worst (trung bình ba giá trị lớn nhất). Quy trình huấn luyện sử dụng chia tập phân tầng 80/20, random_state=110, StandardScaler trong Pipeline, SVC với class_weight=balanced và probability=True. GridSearchCV tối ưu RBF theo recall_macro với StratifiedKFold 5 folds trên tập huấn luyện.

Cấu hình RBF tốt nhất tìm được: C=10, Gamma=0.001.

### Kết quả thực nghiệm

| Kernel | C | Gamma | Accuracy | Precision | Recall | F1-score |
|---|---:|---|---:|---:|---:|---:|
| Linear | 1 | — | 97.37% | 97.56% | 95.24% | 96.39% |
| Polynomial (degree=3) | 1 | scale | 93.86% | 100% | 83.33% | 90.91% |
| RBF | 10 | 0.001 | 99.12% | 97.67% | 100% | 98.82% |
| Sigmoid | 1 | scale | 98.25% | 100% | 95.24% | 97.56% |

Precision, Recall và F1-score tính với ác tính là lớp dương. RBF phân loại đúng 113/114 mẫu (TP=42, FN=0, FP=1, TN=71), AUC=1.00 và recall_macro trung bình cross-validation khoảng 97.41%. Đây là kết quả của các cấu hình đã khảo sát trên bộ dữ liệu nghiên cứu, không phải kết quả kiểm chứng lâm sàng độc lập.

## 6. Cài đặt và chạy trên Windows

Yêu cầu: Python 3.12.6 và Git. Mở PowerShell tại thư mục muốn lưu dự án.

```powershell
git clone https://github.com/cocacolac45/chuandoanungthu.git
cd chuandoanungthu
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
$env:COOKIE_SECURE = "0"
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8001
```

Nếu đã có source code, bỏ qua bước clone và mở PowerShell ngay tại thư mục gốc dự án. Truy cập http://127.0.0.1:8001/ để đăng ký và đăng nhập. Dừng server bằng Ctrl+C.

Không cần huấn luyện lại nếu hai file trong `artifacts/` đã tồn tại và tương thích với thư viện. Khi cần tái huấn luyện, dừng server và chạy:

```powershell
.\.venv\Scripts\python.exe scripts/train.py
```

Lệnh này ghi đè mô hình và metadata hiện tại; nên sao lưu trước khi chạy. Khởi động lại server sau khi huấn luyện.

## 7. Danh sách API

| Phương thức | Endpoint | Chức năng |
|---|---|---|
| GET | `/` | Giao diện chính |
| GET | `/login` | Giao diện xác thực |
| GET | `/health` | Kiểm tra trạng thái hệ thống |
| GET | `/metadata` | Thông tin mô hình |
| POST | `/evaluate` | Huấn luyện và đánh giá cấu hình SVM |
| POST | `/predict` | Dự đoán bằng mô hình đã lưu |
| GET | `/sample/{label}` | Lấy mẫu benign, malignant hoặc random |
| POST | `/predict-interactive` | Dự đoán với kernel và tham số lựa chọn |
| POST | `/auth/register` | Đăng ký |
| POST | `/auth/login` | Đăng nhập |
| GET | `/auth/me` | Thông tin người dùng hiện tại |
| POST | `/auth/logout` | Đăng xuất |

Các API nghiệp vụ yêu cầu phiên đăng nhập. Có thể xem tài liệu API tại `/docs` sau khi đăng nhập. `/health` dùng cho kiểm tra trạng thái dịch vụ.

## 8. Hướng dẫn sử dụng

1. Truy cập website, đăng ký tài khoản và đăng nhập.
2. Tại Phân tích mẫu, nhập đủ 30 đặc trưng hoặc lấy mẫu có sẵn.
3. Tại Mô hình, chọn kernel và tham số. Có thể sử dụng cấu hình mặc định RBF.
4. Nhấn Thực hiện dự đoán để xem nhãn phân loại và xác suất hai lớp.
5. Tại Lịch sử, xem lại hoặc so sánh các lần dự đoán trên cùng mẫu, xuất CSV nếu cần.
6. Đăng xuất khi kết thúc sử dụng.

## 9. Triển khai trực tuyến trên Render

Kết nối repository GitHub với Web Service trên Render, chọn Python, nhánh `main`, gói Free, thư mục gốc để trống.

- Build Command: `pip install -r requirements.txt`
- Start Command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT --workers 1`
- Health Check Path: `/health`

| Biến môi trường | Giá trị |
|---|---|
| PYTHON_VERSION | 3.12.6 |
| COOKIE_SECURE | 1 |
| PYTHONUNBUFFERED | 1 |
| OMP_NUM_THREADS | 1 |
| OPENBLAS_NUM_THREADS | 1 |
| MKL_NUM_THREADS | 1 |

Cấu hình cũng được lưu trong `render.yaml`. Sau khi deploy, kiểm tra health endpoint, đăng ký, đăng nhập, dự đoán và đăng xuất trên website.
