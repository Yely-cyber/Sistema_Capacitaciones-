import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { NOMBRE_ROL } from '../api/usuarios'
import { useSesion } from '../auth/useSesion'
import { Icon, Logo } from '../components/Icon'
import { MENU_POR_ROL } from '../components/opcionesMenu'
import '../estilos/panel.css'

/** Subpáginas que aparecen en la ruta de navegación (breadcrumbs). */
const SUBPAGINAS: [RegExp, string][] = [
  [/\/usuarios\/nuevo$/, 'Registrar usuario'],
  [/\/usuarios\/\d+\/editar$/, 'Editar usuario'],
]

/** Panel web con menú lateral para el coordinador y el instructor. */
export default function PanelLayout() {
  const { usuario, cerrarSesion } = useSesion()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [menuAbierto, setMenuAbierto] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menuAbierto) return
    const cerrar = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuAbierto(false)
    }
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setMenuAbierto(false)
    document.addEventListener('mousedown', cerrar)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', cerrar)
      document.removeEventListener('keydown', esc)
    }
  }, [menuAbierto])

  if (!usuario) return null

  const opciones = MENU_POR_ROL[usuario.rol]
  const esCoordinador = usuario.rol === 'COORDINADOR'
  const seccion = opciones
    .filter((o) => pathname === o.ruta || pathname.startsWith(`${o.ruta}/`))
    .sort((a, b) => b.ruta.length - a.ruta.length)[0]
  const subpagina = SUBPAGINAS.find(([patron]) => patron.test(pathname))?.[1]

  const salir = () => {
    cerrarSesion()
    navigate('/login', { replace: true })
  }

  return (
    <div className="admin">
      <aside className="sidebar">
        <Logo subtitle={esCoordinador ? 'Panel del coordinador' : 'Panel del instructor'} />
        <nav className="sidebar__nav" aria-label="Menú principal">
          <p className="sidebar__label">{esCoordinador ? 'Administración' : 'Capacitación'}</p>
          {opciones.map((opcion) => (
            <NavLink
              key={opcion.ruta}
              to={opcion.ruta}
              end={opcion.ruta === '/instructor'}
              className={({ isActive }) => `sidebar__link${isActive ? ' is-active' : ''}`}
            >
              {({ isActive }) => (
                <>
                  <Icon name={opcion.icono} />
                  <span>{opcion.texto}</span>
                  {isActive && <span className="sidebar__dot" />}
                </>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar__footer">
          <strong>Municipalidad de Oropesa</strong>
          <span>Seguridad ciudadana</span>
        </div>
      </aside>

      <div className="admin__main">
        <header className="topbar">
          <nav className="breadcrumbs" aria-label="Ruta">
            <span className="breadcrumbs__item">
              <span>{esCoordinador ? 'Administración' : 'Capacitación'}</span>
              {seccion && <Icon name="chevronRight" size={14} />}
            </span>
            {seccion && (
              <span className="breadcrumbs__item">
                {subpagina ? (
                  <Link to={seccion.ruta}>{seccion.texto}</Link>
                ) : (
                  <span className="is-current">{seccion.texto}</span>
                )}
                {subpagina && <Icon name="chevronRight" size={14} />}
              </span>
            )}
            {subpagina && (
              <span className="breadcrumbs__item">
                <span className="is-current">{subpagina}</span>
              </span>
            )}
          </nav>

          <div className="user-menu" ref={menuRef}>
            <button
              type="button"
              className="user-menu__trigger"
              aria-haspopup="menu"
              aria-expanded={menuAbierto}
              onClick={() => setMenuAbierto((v) => !v)}
            >
              <span className="user-menu__avatar">
                <Icon name="user" size={16} />
              </span>
              <span className="user-menu__text">
                <strong>{NOMBRE_ROL[usuario.rol]}</strong>
                <small>Personal autorizado</small>
              </span>
            </button>
            {menuAbierto && (
              <div className="user-menu__panel" role="menu">
                <div className="user-menu__info">
                  <strong>{usuario.nombres}</strong>
                  <small>{NOMBRE_ROL[usuario.rol]}</small>
                </div>
                <button type="button" role="menuitem" onClick={salir}>
                  <Icon name="logout" size={16} /> Cerrar sesión
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="admin__content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
