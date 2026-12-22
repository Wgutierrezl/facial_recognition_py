import axios from 'axios';
import StorageService from './storage';
import { ImageFile } from './models/user';

const api=axios.create({
    /* baseURL:'https://d12eeav48qadl8.cloudfront.net/api', */
    baseURL: 'http://192.168.40.2:8000/api'
    /* timeout: 10000 */
});

// Attaches the session token, when there is one, to every request.
api.interceptors.request.use(async (config) => {
  const token = await StorageService.getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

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

const NO_RESPONSE_MESSAGE = 'No se pudo conectar con el servidor. Verifica tu conexión.';

// Turns an axios failure into an Error whose message the screens can show.
export function toApiError(error: any, fallback: string): Error {
  if (!error?.response && error?.request) {
    return new Error(NO_RESPONSE_MESSAGE);
  }
  return new Error(getErrorMessage(error, fallback));
}

// The multipart part React Native expects for a local image file.
export function imagePart(file: ImageFile, fallbackName = 'face.jpg'): Blob {
  return {
    uri: file.uri,
    type: file.type || 'image/jpeg',
    name: file.name || fallbackName,
  } as unknown as Blob;
}

export const MULTIPART = { headers: { 'Content-Type': 'multipart/form-data' } };
