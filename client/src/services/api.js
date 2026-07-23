import axios from 'axios';

// En producción nginx proxya /api → servicio api de Docker (mismo origen, sin CORS).
const API_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  },
  timeout: 10000
});

api.interceptors.response.use(
  response => response,
  error => {
    console.error('Error API:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

export default api;
