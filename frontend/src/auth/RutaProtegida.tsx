import { useEffect, type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import SinPermisoPage from '../pages/SinPermisoPage'
import { leerSesion } from './almacenamiento'
import type { Rol } from './tipos'
import { useSesion } from './useSesion'

interface Props {
  roles: Rol[]
  children: ReactNode
}

/**
 * Protege pantallas privadas según el rol.
 * Es solo una protección de interfaz: la seguridad real la da la API (ST-3.1).
 */
export default function RutaProtegida({ roles, children }: Props) {
  const { usuario, cerrarSesion } = useSesion()
  const location = useLocation()

  // El token pudo vencer mientras la pestaña estaba abierta
  const vencida = usuario !== null && leerSesion() === null
  useEffect(() => {
    if (vencida) cerrarSesion(true)
  }, [vencida, cerrarSesion])

  // Sin sesión, o con el token ya vencido → al login
  if (!usuario || vencida) {
    return <Navigate to="/login" replace state={{ desde: location.pathname }} />
  }

  if (!roles.includes(usuario.rol)) {
    return <SinPermisoPage />
  }

  return children
}
