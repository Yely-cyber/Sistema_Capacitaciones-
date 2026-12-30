/**
 * ST-2.4: Entidades aliadas (ruta /coordinador/entidades).
 * Basada en la pantalla de la HU-02; agrega tipo y contacto institucional,
 * y permite editar. Conectada a /entidades-aliadas.
 */
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  actualizarEntidad,
  cambiarEstadoEntidad,
  crearEntidad,
  listarEntidades,
  NOMBRE_TIPO,
  type EntidadAliada,
  type TipoEntidad,
} from '../../api/entidades'
import { estadoHttp, mensajeDeError } from '../../api/errores'
import { Alert, ConfirmDialog, Toast } from '../../components/Feedback'
import { Icon } from '../../components/Icon'

type Campo = 'nombre' | 'tipo' | 'contacto'
type Errores = Partial<Record<Campo, string>>

const CLASE_TIPO: Record<TipoEntidad, string> = {
  PNP: 'tag--instructor',
  BOMBEROS: 'tag--coordinador',
  OTRA: 'tag--sereno',
}

export default function EntidadesPage() {
  const [entidades, setEntidades] = useState<EntidadAliada[] | null>(null)
  const [errorCarga, setErrorCarga] = useState<string | null>(null)
  const [recarga, setRecarga] = useState(0)

  const [editandoId, setEditandoId] = useState<number | null>(null)
  const [nombre, setNombre] = useState('')
  const [tipo, setTipo] = useState<TipoEntidad | ''>('')
  const [contacto, setContacto] = useState('')
  const [errores, setErrores] = useState<Errores>({})
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)

  const [pendiente, setPendiente] = useState<EntidadAliada | null>(null)
  const [procesando, setProcesando] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const cerrarToast = useCallback(() => setToast(null), [])

  useEffect(() => {
    let cancelado = false
    listarEntidades()
      .then((lista) => {
        if (cancelado) return
        setEntidades(lista)
        setErrorCarga(null)
      })
      .catch((err: unknown) => {
        if (!cancelado) setErrorCarga(mensajeDeError(err, 'No se pudieron cargar las entidades.'))
      })
    return () => {
      cancelado = true
    }
  }, [recarga])

  function limpiarFormulario() {
    setEditandoId(null)
    setNombre('')
    setTipo('')
    setContacto('')
    setErrores({})
    setErrorGeneral(null)
  }

  function editar(entidad: EntidadAliada) {
    setEditandoId(entidad.id)
    setNombre(entidad.nombre)
    setTipo(entidad.tipo)
    setContacto(entidad.contacto)
    setErrores({})
    setErrorGeneral(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function validar(): Errores {
    const e: Errores = {}
    if (nombre.trim().length < 3) e.nombre = 'Ingresa el nombre de la entidad.'
    if (!tipo) e.tipo = 'Selecciona el tipo.'
    if (contacto.trim().length < 3) e.contacto = 'Ingresa un teléfono o correo institucional.'
    return e
  }

  async function guardar(e: FormEvent) {
    e.preventDefault()
    setErrorGeneral(null)
    const encontrados = validar()
    setErrores(encontrados)
    if (Object.keys(encontrados).length > 0 || !tipo) return

    const datos = { nombre: nombre.trim(), tipo, contacto: contacto.trim() }
    setGuardando(true)
    try {
      if (editandoId !== null) {
        await actualizarEntidad(editandoId, datos)
        setToast(`Entidad «${datos.nombre}» actualizada.`)
      } else {
        await crearEntidad(datos)
        setToast(`Entidad «${datos.nombre}» registrada.`)
      }
      limpiarFormulario()
      setRecarga((n) => n + 1)
    } catch (err) {
      if (estadoHttp(err) === 409) setErrores({ nombre: mensajeDeError(err) })
      else setErrorGeneral(mensajeDeError(err, 'No se pudo guardar la entidad.'))
    } finally {
      setGuardando(false)
    }
  }

  async function confirmarCambio() {
    if (!pendiente) return
    setProcesando(true)
    try {
      await cambiarEstadoEntidad(pendiente.id, !pendiente.activo)
      setToast(
        pendiente.activo ? `«${pendiente.nombre}» desactivada.` : `«${pendiente.nombre}» activada.`,
      )
      setRecarga((n) => n + 1)
    } catch (err) {
      setToast(mensajeDeError(err))
    } finally {
      setPendiente(null)
      setProcesando(false)
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <p className="eyebrow">
            <Icon name="building" size={16} /> Instituciones
          </p>
          <h1>Entidades aliadas</h1>
          <p className="muted">
            Instituciones que dictan capacitaciones. Cada instructor representa a una de ellas.
          </p>
        </div>
      </div>

      <form className="card form-card" onSubmit={guardar} noValidate>
        <div className="form-card__head">
          <span className="form-card__icon">
            <Icon name={editandoId !== null ? 'edit' : 'plus'} />
          </span>
          <div>
            <h2>{editandoId !== null ? 'Editar entidad aliada' : 'Registrar nueva entidad'}</h2>
            <p className="muted small">Los campos marcados con * son obligatorios.</p>
          </div>
        </div>

        {errorGeneral && <Alert>{errorGeneral}</Alert>}

        <div className="field">
          <label htmlFor="entidad-nombre">Nombre *</label>
          <div className={`input${errores.nombre ? ' has-error' : ''}`}>
            <Icon name="building" />
            <input
              id="entidad-nombre"
              placeholder="Ej. Comisaría PNP de Oropesa"
              value={nombre}
              onChange={(e) => {
                setNombre(e.target.value)
                setErrores((x) => ({ ...x, nombre: undefined }))
              }}
              aria-invalid={!!errores.nombre}
            />
          </div>
          {errores.nombre && <p className="field__error">{errores.nombre}</p>}
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="entidad-tipo">Tipo *</label>
            <div className={`select select--field${errores.tipo ? ' has-error' : ''}`}>
              <select
                id="entidad-tipo"
                value={tipo}
                onChange={(e) => {
                  setTipo(e.target.value as TipoEntidad)
                  setErrores((x) => ({ ...x, tipo: undefined }))
                }}
                aria-invalid={!!errores.tipo}
              >
                <option value="" disabled>
                  Selecciona el tipo
                </option>
                <option value="PNP">PNP</option>
                <option value="BOMBEROS">Bomberos</option>
                <option value="OTRA">Otra</option>
              </select>
              <Icon name="chevronDown" size={16} />
            </div>
            {errores.tipo && <p className="field__error">{errores.tipo}</p>}
          </div>
          <div className="field">
            <label htmlFor="entidad-contacto">Contacto institucional *</label>
            <div className={`input${errores.contacto ? ' has-error' : ''}`}>
              <input
                id="entidad-contacto"
                placeholder="Teléfono o correo de la institución"
                value={contacto}
                onChange={(e) => {
                  setContacto(e.target.value)
                  setErrores((x) => ({ ...x, contacto: undefined }))
                }}
                aria-invalid={!!errores.contacto}
              />
            </div>
            {errores.contacto && <p className="field__error">{errores.contacto}</p>}
          </div>
        </div>

        <div className="form-actions">
          {editandoId !== null && (
            <button type="button" className="btn btn--ghost" onClick={limpiarFormulario}>
              Cancelar
            </button>
          )}
          <button type="submit" className="btn btn--primary" disabled={guardando}>
            {!guardando && editandoId === null && <Icon name="plus" />}
            {guardando ? 'Guardando…' : editandoId !== null ? 'Guardar cambios' : 'Agregar entidad'}
          </button>
        </div>
      </form>

      <section className="card table-card">
        <div className="table-card__head">
          <h2>Entidades registradas</h2>
        </div>
        {errorCarga && (
          <div className="table-card__msg">
            <Alert>{errorCarga}</Alert>
          </div>
        )}
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Entidad</th>
                <th>Tipo</th>
                <th>Instructores</th>
                <th>Estado</th>
                <th className="table__actions-col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {entidades === null && !errorCarga && (
                <tr>
                  <td colSpan={5} className="table__empty">
                    Cargando entidades…
                  </td>
                </tr>
              )}
              {entidades?.length === 0 && (
                <tr>
                  <td colSpan={5} className="table__empty">
                    Aún no hay entidades registradas.
                  </td>
                </tr>
              )}
              {entidades?.map((ent) => (
                <tr key={ent.id} className={ent.activo ? undefined : 'is-inactive'}>
                  <td>
                    <strong className="cell-name">{ent.nombre}</strong>
                    <span className="cell-sub">{ent.contacto}</span>
                  </td>
                  <td>
                    <span className={`tag ${CLASE_TIPO[ent.tipo]}`}>{NOMBRE_TIPO[ent.tipo]}</span>
                  </td>
                  <td>
                    {ent.instructores} {ent.instructores === 1 ? 'instructor' : 'instructores'}
                    <span className="cell-sub">{ent.instructoresActivos} con acceso activo</span>
                  </td>
                  <td>
                    <span className={`status status--${ent.activo ? 'activa' : 'inactiva'}`}>
                      {ent.activo ? 'Activa' : 'Inactiva'}
                    </span>
                  </td>
                  <td>
                    <div className="table__actions">
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => editar(ent)}
                        aria-label={`Editar ${ent.nombre}`}
                        title="Editar datos"
                      >
                        <Icon name="edit" size={16} />
                      </button>
                      <button
                        type="button"
                        className={`btn btn--sm ${ent.activo ? 'btn--outline-danger' : 'btn--outline-primary'}`}
                        onClick={() => setPendiente(ent)}
                      >
                        {ent.activo ? 'Desactivar' : 'Activar'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="footnote-block">
        <Alert tone="info">
          Desactivar una entidad solo evita que se asigne a nuevos instructores. Los accesos de sus
          instructores se gestionan uno por uno en Usuarios.
        </Alert>
      </div>

      <ConfirmDialog
        open={pendiente !== null}
        title={pendiente?.activo ? 'Desactivar entidad' : 'Activar entidad'}
        confirmLabel={pendiente?.activo ? 'Desactivar' : 'Activar'}
        tone={pendiente?.activo ? 'danger' : 'primary'}
        busy={procesando}
        onConfirm={confirmarCambio}
        onCancel={() => setPendiente(null)}
      >
        {pendiente &&
          (pendiente.activo ? (
            <p>
              <strong>{pendiente.nombre}</strong> ya no se podrá asignar a nuevos instructores. Sus
              instructores actuales conservan su acceso.
            </p>
          ) : (
            <p>
              <strong>{pendiente.nombre}</strong> se podrá volver a asignar a instructores.
            </p>
          ))}
      </ConfirmDialog>

      <Toast message={toast} onClose={cerrarToast} />
    </>
  )
}
