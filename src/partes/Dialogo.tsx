import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Icono } from './Icono'

/** Hoja desde abajo en celular y ventana centrada en pantallas grandes. */
export function Dialogo({ titulo, alCerrar, children }: { titulo: string; alCerrar: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialogo = ref.current!
    dialogo.showModal()
    return () => dialogo.close()
  }, [])
  // Fuera de la página para no heredar los colores de la escena donde se abrió.
  return createPortal(
    <dialog
      ref={ref}
      className="dialogo"
      aria-labelledby="dialogo-titulo"
      onCancel={(e) => { e.preventDefault(); alCerrar() }}
      onClick={(e) => { if (e.target === e.currentTarget) alCerrar() }}
    >
      <div className="dialogo-cuerpo">
        <header>
          <h2 id="dialogo-titulo">{titulo}</h2>
          <button type="button" className="boton-icono" onClick={alCerrar} aria-label="Cerrar"><Icono nombre="cerrar" /></button>
        </header>
        {children}
      </div>
    </dialog>,
    document.body,
  )
}
