import { useState } from 'react'
import { Dialogo } from '../partes/Dialogo'
import { Tablero } from '../partes/Tablero'
import { escena } from '../escena'
import type { Outfit, Prenda } from '../tipos'
import { useEntorno } from '../entorno'
import { hoy } from '../fechas'
import { citaNueva, EditorCita } from '../partes/EditorCita'

export function Outfits({ alEditar, alArmar }: { alEditar: (o: Outfit) => void; alArmar: () => void }) {
  const { closet, hacer } = useEntorno()
  const [porPonerse, setPorPonerse] = useState<Outfit | null>(null)
  const [porBorrar, setPorBorrar] = useState<Outfit | null>(null)

  if (closet.outfits.length === 0) {
    return (
      <section className="vacio">
        <h2>Aún no hay outfits</h2>
        <p>Combina prendas y guarda las que te gusten para encontrarlas aquí.</p>
        <button type="button" className="boton principal" onClick={alArmar}>Armar outfit</button>
      </section>
    )
  }

  return (
    <section>
      <ul className="rejilla outfits">
        {closet.outfits.map((o) => (
          <li key={o.id} className="outfit">
            <Vitrina prendas={o.prendaIds.flatMap((id) => closet.prendas.find((p) => p.id === id) ?? [])} />
            <h2>{o.nombre}</h2>
            <div className="acciones">
              <button type="button" className="boton" onClick={() => setPorPonerse(o)} aria-label={`Programar ${o.nombre}`}>Programar</button>
              <button type="button" className="enlace" onClick={() => alEditar(o)} aria-label={`Editar ${o.nombre}`}>Editar</button>
              <button type="button" className="enlace" onClick={() => setPorBorrar(o)} aria-label={`Borrar ${o.nombre}`}>Borrar</button>
            </div>
          </li>
        ))}
      </ul>
      {porPonerse && <EditorCita cita={citaNueva(hoy(), { titulo: porPonerse.nombre, prendaIds: porPonerse.prendaIds })} titulo="Programar outfit" alCerrar={() => setPorPonerse(null)} />}
      {porBorrar && (
        <Dialogo titulo="Borrar outfit" alCerrar={() => setPorBorrar(null)}>
          <p>Se borrará “{porBorrar.nombre}”. Las prendas y los días ya programados no cambian.</p>
          <div className="acciones">
            <button
              type="button"
              className="boton peligro"
              onClick={async () => { if (await hacer(() => closet.borrarOutfit(porBorrar.id), 'Outfit borrado')) setPorBorrar(null) }}
            >
              Borrar
            </button>
            <button type="button" className="boton" onClick={() => setPorBorrar(null)}>Conservar</button>
          </div>
        </Dialogo>
      )}
    </section>
  )
}

const Vitrina = ({ prendas }: { prendas: Prenda[] }) => <div className="lienzo escena" style={escena(prendas)}><Tablero prendas={prendas} /></div>
