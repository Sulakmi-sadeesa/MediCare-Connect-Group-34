
/**
 * MediCare Connect
 * Shared Patient API Client
 */

(() => {
  "use strict";

  const API_BASE_URL = "http://localhost:8080/api";
  const TOKEN_KEY = "medicare_token";
  const USER_KEY = "medicare_user";

  class ApiError extends Error {
    constructor(message, status, details = null) {
      super(message);
      this.name = "ApiError";
      this.status = status;
      this.details = details;
    }
  }

  function getToken() {
    return sessionStorage.getItem(TOKEN_KEY);
  }

  function getCurrentUser() {
    try {
      const stored = sessionStorage.getItem(USER_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  }

  function clearSession() {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
  }

  function isAuthenticated() {
    return Boolean(getToken());
  }

  async function request(endpoint, options = {}) {
    if (!endpoint.startsWith("/")) {
      throw new Error("API endpoint must start with /");
    }

    const {
      auth = true,
      body,
      headers: customHeaders,
      ...fetchOptions
    } = options;

    const headers = new Headers(customHeaders || {});

    if (auth) {
      const token = getToken();

      if (!token) {
        throw new ApiError(
          "Please log in to continue.",
          401
        );
      }

      headers.set("Authorization", `Bearer ${token}`);
    }

    const isFormData = body instanceof FormData;

    if (body !== undefined && !isFormData) {
      if (!headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
      }
    }

    let response;

    try {
      response = await fetch(
        `${API_BASE_URL}${endpoint}`,
        {
          ...fetchOptions,
          headers,
          body: body === undefined
            ? undefined
            : isFormData
              ? body
              : JSON.stringify(body)
        }
      );
    } catch {
      throw new ApiError(
        "Cannot connect to the server. Check that the backend is running.",
        0
      );
    }

    if (response.status === 204) {
      return null;
    }

    const contentType =
      response.headers.get("content-type") || "";

    let data;

    if (contentType.includes("application/json")) {
      data = await response.json();
    } else {
      data = await response.text();
    }

    if (!response.ok) {
      if (response.status === 401 && auth) {
        clearSession();
      }

      const serverMessage =
        data && typeof data === "object"
          ? data.message || data.detail || data.error
          : null;

      const fallbackMessages = {
        400: "Invalid request. Please check your details.",
        401: "Session expired. Please log in again.",
        403: "You do not have permission to perform this action.",
        404: "Requested information was not found.",
        409: "This action conflicts with the current record.",
        500: "An internal server error occurred."
      };

      throw new ApiError(
        serverMessage ||
          fallbackMessages[response.status] ||
          `Request failed (${response.status}).`,
        response.status,
        data
      );
    }

    return data;
  }

  const api = {
    get(endpoint, options = {}) {
      return request(endpoint, {
        ...options,
        method: "GET"
      });
    },

    post(endpoint, body, options = {}) {
      return request(endpoint, {
        ...options,
        method: "POST",
        body
      });
    },

    patch(endpoint, body, options = {}) {
      return request(endpoint, {
        ...options,
        method: "PATCH",
        body
      });
    },

    put(endpoint, body, options = {}) {
      return request(endpoint, {
        ...options,
        method: "PUT",
        body
      });
    },

    delete(endpoint, options = {}) {
      return request(endpoint, {
        ...options,
        method: "DELETE"
      });
    },

    getToken,
    getCurrentUser,
    clearSession,
    isAuthenticated,
    ApiError
  };

  window.MediCareAPI = Object.freeze(api);
})();
