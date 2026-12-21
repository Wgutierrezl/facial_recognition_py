import axios from 'axios';
import StorageService from './storage';

const api=axios.create({
    /* baseURL:'https://d12eeav48qadl8.cloudfront.net/api', */
    baseURL: 'http://192.168.40.2:8000/api'
    /* timeout: 10000 */
});

api.interceptors.request.use(
  async (config) => {
    // ⛔ skipAuth → no token
    if ((config.headers as any)?.skipAuth) {
      delete config.headers?.Authorization;
      return config;
    }

    // 🔑 leer token desde SecureStore
    const token = await StorageService.getToken();

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);


export default api;

// Reads the backend error message from `{"detail": ...}`.
// FastAPI request-validation errors (422) send `detail` as a list of objects.
export function getErrorMessage(error: any, fallback: string): string {
  const detail = error?.response?.data?.detail;
  if (typeof detail === 'string' && detail.length > 0) {
    return detail;
  }
  if (Array.isArray(detail) && detail.length > 0) {
    return detail.map((item: any) => item?.msg ?? String(item)).join(', ');
  }
  return error?.message || fallback;
}
