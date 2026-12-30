import { CATEGORIAS, NOMBRE_CATEGORIA, type Categoria, type Prenda } from '../tipos'

export type Eleccion = Categoria | 'todas'

export function Filtro({ prendas, valor, alCambiar }: { prendas: Prenda[]; valor: Eleccion; alCambiar: (v: Eleccion) => void }) {
  const conPrendas = CATEGORIAS.filter((c) => prendas.some((p) => p.categoria === c))
  return (
    <div className="filtro" role="group" aria-label="Filtrar por tipo de prenda">
      {(['todas', ...conPrendas] as Eleccion[]).map((c) => (
        <button key={c} type="button" className="chip" aria-pressed={valor === c} onClick={() => alCambiar(c)}>
          {c === 'todas' ? 'Todas' : NOMBRE_CATEGORIA[c]}
        </button>
      ))}
    </div>
  )
}
