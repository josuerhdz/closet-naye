import { useState, type FormEvent } from 'react'
import { esUrlScript, leerCarpetaId } from '../drive'
import { Icono } from '../partes/Icono'
import type { Closet } from '../useCloset'

export function Ajustes({ closet, admin, ejemplo, correo, avisar, alSalir }: {
  closet: Closet
  admin: boolean
  ejemplo: boolean
  correo: string
  avisar: (texto: string) => void
  alSalir: () => void
}) {
  const { config } = closet
  const [carpeta, setCarpeta] = useState(config?.carpetaId ?? '')
  const [scriptUrl, setScriptUrl] = useState(config?.scriptUrl ?? '')
  const [ocupado, setOcupado] = useState<'guardar' | 'sincronizar' | null>(null)
  const carpetaId = leerCarpetaId(carpeta)
  const urlValida = esUrlScript(scriptUrl.trim())
  const editable = admin && !ejemplo

  async function sincronizar(usar = config) {
    if (!usar) return
    setOcupado('sincronizar')
    try {
      const { nuevas, total } = await closet.sincronizar(usar)
      if (total === 0) avisar('La carpeta no tiene fotos todavía.')
      else if (nuevas === 0) avisar('El clóset ya está al día.')
      else avisar(nuevas === 1 ? 'Se agregó 1 prenda' : `Se agregaron ${nuevas} prendas`)
    } catch (error) {
      avisar(error instanceof Error && !(error instanceof TypeError) && !(error instanceof SyntaxError)
        ? error.message
        : 'No se pudo conectar con Apps Script. Revisa el enlace y que esté publicado para cualquier persona.')
    }
    setOcupado(null)
  }

  async function guardar(e: FormEvent) {
    e.preventDefault()
    if (!carpetaId || !urlValida) return
    const nueva = { carpetaId, scriptUrl: scriptUrl.trim() }
    setOcupado('guardar')
    try {
      await closet.guardarConfig(nueva)
    } catch {
      avisar('No se pudieron guardar los ajustes. Inténtalo de nuevo.')
      setOcupado(null)
      return
    }
    await sincronizar(nueva)
  }

  return (
    <section className="ajustes">
      <header className="encabezado"><h1>Ajustes</h1></header>

      <form className="panel formulario" onSubmit={guardar}>
        <h2>Fotos en Drive</h2>
        <p>Cada foto de la carpeta se vuelve una prenda. Si usas subcarpetas como “Zapatos” o “Vestidos”, el tipo se asigna solo.</p>
        <label className="campo">Enlace de la carpeta de Drive
          <input
            value={carpeta}
            onChange={(e) => setCarpeta(e.target.value)}
            disabled={!editable}
            placeholder="https://drive.google.com/drive/folders/…"
            autoComplete="off"
            aria-describedby="ayuda-carpeta"
          />
        </label>
        <p id="ayuda-carpeta" className="nota">{carpeta && !carpetaId ? 'Ese no parece el enlace de una carpeta. Ábrela en Drive y copia la dirección.' : 'La carpeta puede seguir siendo privada.'}</p>
        <label className="campo">Enlace de Apps Script
          <input
            value={scriptUrl}
            onChange={(e) => setScriptUrl(e.target.value)}
            disabled={!editable}
            placeholder="https://script.google.com/macros/s/…/exec"
            autoComplete="off"
            aria-describedby="ayuda-script"
          />
        </label>
        <p id="ayuda-script" className="nota">{scriptUrl && !urlValida ? 'Debe empezar con https://script.google.com/macros/s/ y terminar en /exec.' : 'Es el puente que lee la carpeta. Solo se pone una vez.'}</p>
        <div className="acciones">
          {editable && (
            <button type="submit" className="boton principal" disabled={!carpetaId || !urlValida || ocupado !== null}>
              {ocupado === 'guardar' ? 'Guardando…' : 'Guardar y conectar'}
            </button>
          )}
          {config && (
            <button type="button" className="boton" onClick={() => sincronizar()} disabled={ocupado !== null}>
              <Icono nombre="sincronizar" />{ocupado === 'sincronizar' ? 'Buscando fotos…' : 'Buscar fotos nuevas'}
            </button>
          )}
        </div>
        {ejemplo && <p className="nota">En el ejemplo no se puede conectar Drive.</p>}
        {!ejemplo && !admin && <p className="nota">Solo quien administra el clóset puede cambiar estos enlaces.</p>}
      </form>

      <div className="panel">
        <h2>{ejemplo ? 'Ejemplo' : 'Tu cuenta'}</h2>
        <p>{ejemplo ? 'Estás viendo prendas inventadas. Nada de lo que hagas se guarda.' : correo}</p>
        <button type="button" className="boton" onClick={alSalir}>{ejemplo ? 'Salir del ejemplo' : 'Cerrar sesión'}</button>
      </div>
    </section>
  )
}
