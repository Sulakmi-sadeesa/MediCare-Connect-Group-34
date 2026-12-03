(() => {
    "use strict";

    const BASE_URL =
        window.MEDICARE_API_BASE_URL || "http://localhost:8080";

    function getToken() {
        return (
            sessionStorage.getItem("medicare_token") ||
            localStorage.getItem("medicare_token")
        );
    }

    function redirectToLogin() {
        const loginUrl = new URL(
            "../Authentication/index.html",
            window.location.href
        );
        loginUrl.searchParams.set("returnTo", window.location.href);
        window.location.replace(loginUrl.href);
    }

    function authenticationError(message) {
        const error = new Error(message);
        error.redirectingToLogin = true;
        return error;
    }

    function clearStoredSession() {
        ["medicare_token", "medicare_user"].forEach(key => {
            sessionStorage.removeItem(key);
            localStorage.removeItem(key);
        });
    }

    async function request(path, options = {}) {
        const token = getToken();

        if (!token) {
            redirectToLogin();
            throw authenticationError("Sign in to continue.");
        }

        const headers = new Headers(options.headers || {});

        headers.set("Authorization", `Bearer ${token}`);

        if (options.body && !(options.body instanceof FormData)) {
            headers.set("Content-Type", "application/json");
        }

        let response;

        try {
            response = await fetch(BASE_URL + path, {
                ...options,
                headers
            });
        } catch (error) {
            throw new Error(
                "Cannot connect to backend. Check Spring Boot server and CORS settings."
            );
        }

        if (!response.ok) {
            if (response.status === 401) {
                clearStoredSession();
                redirectToLogin();
                throw authenticationError("Your sign-in expired. Please sign in again.");
            }

            if (response.status === 403) {
                throw new Error(
                    "Access denied. ADMIN role required (403)."
                );
            }

            let message = `Request failed (${response.status})`;

            try {
                const data = await response.json();
                message = data.error || data.message || message;
            } catch (_) {
                // Response may not contain JSON.
            }

            throw new Error(message);
        }

        if (response.status === 204) {
            return null;
        }

        return response.json();
    }

    function showGeneratedCredential(credential) {
        const dialog = document.createElement("dialog");
        dialog.setAttribute("aria-labelledby", "generatedCredentialTitle");
        dialog.style.cssText =
            "width:min(520px,90vw);padding:24px;border:0;border-radius:12px;" +
            "box-shadow:0 20px 60px rgba(0,0,0,.25);";

        const title = document.createElement("h2");
        title.id = "generatedCredentialTitle";
        title.textContent = "Temporary staff password";

        const notice = document.createElement("p");
        notice.textContent =
            "Copy this password now and share it securely. It is not stored in readable form and cannot be viewed again.";

        const details = document.createElement("p");
        details.textContent =
            `${credential.role || "Staff"} · ${credential.staffId || ""} · ${credential.email || ""}`;

        const label = document.createElement("label");
        label.textContent = "Generated password";
        label.style.cssText = "display:block;font-weight:600;margin:16px 0 6px;";

        const password = document.createElement("input");
        password.type = "text";
        password.readOnly = true;
        password.autocomplete = "off";
        password.value = credential.generatedPassword || "";
        password.setAttribute("aria-label", "Generated password");
        password.style.cssText =
            "box-sizing:border-box;width:100%;padding:12px;border:1px solid #bbb;" +
            "border-radius:6px;font-family:monospace;";

        const status = document.createElement("p");
        status.setAttribute("role", "status");

        const actions = document.createElement("div");
        actions.style.cssText =
            "display:flex;justify-content:flex-end;gap:8px;margin-top:16px;";

        const copyButton = document.createElement("button");
        copyButton.type = "button";
        copyButton.textContent = "Copy password";
        copyButton.addEventListener("click", async () => {
            try {
                await navigator.clipboard.writeText(password.value);
                status.textContent = "Password copied.";
            } catch (_) {
                password.focus();
                password.select();
                status.textContent =
                    "Clipboard access is unavailable. The password is selected; copy it manually.";
            }
        });

        const closeButton = document.createElement("button");
        closeButton.type = "button";
        closeButton.textContent = "Close";
        closeButton.addEventListener("click", () => dialog.close());

        label.appendChild(password);
        actions.append(copyButton, closeButton);
        dialog.append(title, notice, details, label, status, actions);
        dialog.addEventListener("close", () => dialog.remove(), { once: true });
        document.body.appendChild(dialog);
        dialog.showModal();
    }

    window.AdminAPI = {
        request,
        showGeneratedCredential,

        getDashboard() {
            return request("/api/admin/analytics/dashboard");
        },

        getAppointmentStats() {
            return request("/api/admin/analytics/appointments");
        },

        getRevenue() {
            return request("/api/admin/analytics/revenue");
        },

        getDoctors() {
            return request("/api/admin/doctors");
        },

        createDoctor(doctor) {
            return request("/api/admin/doctors", {
                method: "POST",
                body: JSON.stringify(doctor)
            });
        },

        createStaff(staff) {
            return request("/api/admin/staff", {
                method: "POST",
                body: JSON.stringify(staff)
            });
        },

        resetStaffPassword(id) {
            return request(`/api/admin/staff/${encodeURIComponent(id)}/reset-password`, {
                method: "POST"
            });
        },

        updateDoctor(id, doctor) {
            return request(`/api/admin/doctors/${encodeURIComponent(id)}`, {
                method: "PUT",
                body: JSON.stringify(doctor)
            });
        },

        getStaff() {
            return request("/api/admin/staff");
        },

        getUsers() {
            return request("/api/admin/users");
        }
    };
})();
