/**
 * ST-1.4: Login web según el prototipo de Figma (ST-1.1).
 * - Valida el formulario (DNI de 8 dígitos, contraseña obligatoria).
 * - Llama a POST /auth/login y muestra los mensajes 401/403 de la API.
 * - "Recordarme": localStorage si está marcado; sessionStorage si no.
 * - Redirige al panel del rol (o a la página que se intentaba abrir).
 * - Los participantes (serenazgo) usan solo la app móvil.
 */
import { isAxiosError } from 'axios'
import { useState, type FormEvent } from 'react'
import { Navigate, useLocation } from 'react-router'
import { api } from '../api/cliente'
import { RUTA_INICIO, type RespuestaLogin, type Rol } from '../auth/tipos'
import { useSesion } from '../auth/useSesion'
import {
  IconoAlerta,
  IconoCandado,
  IconoCheck,
  IconoDni,
  IconoEscudo,
  IconoFlecha,
  IconoLibro,
  IconoOjo,
  IconoOjoTachado,
  IconoPersona,
  IconoPersonas,
} from '../components/iconos/Iconos'
import './LoginPage.css'

type PerfilWeb = Extract<Rol, 'INSTRUCTOR' | 'COORDINADOR'>

const PERFILES: {
  valor: PerfilWeb
  nombre: string
  detalle: string
  Icono: typeof IconoPersona
}[] = [
  {
    valor: 'INSTRUCTOR',
    nombre: 'Instructor',
    detalle: 'Personal operativo',
    Icono: IconoPersona,
  },
  {
    valor: 'COORDINADOR',
    nombre: 'Coordinador',
    detalle: 'Gestión y seguimiento',
    Icono: IconoPersonas,
  },
]

const PILARES = [
  'Seguridad ciudadana y prevención',
  'Protocolos de intervención',
  'Atención y servicio a la comunidad',
]

interface EstadoNavegacion {
  desde?: string
}

interface ErroresCampos {
  dni?: string
  password?: string
}

function validar(dni: string, password: string): ErroresCampos {
  const errores: ErroresCampos = {}
  if (!dni) errores.dni = 'Ingresa tu número de DNI'
  else if (!/^\d{8}$/.test(dni)) errores.dni = 'El DNI debe tener 8 dígitos'
  if (!password) errores.password = 'Ingresa tu contraseña'
  return errores
}

