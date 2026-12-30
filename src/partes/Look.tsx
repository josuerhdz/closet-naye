import { useState } from 'react'
import { useEntorno } from '../entorno'
import { escena } from '../escena'
import { hoy } from '../fechas'
import { claveOutfit, type Sugerencia } from '../recomendar'
import { OCASIONES, type Ocasion } from '../tipos'
import { citaNueva, EditorCita } from './EditorCita'
import { Icono } from './Icono'
import { Tablero } from './Tablero'

const LISTA = new Intl.ListFormat('es', { type: 'conjunction' })

/** Botones de un outfit sugerido: usarlo hoy, o programarlo si hoy ya tiene uno, y guardarlo. */
export function AccionesLook({ look, ocasion }: { look: Sugerencia; ocasion: Ocasion }) {
  const { closet, hacer } = useEntorno()
  const [programando, setProgramando] = useState(false)
  const prendaIds = look.prendas.map((p) => p.id)
  const clave = claveOutfit(prendaIds)
  const guardado = closet.outfits.some((o) => claveOutfit(o.prendaIds) === clave)
  const hoyListo = closet.citas.some((c) => c.fecha === hoy() && c.prendaIds.length > 0)
  const principal = look.prendas.find((p) => p.categoria === 'vestido') ?? look.prendas[0]
  const nombre = `${OCASIONES[ocasion]} con ${principal.nombre.toLowerCase()}`.slice(0, 60)

  return (
    <>
      {hoyListo
        ? <button type="button" className="boton principal" onClick={() => setProgramando(true)}>Programar</button>
        : <button type="button" className="boton principal" onClick={() => hacer(() => closet.guardarCitas([citaNueva(hoy(), { ocasion, prendaIds })]), 'Listo, es tu outfit de hoy')}>Usar hoy</button>}
      <button
        type="button"
        className="boton-icono corazon"
        aria-pressed={guardado}
        aria-label={guardado ? 'Guardado en Outfits' : 'Guardar en Outfits'}
        disabled={guardado}
        onClick={() => hacer(() => closet.guardarOutfit({ nombre, prendaIds }), 'Guardado en Outfits')}
      >
        <Icono nombre="corazon" />
      </button>
      {programando && <EditorCita cita={citaNueva(hoy(), { ocasion, prendaIds })} titulo="Programar outfit" alCerrar={() => setProgramando(false)} />}
    </>
  )
}

export function Look({ look, ocasion, alAbrir }: { look: Sugerencia; ocasion: Ocasion; alAbrir: () => void }) {
  return (
    <article className="look">
      <button type="button" className="vitrina escena" style={escena(look.prendas)} onClick={alAbrir} aria-label={`Cambiar prendas: ${look.prendas.map((p) => p.nombre).join(', ')}`}>
        <Tablero prendas={look.prendas} />
      </button>
      <p>{LISTA.format(look.prendas.map((p, i) => (i ? p.nombre.toLowerCase() : p.nombre)))}</p>
      <div className="acciones"><AccionesLook look={look} ocasion={ocasion} /></div>
    </article>
  )
}
