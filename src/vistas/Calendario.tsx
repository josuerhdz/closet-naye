import { useState } from 'react'
import { cielo, consejo, ICONO_CIELO } from '../clima'
import { useContexto, useEntorno } from '../entorno'
import { aFecha, diaCorto, diaLargo, diasDelMes, hoy, mesLargo, moverMes, sumarDias } from '../fechas'
import { Dialogo } from '../partes/Dialogo'
import { citaNueva, EditorCita } from '../partes/EditorCita'
import { Icono } from '../partes/Icono'
import { TarjetaCita } from '../partes/TarjetaCita'
import { claveOutfit, recomendar } from '../recomendar'
import { claves, OCASIONES, type Cita, type Ocasion } from '../tipos'

const DIAS = [['L', 'lunes'], ['M', 'martes'], ['M', 'miércoles'], ['J', 'jueves'], ['V', 'viernes'], ['S', 'sábado'], ['D', 'domingo']]

export function Calendario({ dia, setDia }: { dia: string; setDia: (d: string) => void }) {
  const { closet, tiempo } = useEntorno()
  const [mes, setMes] = useState(dia)
  const [nueva, setNueva] = useState<Cita | null>(null)
  const [planeando, setPlaneando] = useState(false)
  const actual = hoy()
  const porDia = new Map<string, Cita[]>()
  for (const c of closet.citas) porDia.set(c.fecha, [...(porDia.get(c.fecha) ?? []), c])
  const delDia = porDia.get(dia) ?? []
  const clima = tiempo.get(dia)
  const elegir = (d: string) => { setDia(d); setMes(d) }

  return (
    <section>
      <header className="encabezado">
        <h1>Calendario</h1>
        <button type="button" className="boton" onClick={() => setPlaneando(true)}><Icono nombre="sugerir" />Planear semana</button>
      </header>
      {tiempo.size > 0 ? (
        <div className="pronostico">
          <h2 id="t-pronostico">Clima de los próximos días</h2>
          <ul aria-labelledby="t-pronostico">
            {[...tiempo].filter(([d]) => d >= actual).map(([d, t]) => {
              const plan = porDia.get(d)
              return (
                <li key={d}>
                  <button type="button" data-cielo={cielo(t)} aria-pressed={d === dia} onClick={() => elegir(d)}
                    aria-label={`${diaLargo(d)}: ${t.min}° a ${t.max}°, lluvia ${t.lluvia}%${plan ? ', con plan' : ''}`}>
                    <span>{d === actual ? 'Hoy' : diaCorto(d).replace(/ de .*/, '')}</span>
                    <Icono nombre={ICONO_CIELO[cielo(t)!]} />
                    <strong>{t.max}° <small>{t.min}°</small></strong>
                    <small>Lluvia {t.lluvia}%</small>
                    <em>{plan ? 'Con plan' : 'Libre'}</em>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      ) : !closet.perfil.ciudad && <p className="nota"><a href="#perfil">Elige tu ciudad</a> para ver el clima de los próximos días.</p>}
      <div className="calendario">
        <div className="panel mes">
          <div className="mes-titulo">
            <button type="button" className="boton-icono" onClick={() => setMes(moverMes(mes, -1))} aria-label="Mes anterior"><Icono nombre="antes" /></button>
            <h2 aria-live="polite">{mesLargo(mes)}</h2>
            <button type="button" className="boton-icono" onClick={() => setMes(moverMes(mes, 1))} aria-label="Mes siguiente"><Icono nombre="despues" /></button>
          </div>
          <div className="mes-dias" aria-hidden="true">{DIAS.map(([l, n]) => <span key={n}>{l}</span>)}</div>
          <div className="mes-dias">
            {diasDelMes(mes).map((d) => {
              const citas = porDia.get(d) ?? []
              const especial = citas.some((c) => c.especial)
              return (
                <button
                  key={d}
                  type="button"
                  className="dia"
                  data-fuera={d.slice(0, 7) !== mes.slice(0, 7) || undefined}
                  data-marca={especial ? 'especial' : citas.length ? 'plan' : undefined}
                  aria-pressed={d === dia}
                  aria-current={d === actual ? 'date' : undefined}
                  aria-label={`${diaLargo(d)}${citas.length ? `: ${citas.map((c) => c.titulo || OCASIONES[c.ocasion]).join(', ')}` : ''}`}
                  onClick={() => elegir(d)}
                >
                  {aFecha(d).getDate()}
                </button>
              )
            })}
          </div>
          <p className="leyenda"><span data-marca="plan">Outfit</span><span data-marca="especial">Ocasión especial</span></p>
        </div>
        <div className="del-dia">
          <header className="encabezado">
            <div>
              <h2>{diaLargo(dia)}</h2>
              {clima ? <p>{clima.min}° a {clima.max}°, lluvia {clima.lluvia}%. {consejo(clima)}</p> : tiempo.size > 0 && dia > actual && <p className="nota">El pronóstico de este día sale unas dos semanas antes.</p>}
            </div>
            <button type="button" className="boton principal" onClick={() => setNueva(citaNueva(dia))}>Agregar</button>
          </header>
          {delDia.length === 0 ? <p className="nota">Nada programado. Agrega un outfit o una ocasión especial.</p> : delDia.map((c) => <TarjetaCita key={c.id} cita={c} />)}
        </div>
      </div>
      {nueva && <EditorCita cita={nueva} titulo="Agregar al calendario" alCerrar={() => setNueva(null)} alGuardar={(c) => elegir(c.fecha)} />}
      {planeando && <Planear alCerrar={() => setPlaneando(false)} />}
    </section>
  )
}

export function Planear({ alCerrar }: { alCerrar: () => void }) {
  const { closet, tiempo, hacer, avisar } = useEntorno()
  const contexto = useContexto()
  const [ocupado, setOcupado] = useState(false)
  const libres = Array.from({ length: 7 }, (_, i) => sumarDias(hoy(), i)).filter((d) => !closet.citas.some((c) => c.fecha === d && c.prendaIds.length > 0))
  const [plan, setPlan] = useState<Record<string, Ocasion | ''>>(() => Object.fromEntries(libres.map((d) => [d, closet.citas.find((c) => c.fecha === d)?.ocasion ?? 'casual'])))

  async function planear() {
    const nuevas: Cita[] = []
    for (const d of libres) {
      const ocasion = plan[d]
      if (!ocasion) continue
      const c = contexto(d, ocasion)
      const usadas = nuevas.flatMap((n) => n.prendaIds)
      const [s] = recomendar(closet.prendas, {
        ...c,
        ocupadas: new Set([...(c.ocupadas ?? []), ...usadas]),
        evitar: new Set([...(c.evitar ?? []), ...nuevas.map((n) => claveOutfit(n.prendaIds))]),
      })
      if (!s) break
      // Una ocasión ya anotada sin outfit se completa en vez de duplicarse.
      const pendiente = closet.citas.find((x) => x.fecha === d && x.ocasion === ocasion)
      nuevas.push({ ...(pendiente ?? citaNueva(d, { ocasion })), prendaIds: s.prendas.map((p) => p.id) })
    }
    if (nuevas.length === 0) {
      avisar('No hay suficientes prendas limpias para planear.')
      return
    }
    setOcupado(true)
    const bien = await hacer(() => closet.guardarCitas(nuevas), nuevas.length === 1 ? 'Se planeó 1 día' : `Se planearon ${nuevas.length} días`)
    setOcupado(false)
    if (bien) alCerrar()
  }

  return (
    <Dialogo titulo="Planear semana" alCerrar={alCerrar}>
      {libres.length === 0 ? <p>Los próximos 7 días ya tienen outfit.</p> : (
        <>
          <p>Elige qué harás cada día. Se repiten las menos prendas posibles y después puedes cambiar cualquiera.</p>
          <ul className="plan">
            {libres.map((d) => (
              <li key={d}>
                <label>
                  <span>{diaCorto(d)}{tiempo.has(d) && <small> {tiempo.get(d)!.min}° a {tiempo.get(d)!.max}°</small>}</span>
                  <select value={plan[d]} onChange={(e) => setPlan({ ...plan, [d]: e.target.value as Ocasion | '' })}>
                    <option value="">Saltar</option>
                    {claves(OCASIONES).map((o) => <option key={o} value={o}>{OCASIONES[o]}</option>)}
                  </select>
                </label>
              </li>
            ))}
          </ul>
          <div className="acciones">
            <button type="button" className="boton principal" disabled={ocupado || libres.every((d) => !plan[d])} onClick={planear}>{ocupado ? 'Planeando…' : 'Crear plan'}</button>
          </div>
        </>
      )}
    </Dialogo>
  )
}
