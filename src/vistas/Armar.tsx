import { useState, type FormEvent } from 'react'
import { Dialogo } from '../partes/Dialogo'
import { Filtro, type Eleccion } from '../partes/Filtro'
import { Foto } from '../partes/Foto'
import { Icono } from '../partes/Icono'
import { Tablero } from '../partes/Tablero'
import { recomendar } from '../recomendar'
import type { Prenda } from '../tipos'
import type { Closet } from '../useCloset'

export interface Borrador {
  id?: string
  nombre: string
  prendaIds: string[]
}

export const BORRADOR_VACIO: Borrador = { nombre: '', prendaIds: [] }

/** Pone o quita una prenda. Un vestido reemplaza lo de arriba y abajo, y al revés. */
export function alternar(ids: string[], prenda: Prenda, closet: Prenda[]): string[] {
  if (ids.includes(prenda.id)) return ids.filter((id) => id !== prenda.id)
  const c = prenda.categoria
  const choca = (otra: Prenda) =>
    (c !== 'accesorio' && c !== 'otro' && otra.categoria === c) ||
    (c === 'vestido' && (otra.categoria === 'arriba' || otra.categoria === 'abajo')) ||
    ((c === 'arriba' || c === 'abajo') && otra.categoria === 'vestido')
  return [...ids.filter((id) => { const otra = closet.find((p) => p.id === id); return otra && !choca(otra) }), prenda.id]
}

interface Props {
  closet: Closet
  borrador: Borrador
  setBorrador: (b: Borrador) => void
  avisar: (texto: string) => void
  alGuardar: () => void
}

export function Armar({ closet, borrador, setBorrador, avisar, alGuardar }: Props) {
  const [filtro, setFiltro] = useState<Eleccion>('todas')
  const [nombrando, setNombrando] = useState(false)
  const { prendas } = closet
  const puestas = borrador.prendaIds.flatMap((id) => prendas.find((p) => p.id === id) ?? [])
  const existe = filtro === 'todas' || prendas.some((p) => p.categoria === filtro)
  const visibles = filtro === 'todas' || !existe ? prendas : prendas.filter((p) => p.categoria === filtro)
  const poner = (p: Prenda) => setBorrador({ ...borrador, prendaIds: alternar(borrador.prendaIds, p, prendas) })

  function sugerir() {
    const propuesta = recomendar(prendas, borrador.prendaIds)
    if (propuesta) setBorrador({ ...borrador, prendaIds: propuesta.map((p) => p.id) })
    else avisar('Para sugerir hace falta un vestido, o una prenda de arriba y una de abajo.')
  }

  return (
    <section className="armar">
      <div className="armar-tablero">
        <header className="encabezado">
          <h1>{borrador.id ? borrador.nombre : 'Armar outfit'}</h1>
          {puestas.length > 0 && <button type="button" className="enlace" onClick={() => setBorrador(BORRADOR_VACIO)}>Vaciar</button>}
        </header>
        <div className="lienzo">
          {puestas.length > 0
            ? <Tablero prendas={puestas} alQuitar={poner} />
            : <p className="lienzo-vacio">Toca una prenda para ponerla aquí, o pide una sugerencia.</p>}
        </div>
        <div className="acciones">
          <button type="button" className="boton" onClick={sugerir}><Icono nombre="sugerir" />Sugerir</button>
          <button type="button" className="boton principal" disabled={puestas.length === 0} onClick={() => setNombrando(true)}>Guardar outfit</button>
        </div>
      </div>
      <div className="armar-prendas">
        <Filtro prendas={prendas} valor={existe ? filtro : 'todas'} alCambiar={setFiltro} />
        {prendas.length === 0 && <p className="nota">Todavía no hay prendas en el clóset.</p>}
        <ul className="rejilla compacta">
          {visibles.map((p) => (
            <li key={p.id}>
              <button type="button" className="prenda" aria-pressed={borrador.prendaIds.includes(p.id)} onClick={() => poner(p)}>
                <span className="prenda-marco"><Foto prenda={p} /></span>
                <span className="prenda-nombre">{p.nombre}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {nombrando && (
        <Nombrar
          inicial={borrador.nombre}
          alCerrar={() => setNombrando(false)}
          alGuardar={async (nombre) => {
            try {
              await closet.guardarOutfit({ nombre, prendaIds: puestas.map((p) => p.id) }, borrador.id)
              setBorrador(BORRADOR_VACIO)
              avisar('Outfit guardado')
              alGuardar()
            } catch {
              avisar('No se pudo guardar el outfit. Inténtalo de nuevo.')
            }
          }}
        />
      )}
    </section>
  )
}

function Nombrar({ inicial, alCerrar, alGuardar }: { inicial: string; alCerrar: () => void; alGuardar: (n: string) => Promise<void> }) {
  const [nombre, setNombre] = useState(inicial)
  const [guardando, setGuardando] = useState(false)
  async function enviar(e: FormEvent) {
    e.preventDefault()
    setGuardando(true)
    await alGuardar(nombre.trim())
    setGuardando(false)
  }
  return (
    <Dialogo titulo="Guardar outfit" alCerrar={alCerrar}>
      <form className="formulario" onSubmit={enviar}>
        <label className="campo">Nombre
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={60} placeholder="Domingo de café" required autoFocus />
        </label>
        <div className="acciones">
          <button type="submit" className="boton principal" disabled={guardando || !nombre.trim()}>{guardando ? 'Guardando…' : 'Guardar'}</button>
        </div>
      </form>
    </Dialogo>
  )
}
