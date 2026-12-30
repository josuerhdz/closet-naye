import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { EntornoCtx, usePronostico, type Entorno } from './entorno'
import { hoy } from './fechas'
import { ScriptUrl } from './partes/Foto'
import { Icono } from './partes/Icono'
import type { Prenda } from './tipos'
import type { Closet as Datos } from './useCloset'
import { useClosetEjemplo, useClosetReal } from './useCloset'
import { Armar, BORRADOR_VACIO, ponerPrenda, type Borrador } from './vistas/Armar'
import { Calendario } from './vistas/Calendario'
import { Closet, type Estado } from './vistas/Closet'
import { Hoy } from './vistas/Hoy'
import { Outfits } from './vistas/Outfits'
import { Perfil } from './vistas/Perfil'

const MENU = { hoy: 'Inicio', closet: 'Clóset', armar: 'Armar', calendario: 'Calendario', perfil: 'Perfil' } as const
type Vista = keyof typeof MENU | 'outfits'

const leerVista = (): Vista => {
  const v = location.hash.slice(1)
  return v in MENU || v === 'outfits' ? (v as Vista) : 'hoy'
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
  const [estado, setEstado] = useState<Estado>('todas')
  const [dia, setDia] = useState(hoy)
  const [aviso, setAviso] = useState('')
  const reloj = useRef(0)
  const tiempo = usePronostico(closet.perfil.ciudad)

  useEffect(() => {
    const cambiar = () => { setVista(leerVista()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', cambiar)
    return () => { window.removeEventListener('hashchange', cambiar); clearTimeout(reloj.current) }
  }, [])

  const avisar = useCallback((texto: string) => {
    clearTimeout(reloj.current)
    setAviso(texto)
    reloj.current = window.setTimeout(() => setAviso(''), 5000)
  }, [])

  const hacer = useCallback(async (tarea: () => Promise<unknown>, exito: string) => {
    try {
      await tarea()
      avisar(exito)
      return true
    } catch (error) {
      console.error(error)
      avisar('No se pudo guardar. Revisa tu conexión e inténtalo de nuevo.')
      return false
    }
  }, [avisar])

  const entorno = useMemo<Entorno>(() => ({ closet, tiempo, avisar, hacer }), [closet, tiempo, avisar, hacer])
  const usar = (p: Prenda) => {
    setBorrador(ponerPrenda(BORRADOR_VACIO, p, closet.prendas))
    irA('armar')
  }
  const menuActual = vista === 'outfits' ? 'closet' : vista

  return (
    <EntornoCtx value={entorno}>
      <ScriptUrl value={closet.config?.scriptUrl ?? null}>
        <div className="programa">
          <a className="marca" href="#hoy">Closet Naye</a>
          <nav className="menu" aria-label="Principal">
            {(Object.keys(MENU) as (keyof typeof MENU)[]).map((v) => (
              <a key={v} href={`#${v}`} aria-current={menuActual === v ? 'page' : undefined}>
                <Icono nombre={v} /><span>{MENU[v]}</span>
              </a>
            ))}
          </nav>
          <main className="contenido" data-vista={vista}>
            {ejemplo && (
              <p className="cinta">Demostración: nada se guarda. <button type="button" className="enlace" onClick={alSalir}>Salir</button></p>
            )}
            {closet.error ? (
              <section className="vacio" role="alert">
                <h1>No se pudo abrir el clóset</h1>
                <p>Revisa tu conexión y recarga la página.</p>
                <button type="button" className="boton principal" onClick={() => location.reload()}>Recargar</button>
              </section>
            ) : closet.cargando ? (
              <Esqueleto />
            ) : vista === 'calendario' ? (
              <Calendario dia={dia} setDia={setDia} />
            ) : vista === 'armar' ? (
              <Armar borrador={borrador} setBorrador={setBorrador} alGuardar={() => irA('outfits')} />
            ) : vista === 'perfil' ? (
              <Perfil admin={admin} ejemplo={ejemplo} correo={correo} alSalir={alSalir} />
            ) : vista === 'closet' || vista === 'outfits' || closet.prendas.length === 0 ? (
              <>
                {closet.prendas.length > 0 && (
                  <header className="encabezado">
                    <h1>Clóset</h1>
                    <nav className="pestanas" aria-label="Clóset">
                      <a href="#closet" aria-current={vista !== 'outfits' ? 'page' : undefined}>Prendas ({closet.prendas.length})</a>
                      <a href="#outfits" aria-current={vista === 'outfits' ? 'page' : undefined}>Outfits ({closet.outfits.length})</a>
                    </nav>
                  </header>
                )}
                {vista === 'outfits' && closet.prendas.length > 0 ? (
                  <Outfits
                    alArmar={() => irA('armar')}
                    alEditar={(o) => { setBorrador({ id: o.id, nombre: o.nombre, prendaIds: o.prendaIds, fijas: o.prendaIds }); irA('armar') }}
                  />
                ) : (
                  <Closet alUsar={usar} alVerEjemplo={alVerEjemplo} alConfigurar={() => irA('perfil')} estado={estado} setEstado={setEstado} />
                )}
              </>
            ) : (
              <Hoy
                alUsar={usar}
                alArmar={(prendaIds) => { setBorrador({ ...BORRADOR_VACIO, prendaIds }); irA('armar') }}
                alVerCloset={(e) => { setEstado(e); irA('closet') }}
                alVerDia={(d) => { setDia(d); irA('calendario') }}
                alPerfil={() => irA('perfil')}
              />
            )}
          </main>
          <div className="aviso" role="status">{aviso && <span>{aviso}</span>}</div>
        </div>
      </ScriptUrl>
    </EntornoCtx>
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
