import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import InterceptorErrores from './api/InterceptorErrores'
import RutaProtegida from './auth/RutaProtegida'
import { SesionProvider } from './auth/SesionProvider'
import { RUTA_INICIO } from './auth/tipos'
import { useSesion } from './auth/useSesion'
import PanelLayout from './layouts/PanelLayout'
import EntidadesPage from './pages/coordinador/EntidadesPage'
import UsuarioFormPage from './pages/coordinador/UsuarioFormPage'
import UsuariosPage from './pages/coordinador/UsuariosPage'
import EnConstruccion from './pages/EnConstruccion'
import InicioInstructor from './pages/instructor/InicioInstructor'
import LoginPage from './pages/LoginPage'
import NoEncontradaPage from './pages/NoEncontradaPage'
import SinPermisoPage from './pages/SinPermisoPage'

/** "/" lleva al panel del rol o al login. */
function RedireccionInicial() {
  const { usuario } = useSesion()
  return <Navigate to={(usuario && RUTA_INICIO[usuario.rol]) ?? '/login'} replace />
}

export default function App() {
  return (
    <SesionProvider>
      <BrowserRouter>
        <InterceptorErrores />
        <Routes>
          <Route path="/" element={<RedireccionInicial />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/sin-permiso" element={<SinPermisoPage />} />

          <Route
            path="/coordinador"
            element={
              <RutaProtegida roles={['COORDINADOR']}>
                <PanelLayout />
              </RutaProtegida>
            }
          >
            <Route index element={<Navigate to="usuarios" replace />} />
            {/* HU-02: usuarios y entidades aliadas */}
            <Route path="usuarios" element={<UsuariosPage />} />
            <Route path="usuarios/nuevo" element={<UsuarioFormPage key="nuevo" />} />
            <Route path="usuarios/:id/editar" element={<UsuarioFormPage key="editar" />} />
            <Route path="entidades" element={<EntidadesPage />} />
            <Route path="capacitaciones" element={<EnConstruccion titulo="Capacitaciones" />} />
            <Route path="reportes" element={<EnConstruccion titulo="Reportes" />} />
            <Route path="*" element={<NoEncontradaPage />} />
          </Route>

          <Route
            path="/instructor"
            element={
              <RutaProtegida roles={['INSTRUCTOR']}>
                <PanelLayout />
              </RutaProtegida>
            }
          >
            <Route index element={<InicioInstructor />} />
            <Route path="capacitaciones" element={<EnConstruccion titulo="Mis capacitaciones" />} />
            <Route path="asistencia" element={<EnConstruccion titulo="Asistencia" />} />
            <Route path="*" element={<NoEncontradaPage />} />
          </Route>

          <Route path="*" element={<NoEncontradaPage />} />
        </Routes>
      </BrowserRouter>
    </SesionProvider>
  )
}
