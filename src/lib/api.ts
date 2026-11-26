import axios from 'axios';

const api = axios.create({
  baseURL: 'http://192.168.1.246:8000/api',
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Interceptor Request: Menyisipkan token Bearer otomatis dari sessionStorage
api.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Interceptor Response: Bersihkan sesi di sessionStorage jika mendapat 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = String(error?.config?.url || '');
    const isLoginRequest = requestUrl.includes('/login');

    if (error.response && error.response.status === 401 && !isLoginRequest) {
      sessionStorage.removeItem('auth_token');
      sessionStorage.removeItem('user');
    }

    return Promise.reject(error);
  }
);

export default api;