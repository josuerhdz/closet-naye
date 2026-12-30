import { useState } from 'react'
import { useEntorno } from '../entorno'
import { escena } from '../escena'
import { hoy } from '../fechas'
import { claveOutfit, type Sugerencia } from '../recomendar'
import { OCASIONES, type Ocasion } from '../tipos'
import { citaNueva, EditorCita } from './EditorCita'
import { Icono } from './Icono'
import { Tablero } from './Tablero'
import { useCambio } from './usoCambio'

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

export function Look({ look: inicial, ocasion, alArmar }: { look: Sugerencia; ocasion: Ocasion; alArmar: (ids: string[]) => void }) {
  const [look, setLook] = useState(inicial)
  const cambiar = useCambio(look, setLook, { ocasion })
  return (
    <article className="look">
      <div className="vitrina escena viva" style={escena(look.prendas)}><Tablero prendas={look.prendas} alQuitar={cambiar} accion="Cambiar" /></div>
      <p>{LISTA.format(look.prendas.map((p, i) => (i ? p.nombre.toLowerCase() : p.nombre)))}</p>
      <div className="acciones">
        <AccionesLook look={look} ocasion={ocasion} />
        <button type="button" className="enlace" onClick={() => alArmar(look.prendas.map((p) => p.id))}>Editar</button>
      </div>
    </article>
  )
}
