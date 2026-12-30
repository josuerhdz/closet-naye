import { useContext, useEffect, useRef, useState } from 'react'
import { useEntorno } from '../entorno'
import { prepararFoto } from '../imagen'
import { leerModelo, olvidarPruebas, probables, probar, yaProbado } from '../probador'
import type { Prenda } from '../tipos'
import { Dialogo } from './Dialogo'
import { ScriptUrl } from './Foto'
import { Icono } from './Icono'

/** Abre el probador con las prendas de un outfit. */
export function BotonProbar({ prendas }: { prendas: Prenda[] }) {
  const [abierto, setAbierto] = useState(false)
  return (
    <>
      <button type="button" className="boton" onClick={() => setAbierto(true)}><Icono nombre="perfil" />Ver en mí</button>
      {abierto && <Probador prendas={prendas} alCerrar={() => setAbierto(false)} />}
    </>
  )
}

function Probador({ prendas, alCerrar }: { prendas: Prenda[]; alCerrar: () => void }) {
  const { closet, hacer } = useEntorno()
  const scriptUrl = useContext(ScriptUrl)
  const [modelo, setModelo] = useState<string | null | undefined>(closet.ejemplo ? null : undefined)
  const [nueva, setNueva] = useState<string | null>(null)
  const [acepta, setAcepta] = useState(false)
  const [resultado, setResultado] = useState('')
  const [hechas, setHechas] = useState<number | null>(null)
  const [fallo, setFallo] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const corte = useRef<AbortController | null>(null)
  const lista = probables(prendas)
  // En las fotos de tienda casi siempre las trae una modelo.
  const [puestas, setPuestas] = useState(() => lista.filter((p) => p.enlace).map((p) => p.id))
  const fuera = prendas.filter((p) => !lista.includes(p))
  const dibujos = prendas.some((p) => p.silueta)

  useEffect(() => {
    let vivo = true
    if (!closet.ejemplo) leerModelo().then((m) => vivo && setModelo(m), () => { if (vivo) { setModelo(null); setFallo('No se pudo leer tu foto. Revisa tu conexión.') } })
    return () => { vivo = false; corte.current?.abort() }
  }, [closet.ejemplo])

  const clave = lista.map((p) => p.id).join()
  useEffect(() => {
    if (!modelo || !clave) return
    let vivo = true
    yaProbado(modelo, lista).then((b) => { if (b && vivo) setResultado(URL.createObjectURL(b)) }, () => {})
    return () => { vivo = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modelo, clave])
  useEffect(() => () => { if (resultado) URL.revokeObjectURL(resultado) }, [resultado])

  async function elegir(archivo: File) {
    setFallo('')
    try { setNueva(await prepararFoto(archivo)) } catch { setFallo('No se pudo abrir esa foto. Prueba con una en JPG o PNG.') }
  }

  async function guardar() {
    if (!nueva) return
    setOcupado(true)
    if (await hacer(() => closet.guardarModelo(nueva), closet.ejemplo ? 'Foto lista' : 'Tu foto quedó guardada')) { setModelo(nueva); setNueva(null); setResultado('') }
    setOcupado(false)
  }

  async function quitar() {
    setOcupado(true)
    if (await hacer(async () => { await closet.guardarModelo(null); await olvidarPruebas() }, 'Se borró tu foto')) { setModelo(null); setResultado(''); setAcepta(false) }
    setOcupado(false)
  }

  async function empezar() {
    if (!modelo) return
    setFallo('')
    setHechas(0)
    const control = new AbortController()
    corte.current = control
    try {
      const blob = await probar(modelo, lista, puestas, scriptUrl, control.signal, setHechas)
      if (!control.signal.aborted) setResultado(URL.createObjectURL(blob))
    } catch (error) {
      if (control.signal.aborted) return
      setFallo(error instanceof Error && !(error instanceof TypeError) && !(error instanceof SyntaxError) ? error.message : 'El probador no respondió. Revisa tu conexión e inténtalo de nuevo.')
    }
    setHechas(null)
  }

  const foto = nueva ?? modelo
  return (
    <Dialogo titulo="Ver en mí" alCerrar={alCerrar}>
      <div className="probador">
        {modelo === undefined ? <p className="nota" role="status">Buscando tu foto…</p> : (
          <>
            {foto && (
              <div className="probador-foto" data-ocupado={hechas !== null || undefined}>
                <img src={nueva ?? (resultado || modelo!)} alt={resultado && !nueva ? `Tú con ${lista.map((p) => p.nombre).join(' y ')}` : 'Tu foto'} />
                {hechas !== null && <p role="status">Poniendo {lista[hechas]?.nombre} ({hechas + 1} de {lista.length}). Tarda cerca de medio minuto por prenda.</p>}
              </div>
            )}
            {!foto && <p>Sube una foto tuya de cuerpo completo, de frente, con buena luz y ropa ajustada. {closet.ejemplo ? 'En la demostración no se guarda.' : 'Se guarda privada en tu clóset y puedes borrarla cuando quieras.'}</p>}
            {nueva ? (
              <div className="acciones">
                <button type="button" className="boton principal" disabled={ocupado} onClick={guardar}>{ocupado ? 'Guardando…' : 'Usar esta foto'}</button>
                <button type="button" className="boton" onClick={() => setNueva(null)}>Cancelar</button>
              </div>
            ) : modelo && lista.length === 0 ? (
              <p className="nota">{dibujos ? 'Las prendas de ejemplo son dibujos y no se pueden probar. Agrega la foto de una blusa, pantalón, falda o vestido.' : 'Este outfit no tiene blusa, pantalón, falda ni vestido para probar.'}</p>
            ) : modelo && !resultado && hechas === null ? (
              <>
                <fieldset className="probador-ropa">
                  <legend>Marca la ropa que en su foto trae puesta alguien</legend>
                  {lista.map((p) => (
                    <label key={p.id} className="interruptor">
                      <input type="checkbox" checked={puestas.includes(p.id)} onChange={(e) => setPuestas((l) => (e.target.checked ? [...l, p.id] : l.filter((id) => id !== p.id)))} />
                      {p.nombre}
                    </label>
                  ))}
                </fieldset>
                <label className="interruptor">
                  <input type="checkbox" checked={acepta} onChange={(e) => setAcepta(e.target.checked)} />
                  Soy la persona de la foto y acepto enviarla, junto con la ropa, a un servicio de IA público en Hugging Face
                </label>
                <button type="button" className="boton principal" disabled={!acepta} onClick={empezar}>Ver cómo me queda</button>
              </>
            ) : null}
            {resultado && !nueva && <p className="nota">Es una imagen hecha con IA. No muestra la talla ni cómo ajusta de verdad.</p>}
            {modelo && !nueva && lista.length > 0 && fuera.length > 0 && <p className="nota">No se incluye: {fuera.map((p) => p.nombre).join(', ')}.</p>}
            {fallo && <p className="alerta" role="alert">{fallo}</p>}
            {!nueva && hechas === null && (
              <div className="acciones">
                <label className={modelo ? 'boton elegir-foto' : 'boton principal elegir-foto'}>{modelo ? 'Cambiar mi foto' : 'Subir mi foto'}
                  <input type="file" accept="image/*" disabled={ocupado} onChange={(e) => { const a = e.target.files?.[0]; e.target.value = ''; if (a) elegir(a) }} />
                </label>
                {modelo && <button type="button" className="enlace" disabled={ocupado} onClick={quitar}>Borrar mi foto</button>}
              </div>
            )}
          </>
        )}
      </div>
    </Dialogo>
  )
}
