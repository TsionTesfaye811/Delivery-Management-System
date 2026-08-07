const API_BASE_URL = import.meta.env.VITE_API_URL || "https://delivery-management-system-lukx.onrender.com";

async function request(path, { method = "GET", body, token } = {}) {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const message = data?.message || `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data;
}

/** Admin image upload; multipart field name must be `image`. */
async function adminUploadImage(file, token) {
  const fd = new FormData();
  fd.append("image", file);
  const res = await fetch(`${API_BASE_URL}/api/admin/upload`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: fd,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const message = data?.message || `Upload failed (${res.status})`;
    throw new Error(message);
  }
  return data;
}

export const api = {
  register: (payload) => request("/api/auth/register", { method: "POST", body: payload }),
  login: (payload) => request("/api/auth/login", { method: "POST", body: payload }),
  forgotPassword: (payload) =>
    request("/api/auth/forgot-password", { method: "POST", body: payload }),
  resetPassword: (payload) =>
    request("/api/auth/reset-password", { method: "POST", body: payload }),
  getProducts: () => request("/api/products"),
  getProduct: (id) => request(`/api/products/${id}`),
  /** Venues with nested categories and products (menu for home page). */
  getMenu: () => request("/api/venues/menu"),
  /** Flat venue list (for admin product form). */
  getVenues: () => request("/api/venues"),
  /** Orders (requires JWT token) */
  createOrder: (payload, token) => request("/api/orders", { method: "POST", body: payload, token }),
  getOrders: (token) => request("/api/orders", { token }),
  getOrder: (id, token) => request(`/api/orders/${id}`, { token }),
  getOrderStatus: (id, token) => request(`/api/orders/${id}/status`, { token }),
  cancelOrder: (id, token) => request(`/api/orders/${id}/cancel`, { method: "POST", token }),
  deleteOrder: (id, token) => request(`/api/orders/${id}`, { method: "DELETE", token }),
  /** Driver (requires JWT token with role=driver) */
  driverGetAvailableOrders: (token) => request("/api/driver/orders/available", { token }),
  driverAcceptOrder: (id, token) => request(`/api/driver/orders/${id}/accept`, { method: "POST", token }),
  driverGetOrder: (id, token) => request(`/api/driver/orders/${id}`, { token }),
  driverUpdateDeliveryStatus: (id, status, token) =>
    request(`/api/driver/orders/${id}/delivery-status`, { method: "PATCH", body: { status }, token }),
  /** Set kitchen step (order.status = preparing). Requires assigned delivery. */
  driverUpdateOrderStatus: (id, orderStatus, token) =>
    request(`/api/driver/orders/${id}/order-status`, { method: "PATCH", body: { orderStatus }, token }),
  driverGetDeliveries: (token) => request("/api/driver/deliveries", { token }),
  driverHideOrderFromList: (id, token) =>
    request(`/api/driver/orders/${id}/hide-from-list`, { method: "POST", token }),
  driverReportIssue: (id, message, token) =>
    request(`/api/driver/orders/${id}/report-issue`, {
      method: "POST",
      body: { message: message || "" },
      token,
    }),
  /** Admin */
  adminGetStats: (token) => request("/api/admin/stats", { token }),
  adminGetVenuesAdmin: (token) => request("/api/admin/venues", { token }),
  adminCreateVenue: (body, token) => request("/api/admin/venues", { method: "POST", body, token }),
  adminUpdateVenue: (id, body, token) =>
    request(`/api/admin/venues/${id}`, { method: "PATCH", body, token }),
  adminDeleteVenue: (id, token) => request(`/api/admin/venues/${id}`, { method: "DELETE", token }),
  adminGetDrivers: (token) => request("/api/admin/drivers", { token }),
  adminGetUsers: (token, role) => {
    const q = role ? `?role=${encodeURIComponent(role)}` : "";
    return request(`/api/admin/users${q}`, { token });
  },
  adminCreateUser: (body, token) =>
    request("/api/admin/users", { method: "POST", body, token }),
  adminUpdateUser: (id, body, token) =>
    request(`/api/admin/users/${id}`, { method: "PATCH", body, token }),
  adminDeleteUser: (id, token) => request(`/api/admin/users/${id}`, { method: "DELETE", token }),
  adminGetProducts: (token) => request("/api/admin/products", { token }),
  adminCreateProduct: (body, token) =>
    request("/api/admin/products", { method: "POST", body, token }),
  adminUpdateProduct: (id, body, token) =>
    request(`/api/admin/products/${id}`, { method: "PATCH", body, token }),
  adminDeleteProduct: (id, token) => request(`/api/admin/products/${id}`, { method: "DELETE", token }),
  adminGetOrders: (token) => request("/api/admin/orders", { token }),
  adminGetOrder: (id, token) => request(`/api/admin/orders/${id}`, { token }),
  adminUpdateOrderStatus: (id, status, token) =>
    request(`/api/admin/orders/${id}`, { method: "PATCH", body: { status }, token }),
  adminAssignDriver: (orderId, driverId, token) =>
    request(`/api/admin/orders/${orderId}/assign-driver`, {
      method: "POST",
      body: { driverId },
      token,
    }),
  adminGetDeliveryIssues: (token) => request("/api/admin/delivery-issues", { token }),
  adminUpdateIssueStatus: (issueId, status, token) =>
    request(`/api/admin/delivery-issues/${issueId}`, { method: "PATCH", body: { status }, token }),
  adminUploadImage,
};

