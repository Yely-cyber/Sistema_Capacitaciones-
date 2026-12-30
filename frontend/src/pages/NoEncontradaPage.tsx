import { Link } from 'react-router'

export default function NoEncontradaPage() {
  return (
    <section className="pagina-estado">
      <h1>404</h1>
      <p>La página que buscas no existe.</p>
      <Link to="/">Ir al inicio</Link>
    </section>
  )
}
