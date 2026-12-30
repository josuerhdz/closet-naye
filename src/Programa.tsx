import { useCallback, useEffect, useRef, useState } from 'react'
import { ScriptUrl } from './partes/Foto'
import { Icono } from './partes/Icono'
import type { Closet as Datos } from './useCloset'
import { useClosetEjemplo, useClosetReal } from './useCloset'
import { Ajustes } from './vistas/Ajustes'
import { alternar, Armar, BORRADOR_VACIO, type Borrador } from './vistas/Armar'
import { Closet } from './vistas/Closet'
import { Outfits } from './vistas/Outfits'

const VISTAS = { closet: 'Clóset', armar: 'Armar', outfits: 'Outfits', ajustes: 'Ajustes' } as const
type Vista = keyof typeof VISTAS

const leerVista = (): Vista => {
  const v = location.hash.slice(1)
  return v in VISTAS ? (v as Vista) : 'closet'
}
const irA = (v: Vista) => { location.hash = v }

interface Props {
  admin: boolean
  correo: string
  alSalir: () => void
  alVerEjemplo?: () => void
}

export const ProgramaReal = (props: Props) => <Programa {...props} closet={useClosetReal()} />
export const ProgramaEjemplo = ({ alSalir }: Pick<Props, 'alSalir'>) => (
  <Programa closet={useClosetEjemplo()} ejemplo admin={false} correo="" alSalir={alSalir} />
)

function Programa({ closet, ejemplo = false, admin, correo, alSalir, alVerEjemplo }: Props & { closet: Datos; ejemplo?: boolean }) {
  const [vista, setVista] = useState(leerVista)
  const [borrador, setBorrador] = useState<Borrador>(BORRADOR_VACIO)
  const [aviso, setAviso] = useState('')
  const reloj = useRef(0)

  useEffect(() => {
    const cambiar = () => { setVista(leerVista()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', cambiar)
    return () => { window.removeEventListener('hashchange', cambiar); clearTimeout(reloj.current) }
  }, [])

  const avisar = useCallback((texto: string) => {
    clearTimeout(reloj.current)
    setAviso(texto)
    reloj.current = window.setTimeout(() => setAviso(''), 6000)
  }, [])

  return (
    <ScriptUrl value={closet.config?.scriptUrl ?? null}>
      <div className="programa">
        <nav className="menu" aria-label="Principal">
          <span className="marca">Closet Naye</span>
          {(Object.keys(VISTAS) as Vista[]).map((v) => (
            <a key={v} href={`#${v}`} aria-current={vista === v ? 'page' : undefined}>
              <Icono nombre={v} /><span>{VISTAS[v]}</span>
            </a>
          ))}
        </nav>
        <main className="contenido">
          {ejemplo && (
            <p className="cinta">Prendas de ejemplo: nada se guarda. <button type="button" className="enlace" onClick={alSalir}>Salir del ejemplo</button></p>
          )}
          {closet.error ? (
            <section className="vacio" role="alert">
              <h1>No se pudo abrir el clóset</h1>
              <p>Revisa tu conexión y recarga la página.</p>
              <button type="button" className="boton principal" onClick={() => location.reload()}>Recargar</button>
            </section>
          ) : closet.cargando ? (
            <Esqueleto />
          ) : vista === 'closet' ? (
            <Closet
              closet={closet}
              avisar={avisar}
              alVerEjemplo={alVerEjemplo}
              alConfigurar={() => irA('ajustes')}
              alUsar={(p) => {
                if (!borrador.prendaIds.includes(p.id)) setBorrador({ ...borrador, prendaIds: alternar(borrador.prendaIds, p, closet.prendas) })
                irA('armar')
              }}
            />
          ) : vista === 'armar' ? (
            <Armar closet={closet} borrador={borrador} setBorrador={setBorrador} avisar={avisar} alGuardar={() => irA('outfits')} />
          ) : vista === 'outfits' ? (
            <Outfits
              closet={closet}
              avisar={avisar}
              alArmar={() => irA('armar')}
              alEditar={(o) => { setBorrador({ id: o.id, nombre: o.nombre, prendaIds: o.prendaIds }); irA('armar') }}
            />
          ) : (
            <Ajustes closet={closet} admin={admin} ejemplo={ejemplo} correo={correo} avisar={avisar} alSalir={alSalir} />
          )}
        </main>
        <div className="aviso" role="status">{aviso && <span>{aviso}</span>}</div>
      </div>
    </ScriptUrl>
  )
}

function Esqueleto() {
  return (
    <section role="status" aria-label="Cargando el clóset">
      <div className="encabezado"><span className="hueso titulo" /></div>
      <div className="rejilla">{Array.from({ length: 8 }, (_, i) => <span key={i} className="hueso marco" />)}</div>
    </section>
  )
}
