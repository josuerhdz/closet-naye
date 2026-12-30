import type { CSSProperties } from 'react'
import type { Color, Prenda } from './tipos'

/** Cada color fuerte se pone sobre un fondo que lo hace resaltar. */
const FONDOS: Partial<Record<Color, string>> = {
  rojo: '#bcdcf5', rosa: '#d5e69c', azul: '#ffdf7d', verde: '#fbc7d8', amarillo: '#d3c7f7', morado: '#dbe98d', naranja: '#b9e3e4',
}
const NEUTROS = ['#fbc7d8', '#c9dcf8', '#dfe8b4', '#ffdf8f', '#dccff7']
const PESO = ['vestido', 'arriba', 'abajo', 'abrigo', 'accesorio', 'calzado', 'otro']

export const huella = (texto: string) => {
  let h = 2166136261
  for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 16777619)
  return h >>> 0
}

/** El fondo sale de la ropa: el mismo outfit siempre tiene el mismo color. */
export function escena(prendas: Prenda[]): CSSProperties {
  const orden = [...prendas].sort((a, b) => PESO.indexOf(a.categoria) - PESO.indexOf(b.categoria))
  const fuerte = orden.flatMap((p) => p.colores).find((c) => FONDOS[c])
  const color = fuerte ? FONDOS[fuerte]! : NEUTROS[huella(orden.map((p) => p.id).join()) % NEUTROS.length]
  return { '--escena': color } as CSSProperties
}

/** Azar repetible: las sugerencias no cambian solas mientras se usa la página. */
export function azarDe(semilla: string): () => number {
  let a = huella(semilla)
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