export default function LoginPage() {
  const { usuario, iniciarSesion, sesionExpirada } = useSesion()
  const estado = (useLocation().state ?? {}) as EstadoNavegacion

  const [perfil, setPerfil] = useState<PerfilWeb>('INSTRUCTOR')
  const [dni, setDni] = useState('')
  const [password, setPassword] = useState('')
  const [verPassword, setVerPassword] = useState(false)
  const [recordar, setRecordar] = useState(false)
  const [erroresCampos, setErroresCampos] = useState<ErroresCampos>({})
  const [error, setError] = useState<string | null>(null)
  const [ayuda, setAyuda] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  // Ya hay sesión (o se acaba de iniciar): ir a la ruta pedida o al panel del rol
  const inicioUsuario = usuario && RUTA_INICIO[usuario.rol]
  if (inicioUsuario) {
    const destino = estado.desde?.startsWith(inicioUsuario)
      ? estado.desde
      : inicioUsuario
    return <Navigate to={destino} replace />
  }

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setAyuda(null)

    const errores = validar(dni, password)
    setErroresCampos(errores)
    if (errores.dni || errores.password) return

    setEnviando(true)
    try {
      const { data } = await api.post<RespuestaLogin>('/auth/login', {
        dni,
        password,
      })
      const rol = data.usuario.rol

      if (!RUTA_INICIO[rol]) {
        setError(
          'La plataforma web es solo para coordinadores e instructores. Ingresa desde la app móvil SISCAP.',
        )
        return
      }
      if (rol !== perfil) {
        const nombre = PERFILES.find((p) => p.valor === rol)?.nombre ?? rol
        setError(
          `Tu cuenta tiene el perfil ${nombre}. Selecciónalo e inicia sesión de nuevo.`,
        )
        return
      }
      // Al guardar la sesión, este componente redirige (ver arriba)
      iniciarSesion(data, recordar)
    } catch (err) {
      if (isAxiosError<{ message?: string | string[] }>(err) && err.response) {
        const mensaje = err.response.data?.message
        setError(
          Array.isArray(mensaje)
            ? mensaje.join('. ')
            : (mensaje ?? 'No se pudo iniciar sesión'),
        )
      } else {
        setError(
          'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.',
        )
      }
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="login-pagina">
      <aside className="login-marca">
        <div className="login-logo">
          <span className="login-logo-icono">
            <IconoEscudo width={28} height={28} strokeWidth={2} />
          </span>
          <div>
            <div className="login-logo-nombre">SISCAP</div>
            <div className="login-logo-sub">PLATAFORMA DE CAPACITACIÓN</div>
          </div>
        </div>

        <div className="login-marca-contenido">
          <p className="login-lugar">
            SEGURIDAD CIUDADANA - DISTRITO DE OROPESA, QUISPICANCHIS
          </p>
          <h2 className="login-titulo">
            <span>Más preparación.</span>
            <span>Más seguridad.</span>
            <span className="resaltado">Mejor ciudad.</span>
          </h2>
          <section
            className="login-pilares"
            aria-label="Ejes de la capacitación"
          >
            <h3 className="login-pilares-titulo">
              <IconoLibro /> APRENDE. APLICA. PROTEGE.
            </h3>
            <ul>
              {PILARES.map((pilar) => (
                <li key={pilar}>
                  <IconoCheck width={16} height={16} strokeWidth={2.2} />
                  {pilar}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </aside>

      <main className="login-panel">
        <form className="login-formulario" onSubmit={enviar} noValidate>
          <h1>Bienvenido de nuevo</h1>
          <p className="login-bajada">
            Ingresa tus datos y continúa tu capacitación.
          </p>

          {sesionExpirada && !error && (
            <p className="login-alerta aviso" role="status">
              <IconoAlerta /> Tu sesión expiró. Vuelve a iniciar sesión.
            </p>
          )}

          <fieldset className="campo">
            <legend className="campo-etiqueta">Selecciona tu perfil</legend>
            <div className="perfiles" role="radiogroup">
              {PERFILES.map(({ valor, nombre, detalle, Icono }) => (
                <label
                  key={valor}
                  className={`perfil${perfil === valor ? ' seleccionado' : ''}`}
                >
                  <input
                    type="radio"
                    name="perfil"
                    value={valor}
                    checked={perfil === valor}
                    onChange={() => setPerfil(valor)}
                  />
                  <Icono className="perfil-icono" />
                  <span className="perfil-texto">
                    <span className="perfil-nombre">{nombre}</span>
                    <span className="perfil-detalle">{detalle}</span>
                  </span>
                  <span className="perfil-radio" aria-hidden />
                </label>
              ))}
            </div>
          </fieldset>

          <div className="campo">
            <label className="campo-etiqueta" htmlFor="dni">
              Número de DNI
            </label>
            <div className={`entrada${erroresCampos.dni ? ' invalida' : ''}`}>
              <IconoDni />
              <input
                id="dni"
                name="dni"
                value={dni}
                onChange={(e) =>
                  setDni(e.target.value.replace(/\D/g, '').slice(0, 8))
                }
                placeholder="Ingresa tus 8 dígitos"
                inputMode="numeric"
                autoComplete="username"
                maxLength={8}
                aria-invalid={!!erroresCampos.dni}
                aria-describedby={erroresCampos.dni ? 'dni-error' : undefined}
              />
            </div>
            {erroresCampos.dni && (
              <p id="dni-error" className="campo-error">
                {erroresCampos.dni}
              </p>
            )}
          </div>

          <div className="campo">
            <label className="campo-etiqueta" htmlFor="password">
              Contraseña
            </label>
            <div
              className={`entrada${erroresCampos.password ? ' invalida' : ''}`}
            >
              <IconoCandado />
              <input
                id="password"
                name="password"
                type={verPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Ingresa tu contraseña"
                autoComplete="current-password"
                aria-invalid={!!erroresCampos.password}
                aria-describedby={
                  erroresCampos.password ? 'password-error' : undefined
                }
              />
              <button
                type="button"
                className="boton-ojo"
                onClick={() => setVerPassword((v) => !v)}
                aria-label={
                  verPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
                }
              >
                {verPassword ? <IconoOjoTachado /> : <IconoOjo />}
              </button>
            </div>
            {erroresCampos.password && (
              <p id="password-error" className="campo-error">
                {erroresCampos.password}
              </p>
            )}
          </div>

          <div className="login-opciones">
            <label className="recordarme">
              <input
                type="checkbox"
                checked={recordar}
                onChange={(e) => setRecordar(e.target.checked)}
              />
              Recordarme
            </label>
            <button
              type="button"
              className="enlace"
              onClick={() =>
                setAyuda(
                  'Para restablecer tu contraseña, comunícate con el coordinador de capacitaciones.',
                )
              }
            >
              ¿Olvidaste tu contraseña?
            </button>
          </div>

          {error && (
            <p className="login-alerta error" role="alert">
              <IconoAlerta /> {error}
            </p>
          )}
          {ayuda && (
            <p className="login-alerta info" role="status">
              <IconoAlerta /> {ayuda}
            </p>
          )}

          <button type="submit" className="boton-ingresar" disabled={enviando}>
            {enviando ? 'Ingresando…' : 'Iniciar sesión'}
            {!enviando && <IconoFlecha />}
          </button>

          <p className="login-primer-ingreso">
            ¿Es tu primer ingreso?{' '}
            <button
              type="button"
              className="enlace"
              onClick={() =>
                setAyuda(
                  'Tu cuenta la crea el coordinador de capacitaciones. Solicítale tu usuario y contraseña.',
                )
              }
            >
              Contacta a tu coordinador
            </button>
          </p>
        </form>

        <footer className="login-pie">
          <p>
            <IconoCandado width={13} height={13} /> Acceso exclusivo para
            personal autorizado
          </p>
          <nav aria-label="Información legal">
            <span>Política de privacidad</span>
            <span>Términos de uso</span>
          </nav>
        </footer>
      </main>
    </div>
  )
}
