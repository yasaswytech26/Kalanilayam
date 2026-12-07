import axios from 'axios';

function resolveBaseUrl() {
  const configured = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
  if (typeof window !== 'undefined' && configured.includes('localhost')) {
    const host = window.location.hostname;
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return configured.replace('localhost', host);
    }
  }
  return configured;
}

export const API_BASE = resolveBaseUrl();

const api = axios.create({
  baseURL: API_BASE,
  timeout: 60000,
});

api.interceptors.request.use(config => {
  const token = localStorage.getItem('kdc_admin_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default api;
