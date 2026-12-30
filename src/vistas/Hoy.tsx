import { useMemo, useState } from 'react'
import { useContexto, useEntorno } from '../entorno'
import { diaCorto, diaLargo, diasEntre, faltan, hoy, sumarDias } from '../fechas'
import { citaNueva } from '../partes/EditorCita'
import { Foto } from '../partes/Foto'
import { Icono } from '../partes/Icono'
import { Tablero } from '../partes/Tablero'
import { TarjetaCita } from '../partes/TarjetaCita'
import { recomendar } from '../recomendar'
import { claves, CLIMAS, OCASIONES, type Clima, type Ocasion, type Prenda } from '../tipos'
import type { Estado } from './Closet'

export function Hoy({ alArmar, alUsar, alVerCloset, alVerDia }: {
  alArmar: (ids: string[]) => void
  alUsar: (p: Prenda) => void
  alVerCloset: (e: Estado) => void
  alVerDia: (dia: string) => void
}) {
  const { closet, tiempo, hacer } = useEntorno()
  const contexto = useContexto()
  const dia = hoy()
  const clima = tiempo.get(dia)
  const [ocasion, setOcasion] = useState<Ocasion>('casual')
  const [climaManual, setClimaManual] = useState<Clima>('templado')
  const [turno, setTurno] = useState(0)
  const [semilla, setSemilla] = useState(0)
  const deHoy = closet.citas.filter((c) => c.fecha === dia)
  const conOutfit = deHoy.some((c) => c.prendaIds.length > 0)
  const proximas = closet.citas.filter((c) => c.fecha > dia && c.fecha <= sumarDias(dia, 60)).slice(0, 4)
  const porLavar = closet.prendas.filter((p) => p.porLavar).length
  const olvidadas = closet.prendas.filter((p) => { const u = closet.usos.get(p.id); return !p.porLavar && u && diasEntre(u.ultimo, dia) > 45 }).slice(0, 4)

  const sugerencias = useMemo(() => {
    void semilla // Cada vuelta completa pide opciones nuevas.
    return conOutfit ? [] : recomendar(closet.prendas, contexto(dia, ocasion, clima?.clima ?? climaManual), 6)
  }, [closet.prendas, contexto, dia, ocasion, clima, climaManual, semilla, conOutfit])
  const s = sugerencias[turno % Math.max(1, sugerencias.length)]

  function otra() {
    if (turno + 1 >= sugerencias.length) { setTurno(0); setSemilla((n) => n + 1) } else setTurno(turno + 1)
  }

  return (
    <section>
      <header className="encabezado">
        <h1>{diaLargo(dia)}</h1>
        {clima && <p>{closet.perfil.ciudad?.nombre}: {clima.min}° a {clima.max}°{clima.lluvia >= 40 && `, lluvia ${clima.lluvia}%`}. <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a></p>}
      </header>
      <div className="hoy">
        <div className="hoy-principal">
          {deHoy.map((c) => <TarjetaCita key={c.id} cita={c} />)}
          {!conOutfit && (
            <article className="tarjeta">
              <header><h2>Sugerencia para hoy</h2></header>
              <div className="par">
                <label className="campo">Ocasión
                  <select value={ocasion} onChange={(e) => { setOcasion(e.target.value as Ocasion); setTurno(0) }}>
                    {claves(OCASIONES).map((o) => <option key={o} value={o}>{OCASIONES[o]}</option>)}
                  </select>
                </label>
                {!clima && (
                  <label className="campo">Clima
                    <select value={climaManual} onChange={(e) => { setClimaManual(e.target.value as Clima); setTurno(0) }}>
                      {claves(CLIMAS).map((o) => <option key={o} value={o}>{CLIMAS[o]}</option>)}
                    </select>
                  </label>
                )}
              </div>
              {s ? (
                <>
                  <div className="lienzo grande"><Tablero prendas={s.prendas} alQuitar={alUsar} accion="Combinar" /></div>
                  {s.razones.length > 0 && <ul className="razones">{s.razones.map((r) => <li key={r}>{r}</li>)}</ul>}
                  <div className="acciones">
                    <button type="button" className="boton principal" onClick={() => hacer(() => closet.guardarCitas([citaNueva(dia, { ocasion, prendaIds: s.prendas.map((p) => p.id) })]), 'Listo, es tu outfit de hoy')}>Usar hoy</button>
                    <button type="button" className="boton" onClick={otra}><Icono nombre="sugerir" />Otra</button>
                    <button type="button" className="enlace" onClick={() => alArmar(s.prendas.map((p) => p.id))}>Cambiar prendas</button>
                  </div>
                </>
              ) : (
                <p className="nota">Para sugerir hace falta un vestido limpio, o una prenda de arriba y una de abajo.</p>
              )}
            </article>
          )}
        </div>
        <aside className="hoy-lado">
          <div className="panel">
            <h2>Lo que sigue</h2>
            {proximas.length === 0 ? <p className="nota">No hay nada programado.</p> : (
              <ul className="lista">
                {proximas.map((c) => (
                  <li key={c.id}>
                    <button type="button" onClick={() => alVerDia(c.fecha)}>
                      <strong>{c.titulo || OCASIONES[c.ocasion]}</strong>
                      <span>{diaCorto(c.fecha)}. {faltan(c.fecha)}{c.prendaIds.length === 0 && '. Falta outfit'}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <button type="button" className="boton" onClick={() => alVerDia(dia)}>Abrir calendario</button>
          </div>
          {porLavar > 0 && (
            <div className="panel">
              <h2>Lavandería</h2>
              <p>{porLavar === 1 ? 'Hay 1 prenda por lavar.' : `Hay ${porLavar} prendas por lavar.`} No aparecen en las sugerencias.</p>
              <button type="button" className="boton" onClick={() => alVerCloset('lavar')}>Ver prendas</button>
            </div>
          )}
          {olvidadas.length > 0 && (
            <div className="panel">
              <h2>Hace tiempo que no usas</h2>
              <ul className="mini">
                {olvidadas.map((p) => (
                  <li key={p.id}><button type="button" className="prenda" onClick={() => alUsar(p)} aria-label={`Combinar ${p.nombre}`}><span className="prenda-marco"><Foto prenda={p} /></span></button></li>
                ))}
              </ul>
              <p className="nota">Toca una para combinarla.</p>
            </div>
          )}
        </aside>
      </div>
    </section>
  )
}
