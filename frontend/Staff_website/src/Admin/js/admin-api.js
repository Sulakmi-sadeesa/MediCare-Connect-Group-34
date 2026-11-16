(() => {
    "use strict";

    const BASE_URL = "http://localhost:8080";

    function getToken() {
        return (
            sessionStorage.getItem("medicare_token") ||
            localStorage.getItem("medicare_token")
        );
    }

    async function request(path, options = {}) {
        const token = getToken();

        if (!token) {
            throw new Error(
                "Admin login required. No authentication token found."
            );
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
                throw new Error(
                    "Login expired or invalid token (401)."
                );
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

    window.AdminAPI = {
        request,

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

        getStaff() {
            return request("/api/admin/staff");
        },

        getUsers() {
            return request("/api/admin/users");
        }
    };
})();
