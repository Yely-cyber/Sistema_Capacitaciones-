import { Link } from 'react-router'
import { useSesion } from '../auth/useSesion'
import { RUTA_INICIO } from '../auth/tipos'

export default function SinPermisoPage() {
  const { usuario } = useSesion()
  const inicio = (usuario && RUTA_INICIO[usuario.rol]) ?? '/login'

  return (
    <section className="pagina-estado">
      <h1>403</h1>
      <p>No tienes permiso para ver esta sección.</p>
      <Link to={inicio}>Volver a mi inicio</Link>
    </section>
  )
}
