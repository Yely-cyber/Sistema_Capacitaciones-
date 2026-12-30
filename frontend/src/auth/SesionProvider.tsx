import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { borrarSesion, guardarSesion, leerSesion } from './almacenamiento'
import { SesionContext } from './SesionContext'
import type { RespuestaLogin, UsuarioSesion } from './tipos'

export function SesionProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<UsuarioSesion | null>(
    () => leerSesion()?.usuario ?? null,
  )

  const [sesionExpirada, setSesionExpirada] = useState(false)

  const iniciarSesion = useCallback(
    (respuesta: RespuestaLogin, recordar: boolean) => {
      guardarSesion(
        { token: respuesta.access_token, usuario: respuesta.usuario },
        recordar,
      )
      setUsuario(respuesta.usuario)
      setSesionExpirada(false)
    },
    [],
  )

  const cerrarSesion = useCallback((expirada = false) => {
    borrarSesion()
    setUsuario(null)
    setSesionExpirada(expirada)
  }, [])

  const valor = useMemo(
    () => ({ usuario, iniciarSesion, cerrarSesion, sesionExpirada }),
    [usuario, iniciarSesion, cerrarSesion, sesionExpirada],
  )

  return <SesionContext value={valor}>{children}</SesionContext>
}
