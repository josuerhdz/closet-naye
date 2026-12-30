import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { cargarFoto, esPropia } from '../drive'
import type { Prenda } from '../tipos'
import { Silueta } from './Silueta'

export const ScriptUrl = createContext<string | null>(null)

/** Imagen decorativa: quien la usa siempre muestra o anuncia el nombre de la prenda. */
export function Foto({ prenda }: { prenda: Prenda }) {
  if (prenda.silueta) return <Silueta tipo={prenda.silueta} color={prenda.colores[0] ?? 'gris'} estampado={prenda.estampado} />
  return <FotoDrive key={`${prenda.id}-${prenda.modificado}`} prenda={prenda} />
}

function FotoDrive({ prenda }: { prenda: Prenda }) {
  const scriptUrl = useContext(ScriptUrl)
  const marco = useRef<HTMLSpanElement>(null)
  const [src, setSrc] = useState('')
  const [fallo, setFallo] = useState(false)
  const { id, modificado } = prenda
  const disponible = Boolean(scriptUrl) || esPropia(id)

  useEffect(() => {
    if (!disponible || !marco.current) return
    let vivo = true
    const observador = new IntersectionObserver((entradas) => {
      if (!entradas.some((e) => e.isIntersecting)) return
      observador.disconnect()
      cargarFoto(scriptUrl, id, modificado).then(
        (url) => vivo && setSrc(url),
        () => vivo && setFallo(true),
      )
    }, { rootMargin: '300px' })
    observador.observe(marco.current)
    return () => {
      vivo = false
      observador.disconnect()
    }
  }, [scriptUrl, disponible, id, modificado])

  return (
    <span ref={marco} className="foto" data-cargando={!src && !fallo && disponible ? '' : undefined}>
      {src && <img src={src} alt="" />}
      {(fallo || !disponible) && <span className="foto-fallo">Foto no disponible</span>}
    </span>
  )
}
