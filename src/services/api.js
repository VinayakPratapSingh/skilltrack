const API_BASE = import.meta.env.VITE_API_URL || "/api";

/**
 * Sends a JSON HTTP request to the backend API and automatically includes
 * the saved JWT Bearer token when present in localStorage.
 */
async function request(path, options = {}) {
  const token = localStorage.getItem("token");
  const headers = {
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : null;

  if (!response.ok) {
    const error = new Error(
      data?.message || `Request failed (${response.status})`
    );
    error.status = response.status;
    error.code = data?.code || null;
    throw error;
  }

  return data;
}

export const authApi = {
  register: (payload) =>
    request("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  verifyEmail: (token) =>
    request("/auth/verify-email", {
      method: "POST",
      body: JSON.stringify({ token })
    }),
  resendVerification: (email) =>
    request("/auth/resend-verification", {
      method: "POST",
      body: JSON.stringify({ email })
    }),
  login: (payload) =>
    request("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  getMe: () => request("/auth/me"),
  forgotPassword: (email) =>
    request("/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email })
    }),
  resetPassword: (token, password) =>
    request(`/auth/reset-password/${encodeURIComponent(token)}`, {
      method: "POST",
      body: JSON.stringify({ password })
    })
};

export const applicationsApi = {
  getAll: (params = {}) => {
    const query = new URLSearchParams();

    if (params.search?.trim()) query.set("search", params.search.trim());
    if (params.status && params.status !== "All") query.set("status", params.status);
    if (params.sortBy) query.set("sortBy", params.sortBy);
    if (params.order) query.set("order", params.order);
    if (params.page) query.set("page", String(params.page));
    if (params.limit) query.set("limit", String(params.limit));

    const queryString = query.toString();
    return request(queryString ? `/applications?${queryString}` : "/applications");
  },
  getAnalytics: () => request("/applications/analytics"),
  create: (payload) =>
    request("/applications", {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  update: (id, payload) =>
    request(`/applications/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(payload)
    }),
  remove: (id) =>
    request(`/applications/${encodeURIComponent(id)}`, {
      method: "DELETE"
    })
};

export const interviewsApi = {
  getAll: (params = {}) => {
    const query = new URLSearchParams();
    if (params.upcoming) query.set("upcoming", "true");
    if (params.status && params.status !== "All") query.set("status", params.status);
    if (params.applicationId) query.set("applicationId", params.applicationId);

    const queryString = query.toString();
    return request(queryString ? `/interviews?${queryString}` : "/interviews");
  },
  create: (payload) =>
    request("/interviews", {
      method: "POST",
      body: JSON.stringify(payload)
    }),
  update: (id, payload) =>
    request(`/interviews/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(payload)
    }),
  remove: (id) =>
    request(`/interviews/${encodeURIComponent(id)}`, {
      method: "DELETE"
    })
};

export const activitiesApi = {
  getAll: (params = {}) => {
    const query = new URLSearchParams();
    if (params.type && params.type !== "All") query.set("type", params.type);
    if (params.page) query.set("page", String(params.page));
    if (params.limit) query.set("limit", String(params.limit));

    const queryString = query.toString();
    return request(queryString ? `/activities?${queryString}` : "/activities");
  }
};

export const usersApi = {
  updateProfile: (payload) =>
    request("/users/profile", {
      method: "PUT",
      body: JSON.stringify(payload)
    }),
  changePassword: (payload) =>
    request("/users/password", {
      method: "PUT",
      body: JSON.stringify(payload)
    }),
  deleteAccount: (password) =>
    request("/users/account", {
      method: "DELETE",
      body: JSON.stringify({ password })
    })
};
