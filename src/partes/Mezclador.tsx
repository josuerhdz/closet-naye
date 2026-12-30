import { useEffect, useRef, useState } from 'react'
import { useContexto, useEntorno } from '../entorno'
import { escena } from '../escena'
import { claveOutfit, razonesDe, recomendar } from '../recomendar'
import type { Categoria, Prenda } from '../tipos'
import { Foto } from './Foto'
import { Icono } from './Icono'

const FILAS = [['arriba', 'Arriba'], ['abajo', 'Abajo'], ['calzado', 'Zapatos']] as const
type Zona = (typeof FILAS)[number][0]

/** Tres filas que giran por separado, como las páginas de un libro cortado. */
export function Mezclador({ alArmar }: { alArmar: (ids: string[]) => void }) {
  const { closet, avisar } = useEntorno()
  const contexto = useContexto()
  const filas = useRef<Partial<Record<Zona, HTMLUListElement | null>>>({})
  const [elegidas, setElegidas] = useState<Partial<Record<Zona, string>>>({})
  const limpias = closet.prendas.filter((p) => !p.porLavar)
  const de = (z: Categoria) => limpias.filter((p) => p.categoria === z)
  const puestas = FILAS.flatMap(([z]) => de(z).find((p) => p.id === elegidas[z]) ?? de(z).slice(0, 1))
  const [razon] = razonesDe(puestas, contexto()).slice(-1)

  // Empieza con una combinación que funciona, no con la primera de cada fila.
  const alEntrar = useRef(sorprender)
  useEffect(() => alEntrar.current(true), [])

  function sorprender(callado = false) {
    const ids = puestas.map((p) => p.id)
    const [s] = recomendar(limpias.filter((p) => FILAS.some(([z]) => z === p.categoria)), { ...contexto(), evitar: new Set([claveOutfit(ids)]) })
    if (!s) {
      if (!callado) avisar('Agrega más prendas para tener otra combinación.')
      return
    }
    for (const p of s.prendas) {
      const fila = filas.current[p.categoria as Zona]
      const item = fila?.querySelector<HTMLElement>(`[data-id="${CSS.escape(p.id)}"]`)
      if (fila && item) fila.scrollTo({ left: item.offsetLeft - (fila.clientWidth - item.clientWidth) / 2 })
    }
  }

  if (FILAS.some(([z]) => de(z).length === 0)) return null

  return (
    <section className="mezclador escena" style={escena(puestas)} aria-labelledby="t-mezcla">
      <div className="mezclador-texto">
        <h2 id="t-mezcla" className="gigante">Mezcla y combina</h2>
        <p>Desliza cada fila hasta que te guste el conjunto.</p>
        <p className="mezclador-razon" role="status">{razon ?? puestas.map((p) => p.nombre).join(', ')}</p>
        <div className="acciones">
          <button type="button" className="boton principal" onClick={() => alArmar(puestas.map((p) => p.id))}>Armar con esto</button>
          <button type="button" className="boton" onClick={() => sorprender()}><Icono nombre="sugerir" />Sorpréndeme</button>
        </div>
      </div>
      <div className="mezclador-filas">
        {FILAS.map(([z, nombre]) => (
          <Fila key={z} zona={z} nombre={nombre} prendas={de(z)} refFila={(el) => { filas.current[z] = el }} alElegir={(id) => setElegidas((e) => (e[z] === id ? e : { ...e, [z]: id }))} />
        ))}
      </div>
    </section>
  )
}

function Fila({ zona, nombre, prendas, refFila, alElegir }: {
  zona: Zona
  nombre: string
  prendas: Prenda[]
  refFila: (el: HTMLUListElement | null) => void
  alElegir: (id: string) => void
}) {
  const fila = useRef<HTMLUListElement>(null)
  const [actual, setActual] = useState(0)
  const avisarEleccion = useRef(alElegir)
  useEffect(() => { avisarEleccion.current = alElegir })
  const ids = prendas.map((p) => p.id).join()

  useEffect(() => {
    const raiz = fila.current!
    const items = [...raiz.children] as HTMLElement[]
    // Una franja angosta al centro: la prenda que la toca es la elegida.
    const observador = new IntersectionObserver((entradas) => {
      const e = entradas.find((x) => x.isIntersecting)
      if (!e) return
      setActual(items.indexOf(e.target as HTMLElement))
      avisarEleccion.current((e.target as HTMLElement).dataset.id!)
    }, { root: raiz, rootMargin: '0px -49.5% 0px -49.5%' })
    items.forEach((i) => observador.observe(i))
    return () => observador.disconnect()
  }, [ids])

  const mover = (n: number) => {
    const raiz = fila.current!
    const item = raiz.children[actual + n] as HTMLElement | undefined
    if (item) raiz.scrollTo({ left: item.offsetLeft - (raiz.clientWidth - item.clientWidth) / 2 })
  }

  return (
    <div className="fila" data-zona={zona} role="group" aria-label={`${nombre}: ${prendas[actual]?.nombre ?? ''}`}>
      <button type="button" className="boton-icono" disabled={actual === 0} onClick={() => mover(-1)} aria-label={`${nombre}, anterior`}><Icono nombre="antes" /></button>
      <ul ref={(el) => { fila.current = el; refFila(el) }} tabIndex={0} aria-label={nombre}>
        {prendas.map((p, i) => <li key={p.id} data-id={p.id} data-actual={i === actual || undefined}><Foto prenda={p} /></li>)}
      </ul>
      <button type="button" className="boton-icono" disabled={actual >= prendas.length - 1} onClick={() => mover(1)} aria-label={`${nombre}, siguiente`}><Icono nombre="despues" /></button>
    </div>
  )
}
