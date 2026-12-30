import { useMemo, useState } from 'react'
import type { Pronostico } from '../clima'
import { useContexto, useEntorno } from '../entorno'
import { azarDe, escena } from '../escena'
import { aFecha, diaLargo, diaSemana, diasEntre, hoy, sumarDias } from '../fechas'
import { Carrusel } from '../partes/Carrusel'
import { citaNueva, EditorCita } from '../partes/EditorCita'
import { Foto } from '../partes/Foto'
import { Icono } from '../partes/Icono'
import { INICIO_CHIPS } from '../chat'
import { AccionesLook, Look } from '../partes/Look'
import { Mezclador } from '../partes/Mezclador'
import { Tablero } from '../partes/Tablero'
import { AccionesCita } from '../partes/TarjetaCita'
import { useCambio } from '../partes/usoCambio'
import { claveOutfit, recomendar, type Sugerencia } from '../recomendar'
import { claves, OCASIONES, type Cita, type Ocasion, type Prenda } from '../tipos'
import { Planear } from './Calendario'
import type { Estado } from './Closet'

const TITULARES: Record<Ocasion, string> = {
  casual: 'Para un día casual', trabajo: 'Para ir a trabajar', cita: 'Para una cita', fiesta: 'Para salir de fiesta', formal: 'Para algo formal', deporte: 'Para moverte',
}

/** Entre semana primero el trabajo; viernes y sábado, la fiesta. */
function ocasionesDe(dia: string): Ocasion[] {
  const n = aFecha(dia).getDay()
  if (n === 0) return ['casual', 'cita', 'deporte', 'trabajo']
  if (n === 6) return ['casual', 'fiesta', 'cita', 'formal']
  return n === 5 ? ['trabajo', 'fiesta', 'cita', 'casual'] : ['trabajo', 'casual', 'cita', 'fiesta']
}

export const cielo = (c?: Pronostico) => (!c ? undefined : c.lluvia >= 40 ? 'lluvia' : c.clima)
export const ICONO_CIELO = { lluvia: 'lluvia', calor: 'hoy', templado: 'nube', frio: 'frio' } as const
const NOMBRE_CIELO = { lluvia: 'Lluvia', calor: 'Calor', templado: 'Templado', frio: 'Frío' } as const

