const API_URL = `${import.meta.env.VITE_API_URL}/requests`;

const request = async (path = "", options = {}) => {
  const token = localStorage.getItem("token");
  const headers = { ...options.headers };
  if (token && !Object.hasOwn(headers, "Authorization")) headers.Authorization = `Bearer ${token}`;
  if (headers.Authorization === undefined) delete headers.Authorization;
  const response = await fetch(`${API_URL}${path}`, { ...options, headers });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "No se pudo gestionar el encargo.");
  return data;
};

export const getRequestQuote = () => request("/quote");
export const confirmRequest = () => request("/", { method: "POST" });
export const getAdminRequests = () => request("/");
export const deleteAdminRequest = (id) => request(`/${id}`, { method: "DELETE" });
export const getGuestRequestQuote = (payload) => request("/guest/quote", { method: "POST", headers: { "Content-Type": "application/json", Authorization: undefined }, body: JSON.stringify(payload) });
export const confirmGuestRequest = (payload) => request("/guest", { method: "POST", headers: { "Content-Type": "application/json", Authorization: undefined }, body: JSON.stringify(payload) });
