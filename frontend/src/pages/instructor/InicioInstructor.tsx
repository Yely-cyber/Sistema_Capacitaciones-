import { useEffect, useState } from 'react'
import { api } from '../../api/cliente'
import { useSesion } from '../../auth/useSesion'
import { Icon } from '../../components/Icon'

interface Perfil {
  dni: string
  nombres: string
  rol: string
}

export default function InicioInstructor() {
  const { usuario } = useSesion()
  const [perfil, setPerfil] = useState<Perfil | null>(null)

  // Petición protegida: si el token venció, el interceptor lleva al login
  useEffect(() => {
    api
      .get<Perfil>('/auth/perfil')
      .then((res) => setPerfil(res.data))
      .catch(() => undefined)
  }, [])

  return (
    <>
      <div className="page-head">
        <div>
          <p className="eyebrow">
            <Icon name="home" size={16} /> Panel del instructor
          </p>
          <h1>Bienvenido(a), {usuario?.nombres}</h1>
          <p className="muted">
            Desde aquí gestionarás tus capacitaciones y la asistencia del serenazgo.
          </p>
        </div>
      </div>
      {perfil && (
        <p className="muted small">
          <Icon name="checkCircle" size={14} /> Sesión verificada por la API · DNI {perfil.dni}
        </p>
      )}
    </>
  )
}
