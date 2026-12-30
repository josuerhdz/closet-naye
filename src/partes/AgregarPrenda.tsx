import { useRef, useState, type FormEvent } from 'react'
import { detectarColores } from '../color'
import { adivinarCategoria, leerTienda, nombreLimpio } from '../drive'
import { useEntorno } from '../entorno'
import { prepararFoto } from '../imagen'
import { leerPistas } from '../pistas'
import { CATEGORIAS, NOMBRE_CATEGORIA, SIN_ETIQUETAS, type Categoria, type Prenda } from '../tipos'
import { Dialogo } from './Dialogo'

/** Agrega una prenda desde la página de la tienda o desde una foto del dispositivo. */
export function AgregarPrenda({ alCerrar, alGuardar, alConfigurar }: { alCerrar: () => void; alGuardar: (p: Prenda) => void; alConfigurar: () => void }) {
  const { closet, hacer } = useEntorno()
  const scriptUrl = closet.config?.scriptUrl
  const [enlace, setEnlace] = useState('')
  const [lista, setLista] = useState<{ prenda: Prenda; foto: string } | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [fallo, setFallo] = useState('')
  const vivo = useRef(true)

  async function preparar(tarea: () => Promise<{ foto: Blob; nombre: string; color: string; enlace?: string }>, siFalla: string) {
    setOcupado(true)
    setFallo('')
    try {
      const { foto: original, nombre, color, enlace: origen } = await tarea()
      const foto = await prepararFoto(original)
      const pistas = leerPistas({ nombre, color })
      const colores = pistas.colores?.length ? pistas.colores : await detectarColores(foto)
      if (!vivo.current) return
      setLista({
        foto,
        prenda: {
          ...SIN_ETIQUETAS, ...pistas, colores,
          id: `propia-${crypto.randomUUID()}`,
          modificado: Date.now(),
          nombre: nombre.slice(0, 60).trim(),
          categoria: adivinarCategoria({ nombre, carpeta: '' }),
          ...(origen && { enlace: origen }),
        },
      })
    } catch (error) {
      const deRed = error instanceof TypeError || error instanceof SyntaxError || error instanceof DOMException
      setFallo(error instanceof Error && !deRed ? error.message : siFalla)
    }
    setOcupado(false)
  }

  function buscar(e: FormEvent) {
    e.preventDefault()
    // Al compartir desde una app suele venir texto junto con el enlace.
    const url = enlace.match(/https:\/\/\S+/)?.[0]
    if (!url) return setFallo('Pega el enlace completo de la prenda, el que empieza con https://')
    if (scriptUrl) preparar(async () => ({ ...(await leerTienda(scriptUrl, url)), enlace: url }), 'No se pudo leer la tienda. Inténtalo de nuevo o sube una foto.')
  }

  async function guardar(e: FormEvent) {
    e.preventDefault()
    if (!lista) return
    const prenda = { ...lista.prenda, nombre: lista.prenda.nombre.trim(), talla: lista.prenda.talla.trim() }
    setOcupado(true)
    const bien = await hacer(() => closet.agregarPrenda(prenda, lista.foto), 'Prenda agregada. Revisa sus etiquetas.')
    setOcupado(false)
    if (bien) alGuardar(prenda)
  }

  const cerrar = () => { vivo.current = false; alCerrar() }
  const poner = (cambios: Partial<Prenda>) => setLista((l) => l && { ...l, prenda: { ...l.prenda, ...cambios } })

  if (lista) {
    const { prenda, foto } = lista
    return (
      <Dialogo titulo="Agregar prenda" alCerrar={cerrar}>
        <form className="formulario" onSubmit={guardar}>
          <div className="editor-foto"><span className="foto"><img src={foto} alt="Foto de la prenda" /></span></div>
          <label className="campo">Nombre
            <input value={prenda.nombre} onChange={(e) => poner({ nombre: e.target.value })} maxLength={60} required />
          </label>
          <div className="par">
            <label className="campo">Tipo
              <select value={prenda.categoria} onChange={(e) => poner({ categoria: e.target.value as Categoria })}>
                {CATEGORIAS.map((c) => <option key={c} value={c}>{NOMBRE_CATEGORIA[c]}</option>)}
              </select>
            </label>
            <label className="campo">Talla
              <input value={prenda.talla} onChange={(e) => poner({ talla: e.target.value })} maxLength={12} placeholder="M, 28, 24.5" autoComplete="off" />
            </label>
          </div>
          <div className="acciones">
            <button type="submit" className="boton principal" disabled={ocupado || !prenda.nombre.trim()}>{ocupado ? 'Guardando…' : 'Guardar'}</button>
            <button type="button" className="boton" onClick={() => setLista(null)}>Elegir otra</button>
          </div>
        </form>
      </Dialogo>
    )
  }

  return (
    <Dialogo titulo="Agregar prenda" alCerrar={cerrar}>
      <form className="formulario" onSubmit={buscar}>
        <label className="campo">Enlace de la tienda
          <input value={enlace} onChange={(e) => setEnlace(e.target.value)} disabled={!scriptUrl} placeholder="https://…" inputMode="url" autoComplete="off" aria-describedby="ayuda-enlace" />
        </label>
        <p id="ayuda-enlace" className="nota">
          {scriptUrl ? 'Abre la prenda en la tienda y copia su enlace. Algunas tiendas no permiten leerlo; en ese caso sube una foto o captura.' : 'Para usar enlaces falta conectar Apps Script en Perfil.'}
        </p>
        <div className="acciones">
          {scriptUrl
            ? <button type="submit" className="boton principal" disabled={ocupado || !enlace.trim()}>{ocupado ? 'Buscando…' : 'Traer prenda'}</button>
            : <button type="button" className="boton" onClick={() => { cerrar(); alConfigurar() }}>Ir a Perfil</button>}
        </div>
        <p className="separador">o</p>
        <label className="boton elegir-foto">Subir foto o captura
          <input
            type="file"
            accept="image/*"
            disabled={ocupado}
            onChange={(e) => {
              const archivo = e.target.files?.[0]
              e.target.value = ''
              if (archivo) preparar(async () => ({ foto: archivo, nombre: /^(img|dsc|image|captura|screenshot|foto|photo|\d)/i.test(archivo.name) ? '' : nombreLimpio(archivo.name), color: '' }), 'No se pudo abrir esa foto. Prueba con una en JPG o PNG.')
            }}
          />
        </label>
        {fallo && <p className="alerta" role="alert">{fallo}</p>}
      </form>
    </Dialogo>
  )
}
