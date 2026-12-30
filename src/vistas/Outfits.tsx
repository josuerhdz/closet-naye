import { useState } from 'react'
import { Dialogo } from '../partes/Dialogo'
import { Tablero } from '../partes/Tablero'
import type { Outfit } from '../tipos'
import type { Closet } from '../useCloset'

export function Outfits({ closet, avisar, alEditar, alArmar }: {
  closet: Closet
  avisar: (texto: string) => void
  alEditar: (o: Outfit) => void
  alArmar: () => void
}) {
  const [porBorrar, setPorBorrar] = useState<Outfit | null>(null)

  if (closet.outfits.length === 0) {
    return (
      <section className="vacio">
        <h1>Aún no hay outfits</h1>
        <p>Combina prendas y guarda las que te gusten para encontrarlas aquí.</p>
        <button type="button" className="boton principal" onClick={alArmar}>Armar outfit</button>
      </section>
    )
  }

  return (
    <section>
      <header className="encabezado"><h1>Outfits</h1></header>
      <ul className="rejilla outfits">
        {closet.outfits.map((o) => (
          <li key={o.id} className="outfit">
            <div className="lienzo"><Tablero prendas={o.prendaIds.flatMap((id) => closet.prendas.find((p) => p.id === id) ?? [])} /></div>
            <h2>{o.nombre}</h2>
            <div className="acciones">
              <button type="button" className="boton" onClick={() => alEditar(o)} aria-label={`Editar ${o.nombre}`}>Editar</button>
              <button type="button" className="enlace" onClick={() => setPorBorrar(o)} aria-label={`Borrar ${o.nombre}`}>Borrar</button>
            </div>
          </li>
        ))}
      </ul>
      {porBorrar && (
        <Dialogo titulo="Borrar outfit" alCerrar={() => setPorBorrar(null)}>
          <p>Se borrará “{porBorrar.nombre}”. Las prendas siguen en el clóset.</p>
          <div className="acciones">
            <button
              type="button"
              className="boton peligro"
              onClick={async () => {
                try {
                  await closet.borrarOutfit(porBorrar.id)
                  avisar('Outfit borrado')
                } catch {
                  avisar('No se pudo borrar el outfit. Inténtalo de nuevo.')
                }
                setPorBorrar(null)
              }}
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
