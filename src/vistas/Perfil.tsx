import { useState, type FormEvent } from 'react'
import { buscarCiudades } from '../clima'
import { esUrlScript, leerCarpetaId } from '../drive'
import { Icono } from '../partes/Icono'
import { useEntorno } from '../entorno'
import { tallasOrientativas } from '../tallas'
import { NOMBRE_CATEGORIA, type Ciudad, type Perfil as Datos } from '../tipos'
import { esEjemplo } from '../useCloset'

export function Perfil({ admin, ejemplo, correo, alSalir }: { admin: boolean; ejemplo: boolean; correo: string; alSalir: () => void }) {
  const { closet, avisar, hacer } = useEntorno()
  const { config } = closet
  const [carpeta, setCarpeta] = useState(config?.carpetaId ?? '')
  const [scriptUrl, setScriptUrl] = useState(config?.scriptUrl ?? '')
  const [ocupado, setOcupado] = useState<'guardar' | 'sincronizar' | null>(null)
  const carpetaId = leerCarpetaId(carpeta)
  const urlValida = esUrlScript(scriptUrl.trim())
  // Sin carpeta también sirve: el script lee los enlaces de tiendas.
  const puedeGuardar = urlValida && (carpetaId !== null || !carpeta.trim())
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
    if (!puedeGuardar) return
    const nueva = { carpetaId: carpetaId ?? '', scriptUrl: scriptUrl.trim() }
    setOcupado('guardar')
    try {
      await closet.guardarConfig(nueva)
    } catch {
      avisar('No se pudieron guardar los ajustes. Inténtalo de nuevo.')
      setOcupado(null)
      return
    }
    if (nueva.carpetaId) return sincronizar(nueva)
    avisar('Guardado. Ya puedes agregar prendas desde su enlace.')
    setOcupado(null)
  }

  return (
    <section className="ajustes">
      <header className="encabezado"><h1>Perfil</h1></header>
      <Medidas />
      <Uso />
      <ClimaCiudad />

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
        <p id="ayuda-carpeta" className="nota">{carpeta && !carpetaId ? 'Ese no parece el enlace de una carpeta. Ábrela en Drive y copia la dirección.' : 'La carpeta puede seguir siendo privada. Puedes dejarla vacía y ponerla después.'}</p>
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
        <p id="ayuda-script" className="nota">{scriptUrl && !urlValida ? 'Debe empezar con https://script.google.com/macros/s/ y terminar en /exec.' : 'Es el puente que lee la carpeta y los enlaces de tiendas. Solo se pone una vez.'}</p>
        <div className="acciones">
          {editable && (
            <button type="submit" className="boton principal" disabled={!puedeGuardar || ocupado !== null}>
              {ocupado === 'guardar' ? 'Guardando…' : 'Guardar y conectar'}
            </button>
          )}
          {config?.carpetaId && (
            <button type="button" className="boton" onClick={() => sincronizar()} disabled={ocupado !== null}>
              <Icono nombre="sincronizar" />{ocupado === 'sincronizar' ? 'Buscando fotos…' : 'Buscar fotos nuevas'}
            </button>
          )}
        </div>
        {ejemplo && <p className="nota">En el ejemplo no se puede conectar Drive.</p>}
        {!ejemplo && !admin && <p className="nota">Solo quien administra el clóset puede cambiar estos enlaces.</p>}
      </form>

      {!ejemplo && closet.prendas.some((p) => esEjemplo(p.id)) && (
        <div className="panel">
          <h2>Prendas de ejemplo</h2>
          <p>Cuando ya tengas tus fotos puedes quitarlas. También se quitan los outfits y días hechos solo con ellas; tus ocasiones con nombre se conservan.</p>
          <button type="button" className="boton" onClick={() => hacer(closet.quitarEjemplos, 'Se quitaron las prendas de ejemplo')}>Quitar ejemplos</button>
        </div>
      )}

      <div className="panel">
        <h2>{ejemplo ? 'Ejemplo' : 'Tu cuenta'}</h2>
        <p>{ejemplo ? 'Estás viendo prendas inventadas. Nada de lo que hagas se guarda.' : correo}</p>
        <button type="button" className="boton" onClick={alSalir}>{ejemplo ? 'Salir del ejemplo' : 'Cerrar sesión'}</button>
      </div>
    </section>
  )
}

const CAMPOS = [['busto', 'Busto (cm)'], ['cintura', 'Cintura (cm)'], ['cadera', 'Cadera (cm)'], ['estatura', 'Estatura (cm)']] as const
const TALLAS = [['tallaArriba', 'Arriba', 'arriba'], ['tallaAbajo', 'Abajo', 'abajo'], ['tallaVestido', 'Vestido', 'vestido'], ['tallaCalzado', 'Calzado', null]] as const

