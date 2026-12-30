import { use } from 'react'
import { SesionContext } from './SesionContext'

export function useSesion() {
  const contexto = use(SesionContext)
  if (!contexto) {
    throw new Error('useSesion debe usarse dentro de <SesionProvider>')
  }
  return contexto
}
