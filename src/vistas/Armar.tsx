import { useState, type FormEvent } from 'react'
import { Dialogo } from '../partes/Dialogo'
import { Filtro, type Eleccion } from '../partes/Filtro'
import { Foto } from '../partes/Foto'
import { Icono } from '../partes/Icono'
import { BotonProbar } from '../partes/Probador'
import { Tablero } from '../partes/Tablero'
import { useContexto, useEntorno } from '../entorno'
import { escena } from '../escena'
import { hoy } from '../fechas'
import { citaNueva } from '../partes/EditorCita'
import { claveOutfit, razonesDe, recomendar } from '../recomendar'
import { claves, CLIMAS, OCASIONES, type Clima, type Ocasion, type Prenda } from '../tipos'

export interface Borrador {
  id?: string
  nombre: string
  prendaIds: string[]
  /** Las que eligió la persona: "Sugerir" las conserva y cambia el resto. */
  fijas: string[]
}

export const BORRADOR_VACIO: Borrador = { nombre: '', prendaIds: [], fijas: [] }

export function ponerPrenda(b: Borrador, p: Prenda, closet: Prenda[]): Borrador {
  const prendaIds = alternar(b.prendaIds, p, closet)
  return { ...b, prendaIds, fijas: [...b.fijas, p.id].filter((id, i, l) => prendaIds.includes(id) && l.indexOf(id) === i) }
}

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

export function Armar({ borrador, setBorrador, alGuardar }: { borrador: Borrador; setBorrador: (b: Borrador) => void; alGuardar: () => void }) {
  const { closet, tiempo, avisar, hacer } = useEntorno()
  const contexto = useContexto()
  const [filtro, setFiltro] = useState<Eleccion>('todas')
  const [nombrando, setNombrando] = useState(false)
  const [ocasion, setOcasion] = useState<Ocasion | ''>('')
  const [clima, setClima] = useState<Clima | ''>(tiempo.get(hoy())?.clima ?? '')
  const { prendas } = closet
  const puestas = borrador.prendaIds.flatMap((id) => prendas.find((p) => p.id === id) ?? [])
  const existe = filtro === 'todas' || prendas.some((p) => p.categoria === filtro)
  const visibles = filtro === 'todas' || !existe ? prendas : prendas.filter((p) => p.categoria === filtro)
  const poner = (p: Prenda) => setBorrador(ponerPrenda(borrador, p, prendas))
  const base = contexto(hoy(), ocasion || undefined, clima || undefined)
  const razones = puestas.length > 1 ? razonesDe(puestas, base) : []

  function sugerir() {
    const fijas = borrador.fijas.filter((id) => borrador.prendaIds.includes(id))
    const [s] = recomendar(prendas, { ...base, fijas, evitar: new Set([claveOutfit(borrador.prendaIds)]) })
    if (s) setBorrador({ ...borrador, prendaIds: s.prendas.map((p) => p.id), fijas })
    else if (fijas.length) avisar('No encontré otra combinación con las prendas que elegiste.')
    else avisar('Hace falta un vestido limpio, o una prenda de arriba y una de abajo.')
  }

  return (
    <section className="armar">
      <div className="armar-tablero">
        <header className="encabezado">
          <h1>{borrador.id ? borrador.nombre : 'Armar outfit'}</h1>
          {puestas.length > 0 && <button type="button" className="enlace" onClick={() => setBorrador(BORRADOR_VACIO)}>Vaciar</button>}
        </header>
        <div className="lienzo escena" style={escena(puestas)}>
          {puestas.length > 0
            ? <Tablero prendas={puestas} alQuitar={poner} />
            : <p className="lienzo-vacio">Toca una prenda para empezar, o pide una sugerencia completa.</p>}
        </div>
        {razones.length > 0 && <ul className="razones">{razones.map((r) => <li key={r}>{r}</li>)}</ul>}
        <div className="par">
          <select className="suelto" aria-label="Ocasión" value={ocasion} onChange={(e) => setOcasion(e.target.value as Ocasion | '')}>
            <option value="">Cualquier ocasión</option>
            {claves(OCASIONES).map((o) => <option key={o} value={o}>{OCASIONES[o]}</option>)}
          </select>
          <select className="suelto" aria-label="Clima" value={clima} onChange={(e) => setClima(e.target.value as Clima | '')}>
            <option value="">Cualquier clima</option>
            {claves(CLIMAS).map((o) => <option key={o} value={o}>{CLIMAS[o]}</option>)}
          </select>
        </div>
        <div className="acciones">
          <button type="button" className="boton" onClick={sugerir}><Icono nombre="sugerir" />Sugerir</button>
          <button type="button" className="boton principal" disabled={puestas.length === 0} onClick={() => setNombrando(true)}>Guardar</button>
          {puestas.length > 0 && <BotonProbar prendas={puestas} />}
        </div>
        {borrador.fijas.length > 0 && <p className="nota">“Sugerir” conserva las prendas que elegiste y cambia las demás.</p>}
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
          ocasion={ocasion || 'casual'}
          alCerrar={() => setNombrando(false)}
          alGuardar={async (nombre, dia, para) => {
            const prendaIds = puestas.map((p) => p.id)
            const bien = await hacer(async () => {
              await closet.guardarOutfit({ nombre, prendaIds }, borrador.id)
              if (dia) await closet.guardarCitas([citaNueva(dia, { titulo: nombre, ocasion: para, prendaIds })])
            }, dia ? 'Outfit guardado y programado' : 'Outfit guardado')
            if (bien) { setBorrador(BORRADOR_VACIO); alGuardar() }
          }}
        />
      )}
    </section>
  )
}

function Nombrar({ inicial, ocasion, alCerrar, alGuardar }: {
  inicial: string
  ocasion: Ocasion
  alCerrar: () => void
  alGuardar: (nombre: string, dia: string, ocasion: Ocasion) => Promise<void>
}) {
  const [nombre, setNombre] = useState(inicial)
  const [dia, setDia] = useState('')
  const [para, setPara] = useState(ocasion)
  const [guardando, setGuardando] = useState(false)
  async function enviar(e: FormEvent) {
    e.preventDefault()
    setGuardando(true)
    await alGuardar(nombre.trim(), dia, para)
    setGuardando(false)
  }
  return (
    <Dialogo titulo="Guardar outfit" alCerrar={alCerrar}>
      <form className="formulario" onSubmit={enviar}>
        <label className="campo">Nombre
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={60} placeholder="Domingo de café" required autoFocus />
        </label>
        <div className="par">
          <label className="campo">Usarlo el (opcional)
            <input type="date" value={dia} onChange={(e) => setDia(e.target.value)} />
          </label>
          <label className="campo">Ocasión
            <select value={para} onChange={(e) => setPara(e.target.value as Ocasion)} disabled={!dia}>
              {claves(OCASIONES).map((o) => <option key={o} value={o}>{OCASIONES[o]}</option>)}
            </select>
          </label>
        </div>
        <div className="acciones">
          <button type="submit" className="boton principal" disabled={guardando || !nombre.trim()}>{guardando ? 'Guardando…' : 'Guardar'}</button>
        </div>
      </form>
    </Dialogo>
  )
}
