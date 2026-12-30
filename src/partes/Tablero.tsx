import type { Prenda } from '../tipos'
import { Foto } from './Foto'

/** Acomoda las prendas como si estuvieran puestas: abrigo y accesorios a los lados, el resto al centro. */
export function Tablero({ prendas, alQuitar, accion = 'Quitar' }: { prendas: Prenda[]; alQuitar?: (p: Prenda) => void; accion?: string }) {
  return (
    <div className="tablero" data-lados={prendas.some((p) => p.categoria === 'abrigo' || p.categoria === 'accesorio' || p.categoria === 'otro') ? '' : undefined}>
      {(['centro', 'lado'] as const).map((zona) => (
        <div key={zona} className={`tablero-${zona}`}>
          {prendas
            .filter((p) => (['arriba', 'vestido', 'abajo', 'calzado'].includes(p.categoria) ? 'centro' : 'lado') === zona)
            .sort((a, b) => ORDEN.indexOf(a.categoria) - ORDEN.indexOf(b.categoria))
            .map((p) => alQuitar ? (
              <button key={p.id} type="button" className="pieza" data-categoria={p.categoria} onClick={() => alQuitar(p)} aria-label={`${accion} ${p.nombre}`}>
                <Foto prenda={p} />
              </button>
            ) : (
              <span key={p.id} className="pieza" data-categoria={p.categoria}><Foto prenda={p} /></span>
            ))}
        </div>
      ))}
    </div>
  )
}

const ORDEN = ['arriba', 'vestido', 'abajo', 'calzado', 'abrigo', 'accesorio', 'otro']
