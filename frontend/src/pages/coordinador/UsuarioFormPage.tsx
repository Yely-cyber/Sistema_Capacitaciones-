/**
 * ST-2.4: Registro y edición de usuarios (rutas /coordinador/usuarios/nuevo y
 * /coordinador/usuarios/:id/editar). Basado en el formulario de la HU-02.
 */
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { listarEntidades, type EntidadAliada } from '../../api/entidades'
import { estadoHttp, mensajeDeError } from '../../api/errores'
import {
  actualizarUsuario,
  crearUsuario,
  NOMBRE_ROL,
  obtenerUsuario,
  type DatosUsuario,
} from '../../api/usuarios'
import { idUsuarioActual } from '../../auth/almacenamiento'
import type { Rol } from '../../auth/tipos'
import { BackLink } from '../../components/BackLink'
import { Alert } from '../../components/Feedback'
import { Icon } from '../../components/Icon'

const RUTA_LISTA = '/coordinador/usuarios'

type Campo = 'nombres' | 'apellidos' | 'dni' | 'rol' | 'entidadAliadaId' | 'password'
type Errores = Partial<Record<Campo, string>>

export default function UsuarioFormPage() {
  const { id: idParam } = useParams()
  const id = idParam ? Number(idParam) : null
  const editando = id !== null
  const esMiCuenta = editando && id === idUsuarioActual()
  const navigate = useNavigate()

  const [entidades, setEntidades] = useState<EntidadAliada[]>([])
  const [cargando, setCargando] = useState(true)
  const [noEncontrado, setNoEncontrado] = useState(false)

  const [nombres, setNombres] = useState('')
  const [apellidos, setApellidos] = useState('')
  const [dni, setDni] = useState('')
  const [rol, setRol] = useState<Rol | ''>('')
  const [entidadId, setEntidadId] = useState('')
  const [password, setPassword] = useState('')
  const [verPassword, setVerPassword] = useState(false)
  const [activo, setActivo] = useState(true)

  const [errores, setErrores] = useState<Errores>({})
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    let cancelado = false
    Promise.all([listarEntidades(), id !== null ? obtenerUsuario(id) : null])
      .then(([lista, usuario]) => {
        if (cancelado) return
        setEntidades(lista)
        if (usuario) {
          setNombres(usuario.nombres)
          setApellidos(usuario.apellidos)
          setDni(usuario.dni)
          setRol(usuario.rol)
          setEntidadId(usuario.entidadAliada ? String(usuario.entidadAliada.id) : '')
          setActivo(usuario.activo)
        }
      })
      .catch((err: unknown) => {
        if (cancelado) return
        if (estadoHttp(err) === 404) setNoEncontrado(true)
        else setErrorGeneral(mensajeDeError(err, 'No se pudieron cargar los datos.'))
      })
      .finally(() => {
        if (!cancelado) setCargando(false)
      })
    return () => {
      cancelado = true
    }
  }, [id])

  // Entidades que se pueden elegir: las activas y la que ya tenía asignada
  const opcionesEntidad = entidades.filter((e) => e.activo || String(e.id) === entidadId)

  function validar(): Errores {
    const e: Errores = {}
    if (nombres.trim().length < 2) e.nombres = 'Ingresa los nombres.'
    if (apellidos.trim().length < 2) e.apellidos = 'Ingresa los apellidos.'
    if (!/^\d{8}$/.test(dni)) e.dni = 'El DNI debe tener 8 dígitos.'
    if (!rol) e.rol = 'Selecciona un rol.'
    if (rol === 'INSTRUCTOR' && !entidadId) e.entidadAliadaId = 'Selecciona la entidad aliada.'
    if (!editando && password.length < 8)
      e.password = 'La contraseña inicial debe tener al menos 8 caracteres.'
    if (editando && password && password.length < 8)
      e.password = 'La nueva contraseña debe tener al menos 8 caracteres.'
    return e
  }

  async function guardar(e: FormEvent) {
    e.preventDefault()
    setErrorGeneral(null)
    const encontrados = validar()
    setErrores(encontrados)
    if (Object.keys(encontrados).length > 0 || !rol) return

    const datos: DatosUsuario = {
      dni,
      nombres: nombres.trim(),
      apellidos: apellidos.trim(),
      rol,
      ...(rol === 'INSTRUCTOR' ? { entidadAliadaId: Number(entidadId) } : {}),
      ...(password ? { password } : {}),
      ...(!editando ? { activo } : {}),
    }

    setGuardando(true)
    try {
      if (id !== null) {
        await actualizarUsuario(id, datos)
      } else {
        await crearUsuario(datos)
      }
      navigate(RUTA_LISTA, {
        state: {
          aviso: editando
            ? `Datos de ${datos.nombres} ${datos.apellidos} actualizados.`
            : `Usuario ${datos.nombres} ${datos.apellidos} registrado. Entrégale su DNI y su contraseña inicial por un canal privado.`,
        },
      })
    } catch (err) {
      if (estadoHttp(err) === 409) {
        setErrores({ dni: mensajeDeError(err) })
      } else {
        setErrorGeneral(mensajeDeError(err, 'No se pudo guardar.'))
      }
      setGuardando(false)
    }
  }

  const limpiarError = (campo: Campo) => setErrores((x) => ({ ...x, [campo]: undefined }))

  if (noEncontrado) {
    return (
      <>
        <BackLink to={RUTA_LISTA} label="Volver a Usuarios" />
        <h1 className="page-title">Usuario no encontrado</h1>
        <p className="muted">Es posible que el enlace sea incorrecto.</p>
      </>
    )
  }

  return (
    <>
      <BackLink to={RUTA_LISTA} label="Volver a Usuarios" />
      <h1 className="page-title">{editando ? 'Editar usuario' : 'Registrar usuario'}</h1>
      <p className="muted page-sub">
        {editando
          ? 'Actualiza los datos, el rol o la contraseña del usuario.'
          : 'Registra a un serenazgo, instructor o coordinador para darle acceso a SISCAP.'}
      </p>

      <div className="split">
        <form className="card form-card" onSubmit={guardar} noValidate aria-busy={cargando}>
          <div className="form-card__head">
            <span className="form-card__icon">
              <Icon name="user" />
            </span>
            <div>
              <h2>Datos del usuario</h2>
              <p className="muted small">Los campos marcados con * son obligatorios.</p>
            </div>
          </div>

          {errorGeneral && <Alert>{errorGeneral}</Alert>}

          <div className="field-row">
            <div className="field">
              <label htmlFor="nombres">Nombres *</label>
              <div className={`input${errores.nombres ? ' has-error' : ''}`}>
                <input
                  id="nombres"
                  placeholder="Ej. Rosa María"
                  value={nombres}
                  autoComplete="off"
                  onChange={(e) => {
                    setNombres(e.target.value)
                    limpiarError('nombres')
                  }}
                  aria-invalid={!!errores.nombres}
                />
              </div>
              {errores.nombres && <p className="field__error">{errores.nombres}</p>}
            </div>
            <div className="field">
              <label htmlFor="apellidos">Apellidos *</label>
              <div className={`input${errores.apellidos ? ' has-error' : ''}`}>
                <input
                  id="apellidos"
                  placeholder="Ej. Mamani Quispe"
                  value={apellidos}
                  autoComplete="off"
                  onChange={(e) => {
                    setApellidos(e.target.value)
                    limpiarError('apellidos')
                  }}
                  aria-invalid={!!errores.apellidos}
                />
              </div>
              {errores.apellidos && <p className="field__error">{errores.apellidos}</p>}
            </div>
          </div>

          <div className="field">
            <label htmlFor="dni">
              DNI * <span className="label-hint">· será su usuario</span>
            </label>
            <div className={`input${errores.dni ? ' has-error' : ''}`}>
              <Icon name="idCard" />
              <input
                id="dni"
                inputMode="numeric"
                maxLength={8}
                placeholder="Ingresa los 8 dígitos"
                value={dni}
                autoComplete="off"
                onChange={(e) => {
                  setDni(e.target.value.replace(/\D/g, '').slice(0, 8))
                  limpiarError('dni')
                }}
                aria-invalid={!!errores.dni}
              />
            </div>
            {errores.dni && <p className="field__error">{errores.dni}</p>}
          </div>

          <div className="field">
            <label htmlFor="rol">Rol *</label>
            <div className={`select select--field${errores.rol ? ' has-error' : ''}`}>
              <select
                id="rol"
                value={rol}
                disabled={esMiCuenta}
                onChange={(e) => {
                  setRol(e.target.value as Rol)
                  limpiarError('rol')
                  limpiarError('entidadAliadaId')
                }}
                aria-invalid={!!errores.rol}
              >
                <option value="" disabled>
                  Selecciona el rol
                </option>
                <option value="PARTICIPANTE">{NOMBRE_ROL.PARTICIPANTE} (app móvil)</option>
                <option value="INSTRUCTOR">
                  {NOMBRE_ROL.INSTRUCTOR} (representa a una entidad aliada)
                </option>
                <option value="COORDINADOR">{NOMBRE_ROL.COORDINADOR}</option>
              </select>
              <Icon name="chevronDown" size={16} />
            </div>
            {errores.rol && <p className="field__error">{errores.rol}</p>}
            {esMiCuenta && <p className="field__hint">No puedes cambiar tu propio rol.</p>}
          </div>

          {rol === 'INSTRUCTOR' && (
            <div className="field">
              <label htmlFor="entidad">Entidad aliada *</label>
              <div className={`select select--field${errores.entidadAliadaId ? ' has-error' : ''}`}>
                <select
                  id="entidad"
                  value={entidadId}
                  onChange={(e) => {
                    setEntidadId(e.target.value)
                    limpiarError('entidadAliadaId')
                  }}
                  aria-invalid={!!errores.entidadAliadaId}
                >
                  <option value="" disabled>
                    Selecciona la entidad que representa
                  </option>
                  {opcionesEntidad.map((ent) => (
                    <option key={ent.id} value={ent.id}>
                      {ent.nombre}
                      {!ent.activo ? ' (inactiva)' : ''}
                    </option>
                  ))}
                </select>
                <Icon name="chevronDown" size={16} />
              </div>
              {errores.entidadAliadaId && <p className="field__error">{errores.entidadAliadaId}</p>}
              <p className="field__hint">
                ¿No está en la lista? Regístrala en{' '}
                <Link to="/coordinador/entidades">Entidades aliadas</Link>.
              </p>
            </div>
          )}

          <div className="field">
            <label htmlFor="password">
              {editando ? 'Nueva contraseña' : 'Contraseña inicial *'}
              {editando && <span className="label-hint"> · déjala vacía para no cambiarla</span>}
            </label>
            <div className={`input${errores.password ? ' has-error' : ''}`}>
              <Icon name="lock" />
              <input
                id="password"
                type={verPassword ? 'text' : 'password'}
                placeholder="Mínimo 8 caracteres"
                value={password}
                autoComplete="new-password"
                onChange={(e) => {
                  setPassword(e.target.value)
                  limpiarError('password')
                }}
                aria-invalid={!!errores.password}
              />
              <button
                type="button"
                className="input__action"
                onClick={() => setVerPassword((v) => !v)}
                aria-label={verPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              >
                <Icon name={verPassword ? 'eyeOff' : 'eye'} size={18} />
              </button>
            </div>
            {errores.password && <p className="field__error">{errores.password}</p>}
          </div>

          {!editando && (
            <div className="field">
              <label htmlFor="estado">Estado inicial</label>
              <div className="select select--field">
                <select
                  id="estado"
                  value={activo ? 'true' : 'false'}
                  onChange={(e) => setActivo(e.target.value === 'true')}
                >
                  <option value="true">Activa</option>
                  <option value="false">Inactiva</option>
                </select>
                <Icon name="chevronDown" size={16} />
              </div>
            </div>
          )}

          <div className="note">
            <Icon name="lock" size={16} />
            <div>
              <strong>El DNI será el usuario de ingreso</strong>
              <span>La contraseña se guarda cifrada y no se vuelve a mostrar.</span>
            </div>
          </div>

          <div className="form-actions">
            <button type="button" className="btn btn--ghost" onClick={() => navigate(RUTA_LISTA)}>
              Cancelar
            </button>
            <button type="submit" className="btn btn--primary" disabled={guardando || cargando}>
              {guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Registrar usuario'}
            </button>
          </div>
        </form>

        <aside className="info-panel">
          <span className="info-panel__icon">
            <Icon name="shield" size={20} />
          </span>
          <p className="eyebrow eyebrow--lime">Acceso a la plataforma</p>
          <h2>Cómo se habilita el acceso</h2>
          <p>El DNI identifica al usuario. La contraseña inicial la define el coordinador.</p>
          <ol className="steps">
            <li>
              <span>01</span>
              <div>
                <strong>Registra la cuenta</strong>
                <small>Completa los datos y asigna el rol correcto.</small>
              </div>
            </li>
            <li>
              <span>02</span>
              <div>
                <strong>Define la contraseña inicial</strong>
                <small>Mínimo 8 caracteres. No se vuelve a mostrar.</small>
              </div>
            </li>
            <li>
              <span>03</span>
              <div>
                <strong>Entrega las credenciales</strong>
                <small>Comparte el DNI y la contraseña por un canal privado.</small>
              </div>
            </li>
          </ol>
          <div className="info-panel__roles">
            <p>
              <strong>Serenazgo:</strong> ingresa desde la app móvil.
            </p>
            <p>
              <strong>Instructor:</strong> ingresa desde la web y representa a su entidad aliada.
            </p>
            <p>
              <strong>Coordinador:</strong> administra la plataforma desde la web.
            </p>
          </div>
        </aside>
      </div>
    </>
  )
}