export function Hoy({ alArmar, alUsar, alVerCloset, alVerDia, alPerfil, alContar }: {
  alArmar: (ids: string[]) => void
  alUsar: (p: Prenda) => void
  alVerCloset: (e: Estado) => void
  alVerDia: (dia: string) => void
  alPerfil: () => void
  alContar: (texto: string) => void
}) {
  const { closet, tiempo } = useEntorno()
  const contexto = useContexto()
  const dia = hoy()
  const clima = tiempo.get(dia)
  const [ocasion, setOcasion] = useState<Ocasion>('cita')
  const [vuelta, setVuelta] = useState(0)
  const buscar = (ids: string[]) => ids.flatMap((id) => closet.prendas.find((p) => p.id === id) ?? [])
  const deHoy = closet.citas.filter((c) => c.fecha === dia && c.prendaIds.length > 0)
  const especial = closet.citas.find((c) => c.especial && c.fecha > dia)
  const porLavar = closet.prendas.filter((p) => p.porLavar).length
  const olvidadas = closet.prendas.filter((p) => { const u = closet.usos.get(p.id); return !p.porLavar && (!u || diasEntre(u.ultimo, dia) > 45) }).slice(0, 12)

  // Las ideas cambian con la ropa, el clima o el día, no al guardar o programar algo.
  const ropa = closet.prendas.map((p) => `${p.id}${p.porLavar}${p.favorita}${p.ocasiones}${p.climas}${p.colores}`).join('|')
  const clave = `${ropa}/${dia}/${clima?.clima}`
  const portada = useMemo(() => {
    const vistas = new Set<string>()
    const usadas = new Set<string>()
    return ocasionesDe(dia).flatMap((o): { ocasion: Ocasion; look: Sugerencia }[] => {
      const base = contexto(dia, o)
      const [look] = recomendar(closet.prendas, { ...base, evitar: vistas, ocupadas: new Set([...(base.ocupadas ?? []), ...usadas]), azar: azarDe(dia + o) })
      if (!look) return []
      vistas.add(claveOutfit(look.prendas.map((p) => p.id)))
      look.prendas.forEach((p) => usadas.add(p.id))
      return [{ ocasion: o, look }]
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave])
  const looks = useMemo(
    () => recomendar(closet.prendas, { ...contexto(dia, ocasion), azar: azarDe(`${dia}${ocasion}${vuelta}`) }, 8),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [clave, ocasion, vuelta],
  )

  return (
    <div className="inicio">
      <header className="hoy-barra">
        <h1>{diaLargo(dia)}</h1>
        {clima ? (
          <p><Icono nombre={ICONO_CIELO[cielo(clima)!]} />{clima.min}° a {clima.max}° en {closet.perfil.ciudad?.nombre}{clima.lluvia >= 40 && `, lluvia ${clima.lluvia}%`}</p>
        ) : !closet.perfil.ciudad && <button type="button" className="enlace" onClick={alPerfil}>Activar el clima</button>}
      </header>

      {deHoy.length + portada.length > 0 ? (
        <Carrusel etiqueta="Outfits para hoy" clase="banner" puntos>
          {[
            ...deHoy.map((c) => (
              <Lamina key={c.id} titulo={c.titulo || 'Tu outfit de hoy'} prendas={buscar(c.prendaIds)} fondo={cielo(clima)} texto={c.notas || OCASIONES[c.ocasion]}>
                <AccionesCita cita={c} />
              </Lamina>
            )),
            ...portada.map(({ ocasion: o, look }) => (
              <LaminaIdea key={`${o}${claveOutfit(look.prendas.map((p) => p.id))}`} ocasion={o} look={look} fondo={cielo(clima)} alArmar={alArmar} />
            )),
          ]}
        </Carrusel>
      ) : (
        <p className="sin-resultados">Para sugerir outfits hace falta un vestido limpio, o una prenda de arriba y una de abajo.</p>
      )}

      <CuentameInicio alContar={alContar} />

      <Semana alVerDia={alVerDia} buscar={buscar} />

      <section className="bloque" aria-labelledby="t-plan">
        <header className="bloque-titulo">
          <h2 id="t-plan" className="gigante">Ideas para cada plan</h2>
          <button type="button" className="boton" onClick={() => setVuelta(vuelta + 1)}><Icono nombre="sugerir" />Otras ideas</button>
        </header>
        <div className="planes" role="group" aria-label="Elegir ocasión">
          {claves(OCASIONES).map((o) => (
            <button key={o} type="button" aria-pressed={o === ocasion} onClick={() => { setOcasion(o); setVuelta(0) }}>{OCASIONES[o]}</button>
          ))}
        </div>
        {looks.length > 0 && (
          <Carrusel key={`${ocasion}${vuelta}`} etiqueta={`Ideas: ${OCASIONES[ocasion]}`} clase="looks">
            {looks.map((l) => <Look key={claveOutfit(l.prendas.map((p) => p.id))} look={l} ocasion={ocasion} alArmar={alArmar} />)}
          </Carrusel>
        )}
      </section>

      {especial && <CuentaRegresiva cita={especial} prendas={buscar(especial.prendaIds)} alVer={() => alVerDia(especial.fecha)} />}

      <Mezclador alArmar={alArmar} />

      {olvidadas.length > 2 && (
        <section className="bloque" aria-labelledby="t-olvidadas">
          <header className="bloque-titulo">
            <h2 id="t-olvidadas" className="gigante">Dales otra vuelta</h2>
            <button type="button" className="boton" onClick={() => alVerCloset('olvidadas')}>Ver todas</button>
          </header>
          <p className="bloque-nota">No las has usado últimamente. Toca una y te armo un outfit con ella.</p>
          <Carrusel etiqueta="Prendas sin usar" clase="sueltas">
            {olvidadas.map((p) => (
              <button key={p.id} type="button" className="prenda" onClick={() => alUsar(p)}>
                <span className="prenda-marco"><Foto prenda={p} /></span>
                <span className="prenda-nombre">{p.nombre}</span>
              </button>
            ))}
          </Carrusel>
        </section>
      )}

      {porLavar > 0 && (
        <p className="lavanderia">
          {porLavar === 1 ? 'Tienes 1 prenda por lavar.' : `Tienes ${porLavar} prendas por lavar.`} No salen en las ideas hasta que estén limpias.
          <button type="button" className="enlace" onClick={() => alVerCloset('lavar')}>Ver lavandería</button>
        </p>
      )}
    </div>
  )
}

function LaminaIdea({ ocasion, look: inicial, fondo, alArmar }: { ocasion: Ocasion; look: Sugerencia; fondo?: string; alArmar: (ids: string[]) => void }) {
  const [look, setLook] = useState(inicial)
  const cambiar = useCambio(look, setLook, { ocasion })
  return (
    <Lamina titulo={TITULARES[ocasion]} prendas={look.prendas} fondo={fondo} texto={look.razones.slice(1).join('. ') || look.razones[0]} alCambiar={cambiar}>
      <AccionesLook look={look} ocasion={ocasion} />
      <button type="button" className="enlace" onClick={() => alArmar(look.prendas.map((p) => p.id))}>Editar</button>
    </Lamina>
  )
}

function CuentameInicio({ alContar }: { alContar: (texto: string) => void }) {
  const [texto, setTexto] = useState('')
  return (
    <section className="bloque cuentame" aria-labelledby="t-cuentame">
      <h2 id="t-cuentame" className="gigante">¿Qué plan tienes?</h2>
      <form className="chat-caja" onSubmit={(e) => { e.preventDefault(); if (texto.trim()) alContar(texto) }}>
        <input value={texto} onChange={(e) => setTexto(e.target.value)} aria-label="Cuéntame tu plan" placeholder="Voy a cenar el viernes…" maxLength={300} autoComplete="off" enterKeyHint="send" />
        <button type="submit" className="boton-icono" disabled={!texto.trim()} aria-label="Enviar"><Icono nombre="enviar" /></button>
      </form>
      <div className="opciones">{INICIO_CHIPS.map((c) => <button key={c} type="button" className="chip" onClick={() => alContar(c)}>{c}</button>)}</div>
    </section>
  )
}

function Lamina({ titulo, texto, prendas, fondo, alCambiar, children }: { titulo: string; texto?: string; prendas: Prenda[]; fondo?: string; alCambiar?: (p: Prenda) => void; children: React.ReactNode }) {
  return (
    <article className="lamina escena" style={escena(prendas)}>
      <div className="lamina-texto">
        <h2>{titulo}</h2>
        {texto && <p>{texto}</p>}
        <div className="acciones">{children}</div>
        {alCambiar && <p className="toca">Toca una prenda para cambiarla.</p>}
      </div>
      <div className="lamina-ropa" data-cielo={fondo}><div className="vitrina viva"><Tablero prendas={prendas} alQuitar={alCambiar} accion="Cambiar" /></div></div>
    </article>
  )
}

function Semana({ alVerDia, buscar }: { alVerDia: (d: string) => void; buscar: (ids: string[]) => Prenda[] }) {
  const { closet, tiempo, hacer, avisar } = useEntorno()
  const contexto = useContexto()
  const [planeando, setPlaneando] = useState(false)
  const dias = Array.from({ length: 7 }, (_, i) => sumarDias(hoy(), i))

  function sugerir(dia: string) {
    const pendiente = closet.citas.find((c) => c.fecha === dia)
    const ocasion = pendiente?.ocasion ?? ocasionesDe(dia)[0]
    const [s] = recomendar(closet.prendas, contexto(dia, ocasion))
    if (!s) return avisar('No hay suficientes prendas limpias para sugerir.')
    hacer(() => closet.guardarCitas([{ ...(pendiente ?? citaNueva(dia, { ocasion })), prendaIds: s.prendas.map((p) => p.id) }]), `${diaSemana(dia)} ya tiene outfit`)
  }

  return (
    <section className="bloque" aria-labelledby="t-semana">
      <header className="bloque-titulo">
        <h2 id="t-semana" className="gigante">Tu semana</h2>
        <button type="button" className="boton" onClick={() => setPlaneando(true)}>Planear todo</button>
      </header>
      <Carrusel etiqueta="Próximos siete días" clase="semana">
        {dias.map((d) => {
          const t = tiempo.get(d)
          const c = closet.citas.find((x) => x.fecha === d && x.prendaIds.length > 0) ?? closet.citas.find((x) => x.fecha === d)
          const prendas = c ? buscar(c.prendaIds) : []
          return (
            <article key={d} className="jornada escena" data-cielo={cielo(t)} data-vacia={prendas.length === 0 || undefined}>
              <header>
                <h3>{d === hoy() ? 'Hoy' : diaSemana(d)}</h3>
                {t && <p title={NOMBRE_CIELO[cielo(t)!]}><Icono nombre={ICONO_CIELO[cielo(t)!]} /><span className="oculto">{NOMBRE_CIELO[cielo(t)!]}, </span>{t.max}°<small>{t.min}°</small></p>}
              </header>
              {prendas.length > 0 ? (
                <button type="button" className="vitrina" onClick={() => alVerDia(d)} aria-label={`Ver ${diaLargo(d)}`}><Tablero prendas={prendas} /></button>
              ) : (
                <button type="button" className="vitrina" onClick={() => sugerir(d)} aria-label={`Sugerir outfit para ${diaLargo(d)}`}><span className="sugerir-dia"><Icono nombre="mas" />Sugerir</span></button>
              )}
              <p className="jornada-plan">{c ? c.titulo || OCASIONES[c.ocasion] : 'Libre'}</p>
            </article>
          )
        })}
      </Carrusel>
      {tiempo.size > 0 && <p className="bloque-nota">Clima de <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a></p>}
      {planeando && <Planear alCerrar={() => setPlaneando(false)} />}
    </section>
  )
}

function CuentaRegresiva({ cita, prendas, alVer }: { cita: Cita; prendas: Prenda[]; alVer: () => void }) {
  const [editando, setEditando] = useState(false)
  const n = diasEntre(hoy(), cita.fecha)
  return (
    <section className="cuenta" data-sin-outfit={prendas.length === 0 || undefined} aria-label={`Próxima ocasión: ${cita.titulo}`}>
      <p className="cuenta-numero">{n}</p>
      <div className="cuenta-texto">
        <h2>{n === 1 ? 'día' : 'días'} para {cita.titulo}</h2>
        <p>{diaLargo(cita.fecha)}{prendas.length === 0 && '. Todavía falta el outfit.'}</p>
        <div className="acciones">
          {prendas.length === 0 && <button type="button" className="boton principal" onClick={() => setEditando(true)}>Elegir outfit</button>}
          <button type="button" className="boton" onClick={alVer}>Ver en calendario</button>
        </div>
      </div>
      {prendas.length > 0 && <div className="vitrina escena" style={escena(prendas)}><Tablero prendas={prendas} /></div>}
      {editando && <EditorCita cita={cita} titulo={cita.titulo} alCerrar={() => setEditando(false)} />}
    </section>
  )
}
