import { useState, type FormEvent } from 'react'
import { useContexto, useEntorno } from '../entorno'
import { escena } from '../escena'
import { diaCorto } from '../fechas'
import { claveOutfit, recomendar } from '../recomendar'
import { claves, OCASIONES, type Cita, type Ocasion } from '../tipos'
import { Dialogo } from './Dialogo'
import { Tablero } from './Tablero'

export const citaNueva = (fecha: string, datos: Partial<Cita> = {}): Cita => ({
  id: crypto.randomUUID(), fecha, titulo: '', ocasion: 'casual', especial: false, prendaIds: [], notas: '', usado: false, ...datos,
})

export function EditorCita({ cita, titulo, alCerrar, alGuardar }: { cita: Cita; titulo: string; alCerrar: () => void; alGuardar?: (c: Cita) => void }) {
  const { closet, hacer, avisar } = useEntorno()
  const contexto = useContexto()
  const [c, setC] = useState(cita)
  const [ocupado, setOcupado] = useState(false)
  const poner = (cambios: Partial<Cita>) => setC((previa) => ({ ...previa, ...cambios }))
  const clave = claveOutfit(c.prendaIds)
  const guardado = closet.outfits.find((o) => claveOutfit(o.prendaIds) === clave)
  const repetida = c.especial && c.prendaIds.length > 0 && closet.citas.find((x) => x.especial && x.id !== c.id && claveOutfit(x.prendaIds) === clave)
  const prendas = c.prendaIds.flatMap((id) => closet.prendas.find((p) => p.id === id) ?? [])

  function sugerir() {
    const base = contexto(c.fecha, c.ocasion)
    const [s] = recomendar(closet.prendas, { ...base, evitar: new Set([...(base.evitar ?? []), clave]) })
    if (s) poner({ prendaIds: s.prendas.map((p) => p.id) })
    else avisar('No hay suficientes prendas limpias para sugerir un outfit.')
  }

  async function guardar(e: FormEvent) {
    e.preventDefault()
    setOcupado(true)
    const lista = { ...c, titulo: c.titulo.trim(), notas: c.notas.trim() }
    const bien = await hacer(() => closet.guardarCitas([lista]), 'Guardado en el calendario')
    setOcupado(false)
    if (bien) { alGuardar?.(lista); alCerrar() }
  }

  return (
    <Dialogo titulo={titulo} alCerrar={alCerrar}>
      <form className="formulario" onSubmit={guardar}>
        <label className="campo">Nombre {c.especial ? '' : '(opcional)'}
          <input value={c.titulo} onChange={(e) => poner({ titulo: e.target.value })} maxLength={60} placeholder="Cena, boda, viaje…" required={c.especial} />
        </label>
        <div className="par">
          <label className="campo">Día
            <input type="date" value={c.fecha} onChange={(e) => e.target.value && poner({ fecha: e.target.value })} required />
          </label>
          <label className="campo">Ocasión
            <select value={c.ocasion} onChange={(e) => poner({ ocasion: e.target.value as Ocasion })}>
              {claves(OCASIONES).map((o) => <option key={o} value={o}>{OCASIONES[o]}</option>)}
            </select>
          </label>
        </div>
        <label className="interruptor">
          <input type="checkbox" checked={c.especial} onChange={(e) => poner({ especial: e.target.checked })} />
          Es una ocasión especial
        </label>
        <div className="campo">
          <label htmlFor="cita-outfit">Outfit</label>
          <div className="par con-boton">
            <select
              id="cita-outfit"
              value={c.prendaIds.length === 0 ? '' : guardado?.id ?? 'otro'}
              onChange={(e) => poner({ prendaIds: closet.outfits.find((o) => o.id === e.target.value)?.prendaIds ?? [] })}
            >
              <option value="">Decidir después</option>
              {c.prendaIds.length > 0 && !guardado && <option value="otro">Combinación nueva</option>}
              {closet.outfits.map((o) => <option key={o.id} value={o.id}>{o.nombre}</option>)}
            </select>
            <button type="button" className="boton" onClick={sugerir}>Sugerir</button>
          </div>
        </div>
        {prendas.length > 0 && <div className="lienzo previa escena" style={escena(prendas)}><Tablero prendas={prendas} /></div>}
        {repetida && <p className="nota" role="status">Ya elegiste este outfit para {repetida.titulo}, {diaCorto(repetida.fecha)}.</p>}
        <label className="campo">Notas
          <textarea value={c.notas} onChange={(e) => poner({ notas: e.target.value })} maxLength={300} rows={2} placeholder="Lugar, regalo, código de vestimenta…" />
        </label>
        <div className="acciones">
          <button type="submit" className="boton principal" disabled={ocupado}>{ocupado ? 'Guardando…' : 'Guardar'}</button>
        </div>
      </form>
    </Dialogo>
  )
}
