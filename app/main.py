<!DOCTYPE html>
<html lang="vi">

<head>

    <meta charset="UTF-8">

    <meta name="viewport"
          content="width=device-width, initial-scale=1.0">

    <title>Đăng nhập | BreastCare AI</title>

    <link rel="stylesheet"
          href="/static/css/style.css?v=auth3">
<style>

    .auth-tabs {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 6px;
    }

    .auth-tab {
        width: 100%;
        white-space: nowrap;
        text-align: center;
    }

</style>
    
</head>

<body class="auth-body">

    <main class="auth-wrapper">

        <div class="auth-brand">

            <div class="auth-logo">+</div>

            <h1>BreastCare AI</h1>

            <p>
                Hệ thống hỗ trợ chẩn đoán ung thư vú
            </p>

        </div>

        <div class="auth-card">

            <div class="auth-tabs">

                <button id="loginTab"
                        class="auth-tab active"
                        type="button">
                    Đăng nhập
                </button>

                <button id="registerTab"
                        class="auth-tab"
                        type="button">
                    Đăng ký
                </button>
                <button id="guestTab"
                        class="auth-tab"
                        type="button">
                    Khách
                </button>

            </div>

            <!-- =====================================
                         LOGIN
            ====================================== -->

            <form id="loginForm"
                  class="auth-form">

                <h2>Chào mừng trở lại</h2>

                <p>Đăng nhập để sử dụng hệ thống.</p>

                <label for="loginUsername">
                    Tên đăng nhập
                </label>

                <input id="loginUsername"
                       type="text"
                       autocomplete="username"
                       placeholder="Nhập tên đăng nhập"
                       maxlength="50"
                       required>

                <label for="loginPassword">
                    Mật khẩu
                </label>

                <div class="password-wrapper">

                    <input id="loginPassword"
                           type="password"
                           autocomplete="current-password"
                           placeholder="Nhập mật khẩu"
                           maxlength="128"
                           required>

                    <button type="button"
                            class="toggle-password"
                            data-target="loginPassword">
                        Hiện
                    </button>

                </div>

                <button class="btn btn-primary auth-submit"
                        type="submit">
                    Đăng nhập
                </button>

            </form>

            <!-- =====================================
                         REGISTER
            ====================================== -->

            <form id="registerForm"
                  class="auth-form hidden">

                <h2>Tạo tài khoản</h2>

                <p>Đăng ký để bắt đầu sử dụng.</p>

                <!-- GMAIL -->

                <label for="fullName">
                    Địa chỉ Gmail
                </label>

                <input id="fullName"
                       type="email"
                       autocomplete="email"
                       placeholder="example@gmail.com"
                       maxlength="100"
                       required>

                <small id="emailHint">
                    Sử dụng địa chỉ có đuôi @gmail.com.
                </small>

                <!-- USERNAME -->

                <label for="registerUsername">
                    Tên đăng nhập
                </label>

                <input id="registerUsername"
                       type="text"
                       autocomplete="username"
                       placeholder="Ví dụ: an123"
                       minlength="3"
                       maxlength="50"
                       required>

                <small id="usernameHint">
                    Từ 3–50 ký tự, chỉ gồm chữ cái
                    không dấu và chữ số. Bắt buộc có
                    ít nhất một chữ cái, không được
                    chỉ nhập số.
                </small>

                <!-- PASSWORD -->

                <label for="registerPassword">
                    Mật khẩu
                </label>

                <div class="password-wrapper">

                    <input id="registerPassword"
                           type="password"
                           autocomplete="new-password"
                           placeholder="Nhập mật khẩu"
                           minlength="12"
                           maxlength="128"
                           required>

                    <button type="button"
                            class="toggle-password"
                            data-target="registerPassword">
                        Hiện
                    </button>

                </div>

                <div class="password-rules">

                    <p>Yêu cầu mật khẩu:</p>

                    <div id="ruleLength">
                        ○ Tối thiểu 12 ký tự
                    </div>

                    <div id="ruleLetter">
                        ○ Có ít nhất một chữ cái
                    </div>

                    <div id="ruleNumber">
                        ○ Có ít nhất một chữ số
                    </div>

                    <div id="ruleSpecial">
                        ○ Có ít nhất một ký tự đặc biệt
                    </div>

                </div>

                <!-- CONFIRM PASSWORD -->

                <label for="confirmPassword">
                    Xác nhận mật khẩu
                </label>

                <div class="password-wrapper">

                    <input id="confirmPassword"
                           type="password"
                           autocomplete="new-password"
                           placeholder="Nhập lại mật khẩu"
                           maxlength="128"
                           required>

                    <button type="button"
                            class="toggle-password"
                            data-target="confirmPassword">
                        Hiện
                    </button>

                </div>

                <small id="confirmHint">
                    Nhập lại mật khẩu đã tạo.
                </small>

                <button class="btn btn-primary auth-submit"
                        type="submit">
                    Tạo tài khoản
                </button>

            </form>

            <div id="guestForm"
                 class="auth-form hidden">
            
                <h2>Trải nghiệm với tư cách khách</h2>
            
                <p>
                    Sử dụng BreastCare AI mà không cần
                    đăng ký tài khoản.
                </p>
            
                <div style="
                    padding: 18px;
                    background: #f0f7ff;
                    border: 1px solid #dbeafe;
                    border-radius: 12px;
                    line-height: 1.9;
                    margin: 12px 0;
                ">
            
                    <strong>Quyền truy cập của khách</strong>
            
                    <p>✓ Phân tích mẫu dữ liệu</p>
            
                    <p>✓ Sử dụng 4 Kernel SVM</p>
            
                    <p>✓ Xem kết quả dự đoán</p>
            
                    <p>✓ Trải nghiệm không cần tài khoản</p>
            
                    <p style="color: #64748b;">
                        Không lưu lịch sử dự đoán cá nhân.
                    </p>
            
                </div>
            
                <button id="guestBtn"
                        class="btn btn-primary auth-submit"
                        type="button">
            
                    Tiếp tục với tư cách khách
            
                </button>
            
                <small style="text-align: center;">
                    Bạn có thể đăng ký tài khoản bất cứ lúc nào.
                </small>
            
            </div>

            <div id="authMessage"
                 class="auth-message hidden"
                 role="status"
                 aria-live="polite">
            </div>

        </div>

    </main>

    <script>

        "use strict";

        const $ = id => document.getElementById(id);

        let busy = false;


        /* =====================================
                   VALIDATION
        ====================================== */

        function validateEmail(email) {

            return /^[a-zA-Z0-9._%+-]+@gmail\.com$/i
                .test(email.trim());

        }


        function validateUsername(username) {

            return /^(?=.*[a-zA-Z])[a-zA-Z0-9]{3,50}$/
                .test(username.trim());

        }


        function validatePassword(password) {

            return (

                password.length >= 12

                && password.length <= 128

                && /[a-zA-Z]/.test(password)

                && /[0-9]/.test(password)

                && /[^a-zA-Z0-9\s]/.test(password)

            );

        }


        /* =====================================
                   VALIDATION HINTS
        ====================================== */

        function updateHint(id, message, type = "") {

            const element = $(id);

            element.textContent = message;

            element.classList.remove(
                "valid",
                "invalid"
            );

            if (type) {

                element.classList.add(type);

            }

        }


        function updatePasswordRule(id, valid, message) {

            const element = $(id);

            element.textContent =
                (valid ? "✓ " : "○ ") + message;

            element.classList.toggle(
                "valid",
                valid
            );

        }


        function updateEmail() {

            const email = $("fullName").value.trim();

            if (!email) {

                updateHint(
                    "emailHint",
                    "Sử dụng địa chỉ có đuôi @gmail.com."
                );

            } else if (validateEmail(email)) {

                updateHint(
                    "emailHint",
                    "✓ Định dạng Gmail hợp lệ.",
                    "valid"
                );

            } else {

                updateHint(
                    "emailHint",
                    "✕ Vui lòng nhập đúng định dạng Gmail.",
                    "invalid"
                );

            }

        }


        function updateUsername() {

            const username =
                $("registerUsername").value.trim();

            if (!username) {

                updateHint(
                    "usernameHint",
                    "Từ 3–50 ký tự, gồm chữ cái và số. "
                    + "Bắt buộc có chữ cái, "
                    + "không được chỉ nhập số."
                );

            } else if (validateUsername(username)) {

                updateHint(
                    "usernameHint",
                    "✓ Tên đăng nhập đúng định dạng.",
                    "valid"
                );

            } else {

                updateHint(
                    "usernameHint",
                    "✕ Từ 3–50 ký tự, phải có chữ cái, "
                    + "không chứa dấu cách hoặc ký tự đặc biệt.",
                    "invalid"
                );

            }

        }


        function updatePasswordRules() {

            const password =
                $("registerPassword").value;

            updatePasswordRule(
                "ruleLength",
                password.length >= 12,
                "Tối thiểu 12 ký tự"
            );

            updatePasswordRule(
                "ruleLetter",
                /[a-zA-Z]/.test(password),
                "Có ít nhất một chữ cái"
            );

            updatePasswordRule(
                "ruleNumber",
                /[0-9]/.test(password),
                "Có ít nhất một chữ số"
            );

            updatePasswordRule(
                "ruleSpecial",
                /[^a-zA-Z0-9\s]/.test(password),
                "Có ít nhất một ký tự đặc biệt"
            );

            updateConfirmPassword();

        }


        function updateConfirmPassword() {

            const password =
                $("registerPassword").value;

            const confirm =
                $("confirmPassword").value;

            if (!confirm) {

                updateHint(
                    "confirmHint",
                    "Nhập lại mật khẩu đã tạo."
                );

            } else if (password === confirm) {

                updateHint(
                    "confirmHint",
                    "✓ Mật khẩu xác nhận trùng khớp.",
                    "valid"
                );

            } else {

                updateHint(
                    "confirmHint",
                    "✕ Mật khẩu xác nhận không khớp.",
                    "invalid"
                );

            }

        }


        /* =====================================
                   INPUT EVENTS
        ====================================== */

        $("fullName").addEventListener(
            "input",
            updateEmail
        );

        $("registerUsername").addEventListener(
            "input",
            updateUsername
        );

        $("registerPassword").addEventListener(
            "input",
            updatePasswordRules
        );

        $("confirmPassword").addEventListener(
            "input",
            updateConfirmPassword
        );


        /* =====================================
                   SHOW / HIDE PASSWORD
        ====================================== */

        document.querySelectorAll(
            ".toggle-password"
        ).forEach(button => {

            button.setAttribute(
                "aria-pressed",
                "false"
            );

            button.addEventListener("click", () => {

                const input = $(button.dataset.target);

                const visible =
                    input.type === "password";

                input.type = visible
                    ? "text"
                    : "password";

                button.textContent = visible
                    ? "Ẩn"
                    : "Hiện";

                button.setAttribute(
                    "aria-pressed",
                    String(visible)
                );

            });

        });


        function resetPasswordVisibility() {

            document.querySelectorAll(
                ".toggle-password"
            ).forEach(button => {

                $(button.dataset.target).type =
                    "password";

                button.textContent = "Hiện";

                button.setAttribute(
                    "aria-pressed",
                    "false"
                );

            });

        }

        /* =====================================
                   AUTH TABS
        ====================================== */

        function showTab(tab) {

            const isLogin = tab === "login";
            const isRegister = tab === "register";
            const isGuest = tab === "guest";
        
            $("loginForm").classList.toggle(
                "hidden", !isLogin
            );
        
            $("registerForm").classList.toggle(
                "hidden", !isRegister
            );
        
            $("guestForm").classList.toggle(
                "hidden", !isGuest
            );
        
            $("loginTab").classList.toggle(
                "active", isLogin
            );
        
            $("registerTab").classList.toggle(
                "active", isRegister
            );
        
            $("guestTab").classList.toggle(
                "active", isGuest
            );
        
            $("authMessage").classList.add("hidden");
        
            resetPasswordVisibility();
        
            document.title = (
                isLogin
                    ? "Đăng nhập"
                    : isRegister
                        ? "Đăng ký"
                        : "Khách"
            ) + " | BreastCare AI";
        
        }

        $("loginTab").onclick = () => {
            if (!busy) {
                showTab("login");
            }
        };
        
        $("registerTab").onclick = () => {
            if (!busy) {
                showTab("register");
            }
        };
        
        $("guestTab").onclick = () => {
            if (!busy) {
                showTab("guest");
            }
        };


        /* =====================================
                   NOTIFICATION
        ====================================== */

        function showMessage(message, type) {

            const element = $("authMessage");

            element.textContent = message;

            element.className =
                "auth-message " + type;

        }


        function hideMessage() {

            $("authMessage").className =
                "auth-message hidden";

        }


        function setBusy(value) {

            busy = value;

            $("loginTab").disabled = value;

            $("registerTab").disabled = value;

            $("guestTab").disabled = value;

            $("guestBtn").disabled = value;

            document.querySelectorAll(
                ".auth-form button[type='submit']"
            ).forEach(button => {

                button.disabled = value;

            });

        }


        /* =====================================
                   API REQUEST
        ====================================== */

        async function sendRequest(url, body) {

            const response = await fetch(url, {

                method: "POST",

                credentials: "same-origin",

                headers: {

                    "Content-Type": "application/json"

                },

                body: JSON.stringify(body)

            });

            let data;

            try {

                data = await response.json();

            } catch (_) {

                throw new Error(
                    "Máy chủ trả về phản hồi không hợp lệ."
                );

            }

            if (!response.ok) {

                throw new Error(

                    typeof data.detail === "string"

                        ? data.detail

                        : "Thông tin nhập chưa hợp lệ."

                );

            }

            return data;

        }


        /* =====================================
                   LOGIN
        ====================================== */

        $("loginForm").onsubmit = async event => {

            event.preventDefault();

            if (busy) return;

            hideMessage();

            const username =
                $("loginUsername").value.trim();

            const password =
                $("loginPassword").value;

            if (!username || !password) {

                showMessage(
                    "Vui lòng nhập đầy đủ thông tin.",
                    "error"
                );

                return;

            }

            const button = event.currentTarget
                .querySelector("button[type='submit']");

            setBusy(true);

            button.textContent = "Đang đăng nhập...";

            try {

                await sendRequest("/auth/login", {

                    username: username,

                    password: password

                });

                window.location.replace("/");

            } catch (error) {

                showMessage(
                    error.message,
                    "error"
                );

            } finally {

                setBusy(false);

                button.textContent = "Đăng nhập";

            }

        };


        /* =====================================
                   REGISTER
        ====================================== */

        $("registerForm").onsubmit = async event => {

            event.preventDefault();

            if (busy) return;

            hideMessage();

            const email =
                $("fullName").value.trim().toLowerCase();

            const username =
                $("registerUsername").value.trim();

            const password =
                $("registerPassword").value;

            const confirm =
                $("confirmPassword").value;


            // KIEM TRA GMAIL

            if (!validateEmail(email)) {

                showMessage(
                    "Vui lòng nhập địa chỉ Gmail hợp lệ.",
                    "error"
                );

                $("fullName").focus();

                return;

            }


            // KIEM TRA TEN DANG NHAP

            if (!validateUsername(username)) {

                showMessage(
                    "Tên đăng nhập từ 3–50 ký tự, "
                    + "chỉ gồm chữ cái và số, "
                    + "bắt buộc có ít nhất một chữ cái.",
                    "error"
                );

                $("registerUsername").focus();

                return;

            }


            // KIEM TRA MAT KHAU

            if (!validatePassword(password)) {

                showMessage(
                    "Mật khẩu tối thiểu 12 ký tự, "
                    + "phải có chữ cái, chữ số "
                    + "và ký tự đặc biệt.",
                    "error"
                );

                $("registerPassword").focus();

                return;

            }


            // KIEM TRA XAC NHAN MAT KHAU

            if (password !== confirm) {

                showMessage(
                    "Mật khẩu xác nhận không khớp.",
                    "error"
                );

                $("confirmPassword").focus();

                return;

            }


            const button = event.currentTarget
                .querySelector("button[type='submit']");

            setBusy(true);

            button.textContent = "Đang tạo tài khoản...";

            try {

                await sendRequest("/auth/register", {

                    full_name: email,

                    username: username,

                    password: password

                });

                $("registerForm").reset();

                updateEmail();

                updateUsername();

                updatePasswordRules();

                showTab("login");

                $("loginUsername").value = username;

                $("loginPassword").value = "";

                showMessage(
                    "Đăng ký thành công. Vui lòng đăng nhập.",
                    "success"
                );

                $("loginPassword").focus();

            } catch (error) {

                showMessage(
                    error.message,
                    "error"
                );

            } finally {

                setBusy(false);

                button.textContent = "Tạo tài khoản";

            }

        };

    /* =====================================
                 GUEST MODE
    ====================================== */
    
    $("guestBtn").onclick = async () => {
    
        if (busy) return;
    
        hideMessage();
    
        const button = $("guestBtn");
    
        setBusy(true);
    
        button.textContent = "Đang truy cập...";
    
        try {
    
            await sendRequest("/auth/guest", {});
    
            window.location.replace("/");
    
        } catch (error) {
    
            showMessage(
                error.message,
                "error"
            );
    
        } finally {
    
            setBusy(false);
    
            button.textContent =
                "Tiếp tục với tư cách khách";
    
        }
    
    };

    </script>

</body>

</html>
