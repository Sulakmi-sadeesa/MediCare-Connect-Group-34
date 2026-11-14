
const API_BASE_URL = "http://localhost:8080/api";

class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function apiRequest(endpoint, options = {}) {
  const token = sessionStorage.getItem("authToken");

  const headers = new Headers(options.headers || {});

  if (!(options.body instanceof FormData) && options.body != null) {
    if (!headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
  }

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response;

  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers
    });
  } catch {
    throw new ApiError(
      "Unable to connect to the server.",
      0
    );
  }

  if (response.status === 401) {
    sessionStorage.removeItem("authToken");
    throw new ApiError(
      "Your session has expired. Please log in again.",
      401
    );
  }

  if (response.status === 204) {
    return null;
  }

  const contentType =
    response.headers.get("content-type") || "";

  const data = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message =
      typeof data === "object" && data !== null
        ? data.message || data.detail || data.error
        : null;

    throw new ApiError(
      message || `Request failed (${response.status})`,
      response.status
    );
  }

  return data;
}

const api = {
  get(endpoint) {
    return apiRequest(endpoint);
  },

  post(endpoint, body) {
    return apiRequest(endpoint, {
      method: "POST",
      body: JSON.stringify(body)
    });
  },

  patch(endpoint, body) {
    return apiRequest(endpoint, {
      method: "PATCH",
      body: JSON.stringify(body)
    });
  },

  put(endpoint, body) {
    return apiRequest(endpoint, {
      method: "PUT",
      body: JSON.stringify(body)
    });
  },

  delete(endpoint) {
    return apiRequest(endpoint, {
      method: "DELETE"
    });
  }
};

window.MediCareAPI = api;
