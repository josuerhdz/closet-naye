import { useState } from 'react'
import { useEntorno } from '../entorno'
import { diasEntre, hoy } from '../fechas'
import { AgregarPrenda } from '../partes/AgregarPrenda'
import { EditorPrenda } from '../partes/EditorPrenda'
import { Filtro, type Eleccion } from '../partes/Filtro'
import { Foto } from '../partes/Foto'
import { Icono } from '../partes/Icono'
import { COLORES, OCASIONES, type Prenda } from '../tipos'

const ESTADOS = { todas: 'Todo', favoritas: 'Favoritas', lavar: 'Por lavar', olvidadas: 'Olvidadas', pendientes: 'Sin etiquetas' } as const
export type Estado = keyof typeof ESTADOS

const normal = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
export const sinEtiquetas = (p: Prenda) => p.categoria === 'otro' || p.colores.length === 0 || p.ocasiones.length === 0

export function Closet({ alUsar, alVerEjemplo, alConfigurar, estado, setEstado }: {
  alUsar: (p: Prenda) => void
  alVerEjemplo?: () => void
  alConfigurar: () => void
  estado: Estado
  setEstado: (e: Estado) => void
}) {
  const { closet, hacer } = useEntorno()
  const [filtro, setFiltro] = useState<Eleccion>('todas')
  const [busqueda, setBusqueda] = useState('')
  const [abierta, setAbierta] = useState<Prenda | null>(null)
  const [agregando, setAgregando] = useState(false)
  const { prendas, usos } = closet
  const dialogos = (
    <>
      {agregando && <AgregarPrenda alCerrar={() => setAgregando(false)} alConfigurar={alConfigurar} alGuardar={(p) => { setAgregando(false); setAbierta(p) }} />}
      {abierta && <EditorPrenda key={abierta.id} prenda={abierta} alCerrar={() => setAbierta(null)} alUsar={() => { alUsar(abierta); setAbierta(null) }} />}
    </>
  )

  if (prendas.length === 0) {
    return (
      <section className="vacio">
        <h1>Tu clóset está vacío</h1>
        <p>Agrega la primera con una foto o con el enlace de la tienda, conecta tu carpeta de Drive, o prueba con prendas de ejemplo que puedes quitar después.</p>
        <div className="acciones">
          <button type="button" className="boton principal" onClick={() => setAgregando(true)}>Agregar prenda</button>
          <button type="button" className="boton" onClick={() => hacer(closet.cargarEjemplos, 'Se agregaron las prendas de ejemplo')}>Agregar prendas de ejemplo</button>
          <button type="button" className="boton" onClick={alConfigurar}>Conectar Drive</button>
          {alVerEjemplo && <button type="button" className="enlace" onClick={alVerEjemplo}>Solo ver la demostración</button>}
        </div>
        {dialogos}
      </section>
    )
  }

  const enEstado = (p: Prenda) => {
    const uso = usos.get(p.id)
    switch (estado) {
      case 'favoritas': return p.favorita
      case 'lavar': return p.porLavar
      case 'olvidadas': return !uso || diasEntre(uso.ultimo, hoy()) > 45
      case 'pendientes': return sinEtiquetas(p)
      default: return true
    }
  }
  const palabras = normal(busqueda).split(/\s+/).filter(Boolean)
  const coincide = (p: Prenda) => {
    const texto = normal([p.nombre, p.talla, p.notas, p.estampado, ...p.colores, ...p.ocasiones.map((o) => OCASIONES[o])].join(' '))
    return palabras.every((w) => texto.includes(w))
  }
  const base = prendas.filter((p) => enEstado(p) && coincide(p))
  const existe = filtro === 'todas' || base.some((p) => p.categoria === filtro)
  const visibles = filtro === 'todas' || !existe ? base : base.filter((p) => p.categoria === filtro)
  const sucias = prendas.filter((p) => p.porLavar)

  return (
    <section>
      <div className="herramientas">
        <label className="campo-busqueda">
          <span className="oculto">Buscar en el clóset</span>
          <input type="search" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar por nombre, color, talla…" />
        </label>
        <label className="campo-estado">
          <span className="oculto">Mostrar</span>
          <select value={estado} onChange={(e) => setEstado(e.target.value as Estado)}>
            {(Object.keys(ESTADOS) as Estado[]).map((v) => <option key={v} value={v}>{ESTADOS[v]}</option>)}
          </select>
        </label>
        <button type="button" className="boton principal" onClick={() => setAgregando(true)}><Icono nombre="mas" />Agregar</button>
      </div>
      <Filtro prendas={base} valor={existe ? filtro : 'todas'} alCambiar={setFiltro} />
      {estado === 'lavar' && sucias.length > 0 && (
        <p className="acciones franja">
          <button type="button" className="boton" onClick={() => hacer(() => closet.editarPrendas(sucias.map((p) => p.id), { porLavar: false }), 'Todo quedó limpio')}>
            Ya lavé todo
          </button>
        </p>
      )}
      {visibles.length === 0 ? (
        <p className="sin-resultados">No hay prendas con esos filtros.</p>
      ) : (
        <ul className="rejilla">
          {visibles.map((p) => (
            <li key={p.id}>
              <button type="button" className="prenda" onClick={() => setAbierta(p)}>
                <span className="prenda-marco"><Foto prenda={p} /></span>
                <span className="prenda-nombre">{p.nombre}</span>
                <span className="prenda-datos">
                  {p.colores.map((c) => <span key={c} className="muestra" style={{ background: COLORES[c] }} />)}
                  <span>{[p.talla && `Talla ${p.talla}`, p.porLavar && 'Por lavar', p.favorita && 'Favorita', sinEtiquetas(p) && 'Sin etiquetas'].filter(Boolean).join(' · ')}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {dialogos}
    </section>
  )
}
