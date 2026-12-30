import { useRef } from 'react'
import { useContexto, useEntorno } from '../entorno'
import { cambiarPrenda, razonesDe, type Sugerencia } from '../recomendar'
import type { Clima, Ocasion, Prenda } from '../tipos'

/** Al tocar una prenda se cambia por la siguiente que mejor combine con el resto. */
export function useCambio(look: Sugerencia, alCambiar: (l: Sugerencia) => void, plan: { dia?: string; ocasion?: Ocasion; clima?: Clima }, prendas?: Prenda[]) {
  const { closet, avisar } = useEntorno()
  const contexto = useContexto()
  const opciones = prendas ?? closet.prendas
  const vistas = useRef(new Set<string>())
  return (p: Prenda) => {
    const c = contexto(plan.dia, plan.ocasion, plan.clima)
    vistas.current.add(p.id)
    let nuevas = cambiarPrenda(opciones, look.prendas, p, c, vistas.current)
    if (!nuevas) {
      // Ya se vieron todas: se empieza otra ronda.
      vistas.current = new Set([p.id])
      nuevas = cambiarPrenda(opciones, look.prendas, p, c, vistas.current)
    }
    if (nuevas) alCambiar({ prendas: nuevas, razones: razonesDe(nuevas, c) })
    else avisar(`No tienes otra prenda limpia para cambiar: ${p.nombre}.`)
  }
}
