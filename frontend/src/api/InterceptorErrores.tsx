import { isAxiosError } from 'axios'
import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { useSesion } from '../auth/useSesion'
import { api } from './cliente'

/**
 * Reacciona a los errores 401 y 403 de la API en toda la web.
 * El login queda excluido: sus 401/403 los muestra su propio formulario.
 */
export default function InterceptorErrores() {
  const navigate = useNavigate()
  const { cerrarSesion } = useSesion()

  useEffect(() => {
    const id = api.interceptors.response.use(undefined, (error: unknown) => {
      if (isAxiosError(error) && !error.config?.url?.includes('/auth/login')) {
        if (error.response?.status === 401) {
          cerrarSesion(true)
          navigate('/login', { replace: true })
        } else if (error.response?.status === 403) {
          navigate('/sin-permiso', { replace: true })
        }
      }
      return Promise.reject(error)
    })
    return () => api.interceptors.response.eject(id)
  }, [navigate, cerrarSesion])

  return null
}
