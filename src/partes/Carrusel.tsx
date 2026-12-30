import { Children, useEffect, useRef, useState, type ReactNode } from 'react'
import { Icono } from './Icono'

/** Fila que se desliza con el dedo, el teclado o las flechas. No avanza sola. */
export function Carrusel({ etiqueta, clase = '', puntos = false, children }: { etiqueta: string; clase?: string; puntos?: boolean; children: ReactNode }) {
  const pista = useRef<HTMLUListElement>(null)
  const [vista, setVista] = useState({ primera: 0, ultima: 0 })
  const laminas = Children.toArray(children)
  const total = laminas.length

  useEffect(() => {
    const raiz = pista.current!
    const items = [...raiz.children]
    const visibles = new Set<number>()
    const observador = new IntersectionObserver((entradas) => {
      for (const e of entradas) {
        const i = items.indexOf(e.target)
        if (e.isIntersecting) visibles.add(i)
        else visibles.delete(i)
      }
      if (visibles.size) setVista({ primera: Math.min(...visibles), ultima: Math.max(...visibles) })
    }, { root: raiz, threshold: 0.7 })
    items.forEach((i) => observador.observe(i))
    return () => observador.disconnect()
  }, [total])

  const ir = (i: number) => {
    const raiz = pista.current!
    const item = raiz.children[Math.max(0, Math.min(total - 1, i))] as HTMLElement
    raiz.scrollTo({ left: item.offsetLeft - (raiz.children[0] as HTMLElement).offsetLeft })
  }
  const paso = Math.max(1, vista.ultima - vista.primera)

  return (
    <div className={`carrusel ${clase}`} role="group" aria-roledescription="carrusel" aria-label={etiqueta}>
      <ul ref={pista} className="pista" tabIndex={0} aria-label={etiqueta}>
        {laminas.map((l, i) => <li key={i}>{l}</li>)}
      </ul>
      {total > 1 && (
        <div className="carrusel-mandos" data-cabe={vista.primera === 0 && vista.ultima === total - 1 ? '' : undefined}>
          <button type="button" className="boton-icono" disabled={vista.primera === 0} onClick={() => ir(vista.primera - paso)} aria-label="Anterior"><Icono nombre="antes" /></button>
          {puntos && laminas.map((_, i) => (
            <button key={i} type="button" className="punto" aria-current={vista.primera === i ? 'true' : undefined} onClick={() => ir(i)} aria-label={`Ver ${i + 1} de ${total}`} />
          ))}
          <button type="button" className="boton-icono" disabled={vista.ultima === total - 1} onClick={() => ir(vista.primera + paso)} aria-label="Siguiente"><Icono nombre="despues" /></button>
        </div>
      )}
    </div>
  )
}
