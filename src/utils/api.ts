import axios, {
  AxiosError,
  InternalAxiosRequestConfig,
} from "axios";

// ==========================================
// BASE URL — always ends WITHOUT trailing slash
// ==========================================
const BASE_URL =
  (import.meta.env.VITE_API_URL || "http://localhost:5000") + "/api";

// ==========================================
// AXIOS INSTANCE
// ==========================================
const api = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  timeout: 20000,
  headers: {
    "Content-Type": "application/json",
  },
});

// ==========================================
// PUBLIC ROUTES (no redirect on 401)
// ==========================================
const publicRoutes = [
  "/login",
  "/register",
  "/forgot-password",
  "/verify-otp",
  "/reset-password",
  "/alumni-setup-password",
];

// ==========================================
// CLEAR AUTH DATA
// ==========================================
const clearAuthData = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("userInfo");
  delete api.defaults.headers.common["Authorization"];
};

// ==========================================
// REQUEST INTERCEPTOR — attach JWT
// ==========================================
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    try {
      const token = localStorage.getItem("token");
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.log("REQUEST INTERCEPTOR ERROR:", error);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ==========================================
// RESPONSE INTERCEPTOR
// ==========================================
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<any>) => {
    // Network error
    if (!error.response) {
      console.log("NETWORK ERROR — is backend running on port 5000?");
      return Promise.reject({
        success: false,
        message: "Server unreachable. Make sure backend is running.",
      });
    }

    const status = error.response.status;

    if (status === 401) {
      console.log("401 — Token expired or invalid");
      clearAuthData();
      const currentPath = window.location.pathname;
      if (!publicRoutes.includes(currentPath)) {
        window.location.href = "/login";
      }
    }

    if (status === 403) {
      console.log("403 — Access denied");
    }

    if (status >= 500) {
      console.log("500 — Server error:", error.response.data?.message);
    }

    return Promise.reject(error);
  }
);

// ==========================================
// HELPER METHODS
// ==========================================
export const apiGet = async (url: string) => {
  const response = await api.get(url);
  return response.data;
};

export const apiPost = async (url: string, data?: any) => {
  const response = await api.post(url, data);
  return response.data;
};

export const apiPut = async (url: string, data?: any) => {
  const response = await api.put(url, data);
  return response.data;
};

export const apiPatch = async (url: string, data?: any) => {
  const response = await api.patch(url, data);
  return response.data;
};

export const apiDelete = async (url: string) => {
  const response = await api.delete(url);
  return response.data;
};

export default api;