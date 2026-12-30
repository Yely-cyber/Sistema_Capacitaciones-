/**
 * ST-2.4: Lista de usuarios del coordinador.
 * Basada en la pantalla "Control de accesos" de la HU-02; conectada a GET /usuarios
 * (filtros, búsqueda y paginación en el servidor) y PATCH /usuarios/:id/estado.
 */
import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { mensajeDeError } from '../../api/errores'
import {
  cambiarEstadoUsuario,
  listarUsuarios,
  NOMBRE_ROL,
  type ListaUsuarios,
  type Usuario,
} from '../../api/usuarios'
import { idUsuarioActual } from '../../auth/almacenamiento'
import type { Rol } from '../../auth/tipos'
import { Alert, ConfirmDialog, Toast } from '../../components/Feedback'
import { Icon } from '../../components/Icon'

const POR_PAGINA = 10

const CLASE_ROL: Record<Rol, string> = {
  COORDINADOR: 'tag--coordinador',
  INSTRUCTOR: 'tag--instructor',
  PARTICIPANTE: 'tag--sereno',
}

type FiltroRol = '' | Rol
type FiltroEstado = '' | 'true' | 'false'

const dosDigitos = (n: number) => String(n).padStart(2, '0')

export default function UsuariosPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const avisoInicial = (location.state as { aviso?: string } | null)?.aviso ?? null

  const [buscar, setBuscar] = useState('')
  const [buscarAplicado, setBuscarAplicado] = useState('')
  const [rol, setRol] = useState<FiltroRol>('')
  const [estado, setEstado] = useState<FiltroEstado>('')
  const [pagina, setPagina] = useState(1)
  const [recarga, setRecarga] = useState(0)

  const [lista, setLista] = useState<ListaUsuarios | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pendiente, setPendiente] = useState<Usuario | null>(null)
  const [procesando, setProcesando] = useState(false)
  const [toast, setToast] = useState<string | null>(avisoInicial)
  const cerrarToast = useCallback(() => setToast(null), [])
  const miId = idUsuarioActual()

  // Limpia el aviso que llegó desde el formulario para que no reaparezca
  useEffect(() => {
    if (avisoInicial) navigate(location.pathname, { replace: true, state: null })
  }, [avisoInicial, navigate, location.pathname])

  // Espera a que el coordinador deje de escribir antes de buscar
  useEffect(() => {
    const t = setTimeout(() => {
      setBuscarAplicado(buscar.trim())
      setPagina(1)
    }, 300)
    return () => clearTimeout(t)
  }, [buscar])

  useEffect(() => {
    let cancelado = false
    listarUsuarios({
      rol: rol || undefined,
      activo: estado === '' ? undefined : estado === 'true',
      buscar: buscarAplicado || undefined,
      pagina,
      porPagina: POR_PAGINA,
    })
      .then((datos) => {
        if (cancelado) return
        setLista(datos)
        setError(null)
      })
      .catch((err: unknown) => {
        if (!cancelado) setError(mensajeDeError(err, 'No se pudo cargar la lista de usuarios.'))
      })
    return () => {
      cancelado = true
    }
  }, [rol, estado, buscarAplicado, pagina, recarga])

  async function confirmarCambio() {
    if (!pendiente) return
    setProcesando(true)
    const activar = !pendiente.activo
    try {
      await cambiarEstadoUsuario(pendiente.id, activar)
      setToast(
        activar
          ? `Cuenta de ${pendiente.nombres} ${pendiente.apellidos} activada.`
          : `Cuenta de ${pendiente.nombres} ${pendiente.apellidos} desactivada. Su registro se conserva.`,
      )
      setRecarga((n) => n + 1)
    } catch (err) {
      setToast(mensajeDeError(err))
    } finally {
      setPendiente(null)
      setProcesando(false)
    }
  }

  const resumen = lista?.resumen ?? { total: 0, activos: 0, inactivos: 0 }
  const desde = lista && lista.total > 0 ? (lista.pagina - 1) * lista.porPagina + 1 : 0
  const hasta = lista ? Math.min(lista.pagina * lista.porPagina, lista.total) : 0
  const totalPaginas = lista ? Math.max(1, Math.ceil(lista.total / lista.porPagina)) : 1
  const hayFiltros = Boolean(buscarAplicado || rol || estado)

  return (
    <>
      <div className="page-head">
        <div>
          <p className="eyebrow">
            <Icon name="users" size={16} /> Gestión de usuarios
          </p>
          <h1>Usuarios</h1>
          <p className="muted">
            Registra y administra las cuentas del serenazgo, los instructores y los coordinadores.
          </p>
        </div>
        <Link to="/coordinador/usuarios/nuevo" className="btn btn--primary">
          <Icon name="plus" /> Nuevo usuario
        </Link>
      </div>

      <div className="stats">
        <div className="stat">
          <span className="stat__icon stat__icon--blue">
            <Icon name="users" />
          </span>
          <div>
            <strong>{dosDigitos(resumen.total)}</strong>
            <span>Total de usuarios</span>
          </div>
        </div>
        <div className="stat">
          <span className="stat__icon stat__icon--green">
            <Icon name="checkCircle" />
          </span>
          <div>
            <strong>{dosDigitos(resumen.activos)}</strong>
            <span>Cuentas activas</span>
          </div>
        </div>
        <div className="stat">
          <span className="stat__icon stat__icon--gray">
            <Icon name="pauseCircle" />
          </span>
          <div>
            <strong>{dosDigitos(resumen.inactivos)}</strong>
            <span>Cuentas inactivas</span>
          </div>
        </div>
      </div>

      <section className="card table-card">
        <div className="table-card__head">
          <h2>Usuarios registrados</h2>
        </div>

        <div className="filters">
          <label className="input input--search">
            <Icon name="search" />
            <input
              type="search"
              placeholder="Buscar por nombre o DNI"
              value={buscar}
              onChange={(e) => setBuscar(e.target.value)}
              aria-label="Buscar usuarios"
            />
          </label>
          <div className="select">
            <select
              value={rol}
              onChange={(e) => {
                setRol(e.target.value as FiltroRol)
                setPagina(1)
              }}
              aria-label="Filtrar por rol"
            >
              <option value="">Todos los roles</option>
              <option value="PARTICIPANTE">Serenazgo</option>
              <option value="INSTRUCTOR">Instructores</option>
              <option value="COORDINADOR">Coordinadores</option>
            </select>
            <Icon name="chevronDown" size={16} />
          </div>
          <div className="select">
            <select
              value={estado}
              onChange={(e) => {
                setEstado(e.target.value as FiltroEstado)
                setPagina(1)
              }}
              aria-label="Filtrar por estado"
            >
              <option value="">Todos los estados</option>
              <option value="true">Activas</option>
              <option value="false">Inactivas</option>
            </select>
            <Icon name="chevronDown" size={16} />
          </div>
        </div>

        {error && (
          <div className="table-card__msg">
            <Alert>{error}</Alert>
          </div>
        )}

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Nombre completo</th>
                <th>Rol</th>
                <th>DNI (usuario)</th>
                <th>Estado</th>
                <th className="table__actions-col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {lista === null && !error && (
                <tr>
                  <td colSpan={5} className="table__empty">
                    Cargando usuarios…
                  </td>
                </tr>
              )}
              {lista !== null && lista.datos.length === 0 && (
                <tr>
                  <td colSpan={5} className="table__empty">
                    {hayFiltros
                      ? 'Ningún usuario coincide con los filtros.'
                      : 'Aún no hay usuarios registrados.'}
                  </td>
                </tr>
              )}
              {lista?.datos.map((u) => {
                const esPropia = u.id === miId
                const nombre = `${u.nombres} ${u.apellidos}`
                return (
                  <tr key={u.id} className={u.activo ? undefined : 'is-inactive'}>
                    <td>
                      <strong className="cell-name">{nombre}</strong>
                      <span className="cell-sub">
                        {u.entidadAliada?.nombre ??
                          (u.rol === 'PARTICIPANTE'
                            ? 'Área de Seguridad Ciudadana'
                            : 'Municipalidad de Oropesa')}
                      </span>
                    </td>
                    <td>
                      <span className={`tag ${CLASE_ROL[u.rol]}`}>{NOMBRE_ROL[u.rol]}</span>
                    </td>
                    <td className="mono">{u.dni}</td>
                    <td>
                      <span className={`status status--${u.activo ? 'activa' : 'inactiva'}`}>
                        {u.activo ? 'Activa' : 'Inactiva'}
                      </span>
                    </td>
                    <td>
                      <div className="table__actions">
                        <Link
                          to={`/coordinador/usuarios/${u.id}/editar`}
                          className="icon-btn"
                          aria-label={`Editar a ${nombre}`}
                          title="Editar datos"
                        >
                          <Icon name="edit" size={16} />
                        </Link>
                        <button
                          type="button"
                          className={`btn btn--sm ${u.activo ? 'btn--outline-danger' : 'btn--outline-primary'}`}
                          onClick={() => setPendiente(u)}
                          disabled={esPropia}
                          title={esPropia ? 'No puedes desactivar tu propia cuenta' : undefined}
                        >
                          {u.activo ? 'Desactivar' : 'Activar'}
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <div className="table-card__foot pager">
          <span>
            {lista && lista.total > 0
              ? `Mostrando ${desde}–${hasta} de ${lista.total} usuarios`
              : 'Sin resultados'}
          </span>
          <div className="pager__buttons">
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => setPagina((p) => p - 1)}
              disabled={pagina <= 1}
            >
              Anterior
            </button>
            <span className="muted small">
              Página {pagina} de {totalPaginas}
            </span>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => setPagina((p) => p + 1)}
              disabled={pagina >= totalPaginas}
            >
              Siguiente
            </button>
          </div>
        </div>
      </section>

      <p className="footnote">
        <Icon name="lock" size={14} /> Las contraseñas no se muestran. Para restablecer el acceso de
        un usuario, edítalo y define una nueva contraseña.
      </p>

      <ConfirmDialog
        open={pendiente !== null}
        title={pendiente?.activo ? 'Desactivar cuenta' : 'Activar cuenta'}
        confirmLabel={pendiente?.activo ? 'Desactivar' : 'Activar'}
        tone={pendiente?.activo ? 'danger' : 'primary'}
        busy={procesando}
        onConfirm={confirmarCambio}
        onCancel={() => setPendiente(null)}
      >
        {pendiente &&
          (pendiente.activo ? (
            <p>
              <strong>
                {pendiente.nombres} {pendiente.apellidos}
              </strong>{' '}
              ya no podrá ingresar a SISCAP. Su registro y su historial de capacitaciones se
              conservan, y puedes reactivar la cuenta cuando quieras.
            </p>
          ) : (
            <p>
              <strong>
                {pendiente.nombres} {pendiente.apellidos}
              </strong>{' '}
              podrá volver a ingresar con su DNI y su contraseña vigente.
            </p>
          ))}
      </ConfirmDialog>

      <Toast message={toast} onClose={cerrarToast} />
    </>
  )
}
