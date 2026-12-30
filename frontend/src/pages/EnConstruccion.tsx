import { Icon } from '../components/Icon'

/** Pantalla temporal para las secciones de las siguientes historias. */
export default function EnConstruccion({ titulo }: { titulo: string }) {
  return (
    <>
      <div className="page-head">
        <div>
          <h1>{titulo}</h1>
        </div>
      </div>
      <section className="card en-construccion">
        <Icon name="info" size={28} />
        <strong>Sección en construcción</strong>
        <p className="muted">Se implementará en los siguientes sprints.</p>
      </section>
    </>
  )
}
