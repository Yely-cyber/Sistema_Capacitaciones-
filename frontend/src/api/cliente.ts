import axios from 'axios'
import { obtenerToken } from '../auth/almacenamiento'

/** Cliente HTTP único para toda la web. Usar siempre este en lugar de fetch o axios directo. */
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:3000',
})

// Agrega el token a cada petición
api.interceptors.request.use((config) => {
  const token = obtenerToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})
