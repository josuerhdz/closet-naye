import { useState, type FormEvent } from 'react'
import { detectarColores } from '../color'
import { cargarFoto, esPropia } from '../drive'
import { useEntorno } from '../entorno'
import { faltan } from '../fechas'
import {
  CATEGORIAS, CLIMAS, COLORES, CORTES, DETALLES, ESTAMPADOS, NOMBRE_CATEGORIA, NOMBRES_COLOR, OCASIONES,
  type Categoria, type Corte, type Estampado, type Etiquetas, type Prenda,
} from '../tipos'
import { Dialogo } from './Dialogo'
import { Foto } from './Foto'
import { Opciones } from './Opciones'

export function EditorPrenda({ prenda, alCerrar, alUsar }: { prenda: Prenda; alCerrar: () => void; alUsar: () => void }) {
  const { closet, hacer, avisar } = useEntorno()
  const { id, modificado, silueta, enlace, ...inicial } = prenda
  const [e, setE] = useState<Etiquetas>(inicial)
  const [ocupado, setOcupado] = useState(false)
  const poner = (cambios: Partial<Etiquetas>) => setE((previo) => ({ ...previo, ...cambios }))
  const uso = closet.usos.get(id)
  const scriptUrl = closet.config?.scriptUrl ?? null
  const [borrando, setBorrando] = useState(false)

  async function guardar(ev: FormEvent) {
    ev.preventDefault()
    setOcupado(true)
    const bien = await hacer(() => closet.editarPrendas([id], { ...e, nombre: e.nombre.trim(), talla: e.talla.trim(), notas: e.notas.trim() }), 'Prenda guardada')
    setOcupado(false)
    if (bien) alCerrar()
  }

  async function detectar() {
    try {
      poner({ colores: await detectarColores(await cargarFoto(scriptUrl, id, modificado)) })
    } catch {
      avisar('No se pudo leer el color de la foto. Elígelo a mano.')
    }
  }

  return (
    <Dialogo titulo={prenda.nombre} alCerrar={alCerrar}>
      <form className="editor" onSubmit={guardar}>
        <div className="editor-lado">
          <div className="editor-foto"><Foto prenda={{ ...prenda, ...e }} /></div>
          <p className="nota">{uso ? `Usada ${uso.veces === 1 ? '1 vez' : `${uso.veces} veces`}. Última: ${faltan(uso.ultimo).toLowerCase()}.` : 'Todavía sin usos registrados.'}</p>
          {enlace?.startsWith('https://') && <a href={enlace} target="_blank" rel="noreferrer">Ver en la tienda</a>}
        </div>
        <div className="editor-campos">
          <div className="opciones">
            <button type="button" className="chip" aria-pressed={e.favorita} onClick={() => poner({ favorita: !e.favorita })}>Favorita</button>
            <button type="button" className="chip" aria-pressed={e.porLavar} onClick={() => poner({ porLavar: !e.porLavar })}>Por lavar</button>
          </div>
          <label className="campo">Nombre
            <input value={e.nombre} onChange={(ev) => poner({ nombre: ev.target.value })} maxLength={60} required />
          </label>
          <div className="par">
            <label className="campo">Tipo
              <select value={e.categoria} onChange={(ev) => poner({ categoria: ev.target.value as Categoria })}>
                {CATEGORIAS.map((c) => <option key={c} value={c}>{NOMBRE_CATEGORIA[c]}</option>)}
              </select>
            </label>
            <label className="campo">Talla
              <input value={e.talla} onChange={(ev) => poner({ talla: ev.target.value })} maxLength={12} placeholder="M, 28, 24.5" autoComplete="off" />
            </label>
          </div>
          <fieldset className="campo">
            <legend>Colores</legend>
            {(scriptUrl || esPropia(id)) && !silueta && <button type="button" className="enlace" onClick={detectar}>Detectar en la foto</button>}
            <div className="colores">
              {NOMBRES_COLOR.map((c) => (
                <label key={c} className="color">
                  <input
                    type="checkbox"
                    checked={e.colores.includes(c)}
                    onChange={(ev) => poner({ colores: ev.target.checked ? [...e.colores, c] : e.colores.filter((x) => x !== c) })}
                  />
                  <span className="muestra" style={{ background: COLORES[c] }} />
                  {c}
                </label>
              ))}
            </div>
          </fieldset>
          <Opciones titulo="Ocasiones" opciones={OCASIONES} valor={e.ocasiones} alCambiar={(ocasiones) => poner({ ocasiones })} />
          <Opciones titulo="Clima" opciones={CLIMAS} valor={e.climas} alCambiar={(climas) => poner({ climas })} />
          <Opciones titulo="Fit" una opciones={CORTES} valor={e.corte ? [e.corte] : []} alCambiar={([c]) => poner({ corte: (c ?? '') as Corte | '' })} />
          <Opciones titulo="Estampado" una opciones={ESTAMPADOS} valor={e.estampado ? [e.estampado] : []} alCambiar={([c]) => poner({ estampado: (c ?? '') as Estampado | '' })} />
          <Opciones titulo="Detalles" opciones={DETALLES} valor={e.detalles} alCambiar={(detalles) => poner({ detalles })} />
          <label className="campo">Notas
            <textarea value={e.notas} onChange={(ev) => poner({ notas: ev.target.value })} maxLength={300} rows={2} placeholder="Lavar a mano, prestada…" />
          </label>
        </div>
        <footer className="acciones">
          <button type="submit" className="boton principal" disabled={ocupado || !e.nombre.trim()}>{ocupado ? 'Guardando…' : 'Guardar'}</button>
          <button type="button" className="boton" onClick={alUsar}>Usar en un outfit</button>
          {esPropia(id) && (
            <button
              type="button"
              className="enlace"
              onClick={async () => {
                if (!borrando) setBorrando(true)
                else if (await hacer(() => closet.borrarPrenda(id), 'Prenda borrada')) alCerrar()
              }}
            >
              {borrando ? 'Sí, borrar para siempre' : 'Borrar prenda'}
            </button>
          )}
        </footer>
      </form>
    </Dialogo>
  )
}
