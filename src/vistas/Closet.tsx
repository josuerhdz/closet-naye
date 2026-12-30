import { useState, type FormEvent } from 'react'
import { Dialogo } from '../partes/Dialogo'
import { Filtro, type Eleccion } from '../partes/Filtro'
import { Foto } from '../partes/Foto'
import { CATEGORIAS, COLORES, NOMBRE_CATEGORIA, NOMBRES_COLOR, type Categoria, type Color, type Prenda } from '../tipos'
import type { Closet as Datos } from '../useCloset'

interface Props {
  closet: Datos
  avisar: (texto: string) => void
  alUsar: (p: Prenda) => void
  alVerEjemplo?: () => void
  alConfigurar: () => void
}

export function Closet({ closet, avisar, alUsar, alVerEjemplo, alConfigurar }: Props) {
  const [filtro, setFiltro] = useState<Eleccion>('todas')
  const [abierta, setAbierta] = useState<Prenda | null>(null)
  const { prendas } = closet

  if (prendas.length === 0) {
    return (
      <section className="vacio">
        <h1>Tu clóset está vacío</h1>
        <p>{closet.config ? 'Sube fotos a la carpeta de Drive y sincroniza desde Ajustes.' : 'Conecta la carpeta de Drive donde están las fotos para ver aquí las prendas.'}</p>
        <div className="acciones">
          <button type="button" className="boton principal" onClick={alConfigurar}>Ir a Ajustes</button>
          {alVerEjemplo && <button type="button" className="boton" onClick={alVerEjemplo}>Ver con prendas de ejemplo</button>}
        </div>
      </section>
    )
  }

  const existe = filtro === 'todas' || prendas.some((p) => p.categoria === filtro)
  const visibles = filtro === 'todas' || !existe ? prendas : prendas.filter((p) => p.categoria === filtro)

  return (
    <section>
      <header className="encabezado">
        <h1>Clóset</h1>
        <p>{prendas.length === 1 ? '1 prenda' : `${prendas.length} prendas`}</p>
      </header>
      <Filtro prendas={prendas} valor={existe ? filtro : 'todas'} alCambiar={setFiltro} />
      <ul className="rejilla">
        {visibles.map((p) => (
          <li key={p.id}>
            <button type="button" className="prenda" onClick={() => setAbierta(p)}>
              <span className="prenda-marco"><Foto prenda={p} /></span>
              <span className="prenda-nombre">{p.nombre}</span>
            </button>
          </li>
        ))}
      </ul>
      {abierta && (
        <Editor
          prenda={abierta}
          alCerrar={() => setAbierta(null)}
          alUsar={() => { alUsar(abierta); setAbierta(null) }}
          alGuardar={async (cambios) => {
            try {
              await closet.editarPrenda(abierta.id, cambios)
              setAbierta(null)
              avisar('Prenda guardada')
            } catch {
              avisar('No se pudo guardar la prenda. Inténtalo de nuevo.')
            }
          }}
        />
      )}
    </section>
  )
}

function Editor({ prenda, alCerrar, alUsar, alGuardar }: {
  prenda: Prenda
  alCerrar: () => void
  alUsar: () => void
  alGuardar: (c: Pick<Prenda, 'nombre' | 'categoria' | 'colores'>) => Promise<void>
}) {
  const [nombre, setNombre] = useState(prenda.nombre)
  const [categoria, setCategoria] = useState<Categoria>(prenda.categoria)
  const [colores, setColores] = useState<Color[]>(prenda.colores)
  const [guardando, setGuardando] = useState(false)

  async function guardar(e: FormEvent) {
    e.preventDefault()
    setGuardando(true)
    await alGuardar({ nombre: nombre.trim(), categoria, colores })
    setGuardando(false)
  }

  return (
    <Dialogo titulo={prenda.nombre} alCerrar={alCerrar}>
      <form className="editor" onSubmit={guardar}>
        <div className="editor-foto"><Foto prenda={{ ...prenda, colores }} /></div>
        <div className="editor-campos">
          <label className="campo">Nombre
            <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={60} required />
          </label>
          <label className="campo">Tipo
            <select value={categoria} onChange={(e) => setCategoria(e.target.value as Categoria)}>
              {CATEGORIAS.map((c) => <option key={c} value={c}>{NOMBRE_CATEGORIA[c]}</option>)}
            </select>
          </label>
          <fieldset className="campo">
            <legend>Colores, para que las sugerencias combinen</legend>
            <div className="colores">
              {NOMBRES_COLOR.map((c) => (
                <label key={c} className="color">
                  <input
                    type="checkbox"
                    checked={colores.includes(c)}
                    onChange={(e) => setColores((l) => (e.target.checked ? [...l, c] : l.filter((x) => x !== c)))}
                  />
                  <span className="muestra" style={{ background: COLORES[c] }} />
                  {c}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        <footer className="acciones">
          <button type="submit" className="boton principal" disabled={guardando || !nombre.trim()}>{guardando ? 'Guardando…' : 'Guardar'}</button>
          <button type="button" className="boton" onClick={alUsar}>Usar en un outfit</button>
        </footer>
      </form>
    </Dialogo>
  )
}
