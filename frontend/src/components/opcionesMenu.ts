import type { Rol } from '../auth/tipos'
import type { IconName } from './Icon'

export interface OpcionMenu {
  texto: string
  ruta: string
  icono: IconName
}

/** Opciones del menú por rol. Agregar aquí las pantallas de cada historia. */
export const MENU_POR_ROL: Record<Rol, OpcionMenu[]> = {
  COORDINADOR: [
    { texto: 'Usuarios', ruta: '/coordinador/usuarios', icono: 'users' },
    { texto: 'Entidades aliadas', ruta: '/coordinador/entidades', icono: 'building' },
    { texto: 'Capacitaciones', ruta: '/coordinador/capacitaciones', icono: 'calendar' },
    { texto: 'Reportes', ruta: '/coordinador/reportes', icono: 'chart' },
  ],
  INSTRUCTOR: [
    { texto: 'Inicio', ruta: '/instructor', icono: 'home' },
    { texto: 'Mis capacitaciones', ruta: '/instructor/capacitaciones', icono: 'calendar' },
    { texto: 'Asistencia', ruta: '/instructor/asistencia', icono: 'checkCircle' },
  ],
  PARTICIPANTE: [],
}
