import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { pronostico, type Pronostico } from './clima'
import { hoy, sumarDias } from './fechas'
import { claveOutfit, type Contexto } from './recomendar'
import type { Ciudad, Clima, Ocasion } from './tipos'
import type { Closet } from './useCloset'

export interface Entorno {
  closet: Closet
  tiempo: Map<string, Pronostico>
  avisar: (texto: string) => void
  /** Ejecuta un guardado y avisa si salió bien o mal. Devuelve si salió bien. */
  hacer: (tarea: () => Promise<unknown>, exito: string) => Promise<boolean>
}

export const EntornoCtx = createContext<Entorno | null>(null)
export const useEntorno = () => useContext(EntornoCtx)!

const SIN_TIEMPO = new Map<string, Pronostico>()

/** Si el clima falla la app sigue igual: solo deja de sugerir por temperatura. */
export function usePronostico(ciudad: Ciudad | null): Map<string, Pronostico> {
  const clave = ciudad ? `${ciudad.lat},${ciudad.lon}` : ''
  const [dato, setDato] = useState<{ clave: string; mapa: Map<string, Pronostico> }>()
  useEffect(() => {
    if (!clave) return
    let vivo = true
    const [lat, lon] = clave.split(',').map(Number)
    pronostico({ nombre: '', lat, lon }).then((mapa) => vivo && setDato({ clave, mapa }), () => {})
    return () => { vivo = false }
  }, [clave])
  return dato && dato.clave === clave ? dato.mapa : SIN_TIEMPO
}

/** Arma el contexto del recomendador para un día. */
export function useContexto(): (dia?: string, ocasion?: Ocasion, clima?: Clima) => Contexto {
  const { closet, tiempo } = useEntorno()
  return useMemo(() => (dia = hoy(), ocasion, clima) => {
    const cerca = closet.citas.filter((c) => !c.usado && c.fecha !== dia && c.fecha >= sumarDias(dia, -3) && c.fecha <= sumarDias(dia, 3))
    // En ocasiones especiales no se repite un outfit que ya fue a otra.
    const evitar = new Set(closet.citas.filter((c) => c.especial && c.fecha !== dia && c.prendaIds.length > 0).map((c) => claveOutfit(c.prendaIds)))
    return {
      hoy: dia, ocasion, clima: clima ?? tiempo.get(dia)?.clima, perfil: closet.perfil, usos: closet.usos,
      ocupadas: new Set(cerca.flatMap((c) => c.prendaIds)), evitar,
    }
  }, [closet, tiempo])
}