function Medidas() {
  const { closet, hacer } = useEntorno()
  const [p, setP] = useState<Datos>(closet.perfil)
  const [ocupado, setOcupado] = useState(false)
  const poner = (cambios: Partial<Datos>) => setP((previo) => ({ ...previo, ...cambios }))
  const guia = tallasOrientativas(p)

  async function guardar(e: FormEvent) {
    e.preventDefault()
    setOcupado(true)
    // La ciudad se guarda aparte: aquí se respeta la que esté vigente.
    await hacer(() => closet.guardarPerfil({ ...p, ciudad: closet.perfil.ciudad }), 'Medidas guardadas')
    setOcupado(false)
  }

  return (
    <form className="panel formulario" onSubmit={guardar}>
      <h2>Medidas y tallas</h2>
      <p className="nota">Solo las ven las personas con acceso a este clóset.</p>
      <div className="cuarteto">
        {CAMPOS.map(([clave, nombre]) => (
          <label key={clave} className="campo">{nombre}
            <input
              type="number" inputMode="decimal" min={30} max={250} step="any"
              value={p[clave] ?? ''}
              onChange={(e) => poner({ [clave]: e.target.value === '' ? null : e.target.valueAsNumber })}
            />
          </label>
        ))}
      </div>
      <div className="cuarteto">
        {TALLAS.map(([clave, nombre, tipo]) => (
          <label key={clave} className="campo">{nombre}
            <input value={p[clave]} onChange={(e) => poner({ [clave]: e.target.value })} maxLength={12} placeholder={tipo && guia[tipo] ? `Aprox. ${guia[tipo]}` : 'Talla'} autoComplete="off" />
          </label>
        ))}
      </div>
      <p className="nota">La talla aproximada sale de una tabla general; cada marca cambia. Si escribes la tuya, las sugerencias prefieren las prendas de esa talla.</p>
      <label className="interruptor">
        <input type="checkbox" checked={p.usarMedidas} onChange={(e) => poner({ usarMedidas: e.target.checked })} />
        Usar las medidas en las sugerencias
      </label>
      <div className="acciones">
        <button type="submit" className="boton principal" disabled={ocupado}>{ocupado ? 'Guardando…' : 'Guardar medidas'}</button>
      </div>
    </form>
  )
}

function Uso() {
  const { closet } = useEntorno()
  const conUso = closet.prendas.filter((p) => closet.usos.has(p.id))
  const veces = (id: string) => closet.usos.get(id)?.veces ?? 0
  const top = [...conUso].sort((a, b) => veces(b.id) - veces(a.id)).slice(0, 5)
  if (closet.prendas.length === 0) return null
  return (
    <div className="panel">
      <h2>Cómo usas tu clóset</h2>
      {top.length === 0 ? <p>Marca “Me lo puse” en tus outfits y aquí verás qué usas más.</p> : (
        <>
          <p>Has usado {conUso.length} de {closet.prendas.length} prendas.</p>
          <ol className="top">
            {top.map((p) => <li key={p.id}><span>{p.nombre}<small>{NOMBRE_CATEGORIA[p.categoria]}</small></span><span>{veces(p.id) === 1 ? '1 vez' : `${veces(p.id)} veces`}</span></li>)}
          </ol>
        </>
      )}
    </div>
  )
}

function ClimaCiudad() {
  const { closet, avisar, hacer } = useEntorno()
  const { ciudad } = closet.perfil
  const [texto, setTexto] = useState('')
  const [opciones, setOpciones] = useState<(Ciudad & { detalle: string })[]>([])
  const guardar = async (nueva: Ciudad | null, exito: string) => {
    if (await hacer(() => closet.guardarPerfil({ ...closet.perfil, ciudad: nueva }), exito)) { setOpciones([]); setTexto('') }
  }

  async function buscar(e: FormEvent) {
    e.preventDefault()
    try {
      const lista = await buscarCiudades(texto.trim())
      setOpciones(lista)
      if (lista.length === 0) avisar('No encontré esa ciudad. Prueba con otro nombre.')
    } catch {
      avisar('El servicio de clima no respondió. Inténtalo más tarde.')
    }
  }

  return (
    <form className="panel formulario" onSubmit={buscar}>
      <h2>Clima</h2>
      <p>{ciudad ? `Las sugerencias usan el clima de ${ciudad.nombre}.` : 'Elige una ciudad y las sugerencias tomarán en cuenta la temperatura.'}</p>
      <div className="par con-boton">
        <input aria-label="Ciudad" className="suelto" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Nombre de la ciudad" maxLength={60} autoComplete="off" />
        <button type="submit" className="boton" disabled={texto.trim().length < 2}>Buscar</button>
      </div>
      {opciones.length > 0 && (
        <ul className="lista">
          {opciones.map(({ detalle, ...c }) => (
            <li key={`${c.lat},${c.lon},${detalle}`}><button type="button" onClick={() => guardar(c, `Clima de ${c.nombre} activado`)}><strong>{c.nombre}</strong><span>{detalle}</span></button></li>
          ))}
        </ul>
      )}
      {ciudad && <div className="acciones"><button type="button" className="enlace" onClick={() => guardar(null, 'Clima desactivado')}>Dejar de usar el clima</button></div>}
      <p className="nota">Se consulta en Open-Meteo solo con la ciudad, sin tu ubicación exacta.</p>
    </form>
  )
}
