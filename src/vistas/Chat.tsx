import { useEffect, useRef, useState, type Dispatch, type FormEvent, type SetStateAction } from 'react'
import { CHARLA_VACIA, climaDelPlan, cuando, ideas, responder, vistasDe, type Charla, type Mensaje, type Respuesta } from '../chat'
import { ANIMOS, conAnimo, filtrar, NOMBRE_TIPO, PLAN_VACIO, type Plan } from '../conversacion'
import { useContexto, useEntorno } from '../entorno'
import { escena } from '../escena'
import { hoy } from '../fechas'
import { Carrusel } from '../partes/Carrusel'
import { citaNueva } from '../partes/EditorCita'
import { Icono } from '../partes/Icono'
import { BotonProbar } from '../partes/Probador'
import { Tablero } from '../partes/Tablero'
import { useCambio } from '../partes/usoCambio'
import type { Sugerencia } from '../recomendar'
import { CLIMAS, OCASIONES } from '../tipos'

/** Planes que conviene ver como ocasión especial en el calendario. */
const ESPECIALES = ['Boda', 'Graduación', 'Bautizo', 'XV años', 'Evento', 'Año Nuevo', 'Navidad', 'Concierto', 'Fiesta', 'Aniversario']

const mensaje = (de: Mensaje['de'], texto: string, extra: Partial<Mensaje> = {}): Mensaje => ({ id: crypto.randomUUID(), de, texto, ...extra })

/** Una razón que no se repita entre las opciones, si la hay. */
const razonPropia = (looks: Sugerencia[], n: number) => {
  const otras = looks.flatMap((l, k) => (k === n ? [] : l.razones))
  return [...looks[n].razones].reverse().find((r) => !otras.includes(r)) ?? looks[n].razones.at(-1)
}

export function Chat({ charla, setCharla, pendiente, alTomarPendiente, alArmar }: {
  charla: Charla
  setCharla: Dispatch<SetStateAction<Charla>>
  /** Mensaje escrito en Inicio que falta contestar. */
  pendiente: string
  alTomarPendiente: () => void
  alArmar: (ids: string[]) => void
}) {
  const { closet, tiempo, hacer } = useEntorno()
  const contexto = useContexto()
  const [texto, setTexto] = useState('')
  const fin = useRef<HTMLDivElement>(null)
  const tomado = useRef('')
  const { mensajes, plan, escribiendo } = charla

  function contestar(r: Respuesta, previos: Mensaje[]) {
    setCharla((c) => ({ ...c, plan: r.plan, mensajes: previos, escribiendo: true }))
    // Una pausa breve para que se note qué mensaje se está contestando.
    window.setTimeout(() => setCharla((c) => ({
      ...c,
      escribiendo: false,
      vistas: [...c.vistas, ...vistasDe(r.looks)],
      mensajes: [...c.mensajes, mensaje('app', r.texto, { looks: r.looks, chips: r.chips, plan: r.plan })],
    })), 700)
  }

  function enviar(escrito: string) {
    const limpio = escrito.trim()
    if (!limpio || escribiendo) return
    setTexto('')
    const previos = [...mensajes, mensaje('ella', limpio)]
    const r = responder(limpio, charla, closet.prendas, tiempo, contexto)
    if (r.elegir === undefined) return contestar(r, previos)
    const ultimo = [...mensajes].reverse().find((m) => m.looks?.length)
    const look = ultimo?.looks?.[r.elegir - 1]
    if (look && ultimo?.plan) return elegir(look, ultimo.plan, previos)
    contestar({ plan, texto: ultimo ? `Solo te enseñé ${ultimo.looks!.length}. ¿Cuál te gustó?` : 'Todavía no te enseño ideas. Cuéntame primero el plan.' }, previos)
  }

  async function elegir(look: Sugerencia, p: Plan, previos = mensajes) {
    const dia = p.dia ?? hoy()
    const titulo = p.titulo ?? ''
    // Si el plan ya estaba en el calendario se actualiza en vez de duplicarse.
    const previa = closet.citas.find((c) => c.fecha === dia && !c.usado && (titulo ? c.titulo === titulo : !c.titulo && c.ocasion === (p.ocasion ?? 'casual')))
    const cita = { ...(previa ?? citaNueva(dia, { titulo, ocasion: p.ocasion ?? 'casual', especial: ESPECIALES.includes(titulo) })), prendaIds: look.prendas.map((x) => x.id) }
    if (await hacer(() => closet.guardarCitas([cita]), 'Guardado en el calendario')) {
      contestar({ plan: PLAN_VACIO, texto: `Buena elección. Ya está en tu calendario para ${cuando(dia)}. ${p.titulo === 'Funeral' ? 'Te mando un abrazo.' : p.animo === 'triste' ? 'Ojalá el día mejore.' : p.animo === 'nerviosa' ? 'Vas a estar muy bien.' : 'Que te vaya muy bien.'} ¿Vemos otro día?`, chips: ['¿Qué me pongo mañana?', 'Otro plan'] }, previos)
    }
  }

  /** Quitar una condición vuelve a buscar sin ella. */
  function ajustar(cambios: Partial<Plan>, dicho: string) {
    if (escribiendo) return
    contestar(ideas({ ...plan, ...cambios }, charla, closet.prendas, tiempo, contexto), [...mensajes, mensaje('ella', dicho)])
  }

  useEffect(() => {
    if (!pendiente || tomado.current === pendiente) return
    tomado.current = pendiente
    alTomarPendiente()
    enviar(pendiente)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendiente])

  useEffect(() => {
    if (mensajes.length < 2) return
    // Con ideas nuevas se muestra la respuesta desde el principio, no el final.
    const ultimos = document.querySelectorAll('.mensaje')
    if (mensajes.at(-1)!.looks) ultimos[ultimos.length - 2].scrollIntoView({ block: 'start' })
    else fin.current?.scrollIntoView({ block: 'end' })
  }, [mensajes.length, escribiendo])

  const clima = climaDelPlan(plan, tiempo)
  const entendido: [string, (() => void) | null][] = [
    ...(plan.titulo || plan.ocasion ? [[plan.titulo ?? OCASIONES[plan.ocasion!], null] as [string, null]] : []),
    ...(plan.dia ? [[cuando(plan.dia).replace(/^el /, ''), null] as [string, null]] : []),
    ...(plan.noche ? [['De noche', () => ajustar({ noche: false }, 'No es de noche')] as [string, () => void]] : []),
    ...(plan.clima ? [[CLIMAS[plan.clima], () => ajustar({ clima: undefined }, 'Usa el clima del pronóstico')] as [string, () => void]] : clima ? [[CLIMAS[clima], null] as [string, null]] : []),
    ...(plan.animo ? [[ANIMOS[plan.animo].nombre, () => ajustar({ animo: undefined }, 'No tomes en cuenta mi ánimo')] as [string, () => void]] : []),
    ...(plan.comodo ? [['Cómodo', () => ajustar({ comodo: false }, 'No importa si no es cómodo')] as [string, () => void]] : []),
    ...plan.quiere.map((c): [string, () => void] => [`Con ${c}`, () => ajustar({ quiere: plan.quiere.filter((x) => x !== c) }, `Ya no tiene que llevar ${c}`)]),
    ...plan.evitar.map((c): [string, () => void] => [`Sin ${c}`, () => ajustar({ evitar: plan.evitar.filter((x) => x !== c) }, `Sí puede llevar ${c}`)]),
    ...plan.con.map((x): [string, () => void] => [`Con ${NOMBRE_TIPO[x]}`, () => ajustar({ con: plan.con.filter((y) => y !== x) }, `No tiene que llevar ${NOMBRE_TIPO[x]}`)]),
    ...plan.sin.map((x): [string, () => void] => [`Sin ${NOMBRE_TIPO[x]}`, () => ajustar({ sin: plan.sin.filter((y) => y !== x) }, `Sí puede llevar ${NOMBRE_TIPO[x]}`)]),
    ...plan.fijas.flatMap((id): [string, () => void][] => {
      const p = closet.prendas.find((x) => x.id === id)
      return p ? [[p.nombre, () => ajustar({ fijas: plan.fijas.filter((x) => x !== id) }, `Ya no uses: ${p.nombre}`)]] : []
    }),
  ]
  const conPlan = plan.animo || plan.titulo || plan.ocasion || plan.dia

  return (
    <section className="chat">
      <header className="encabezado">
        <h1>Cuéntame tu plan</h1>
        {mensajes.length > 1 && <button type="button" className="enlace" onClick={() => setCharla(CHARLA_VACIA)}>Empezar de nuevo</button>}
      </header>
      <div className="chat-hilo" role="log" aria-label="Conversación">
        {mensajes.map((m, i) => (
          <div key={m.id} className="mensaje" data-de={m.de}>
            <p>{m.texto}</p>
            {m.looks && m.plan && (
              <>
                <Carrusel etiqueta="Ideas para tu plan" clase="looks">
                  {m.looks.map((l, n) => (
                    <LookChat
                      key={n}
                      numero={n + 1}
                      look={l}
                      razon={razonPropia(m.looks!, n)}
                      plan={m.plan!}
                      ocupado={escribiendo}
                      alCambiar={(nuevo) => setCharla((c) => ({ ...c, mensajes: c.mensajes.map((x) => (x.id === m.id ? { ...x, looks: x.looks!.map((y, k) => (k === n ? nuevo : y)) } : x)) }))}
                      alElegir={(elegido) => elegir(elegido, m.plan!, [...mensajes, mensaje('ella', `Me gusta la opción ${n + 1}`)])}
                      alArmar={alArmar}
                    />
                  ))}
                </Carrusel>
                <p className="nota">Toca una prenda para cambiarla por otra.</p>
              </>
            )}
            {i === mensajes.length - 1 && !escribiendo && m.chips && (
              <div className="opciones">
                {m.chips.map((c) => <button key={c} type="button" className="chip" onClick={() => enviar(c)}>{c}</button>)}
              </div>
            )}
          </div>
        ))}
        {escribiendo && <div className="mensaje escribiendo" data-de="app" aria-label="Buscando en tu clóset"><p><span /><span /><span /></p></div>}
      </div>
      <form className="chat-pie" onSubmit={(e: FormEvent) => { e.preventDefault(); enviar(texto) }}>
        {conPlan && (
          <ul className="entendido" aria-label="Lo que tomo en cuenta">
            {entendido.map(([nombre, quitar]) => (
              <li key={nombre}>{quitar
                ? <button type="button" onClick={quitar} aria-label={`Quitar: ${nombre}`}>{nombre}<Icono nombre="cerrar" /></button>
                : <span>{nombre}</span>}</li>
            ))}
          </ul>
        )}
        <div className="chat-caja">
          <input value={texto} onChange={(e) => setTexto(e.target.value)} aria-label="Escribe tu plan" placeholder="Escríbeme lo que quieras…" maxLength={300} autoComplete="off" enterKeyHint="send" />
          <button type="submit" className="boton-icono" disabled={!texto.trim() || escribiendo} aria-label="Enviar"><Icono nombre="enviar" /></button>
        </div>
      </form>
      <div ref={fin} className="chat-fin" />
    </section>
  )
}

function LookChat({ numero, look, razon, plan, ocupado, alCambiar, alElegir, alArmar }: {
  numero: number
  look: Sugerencia
  razon?: string
  plan: Plan
  ocupado: boolean
  alCambiar: (l: Sugerencia) => void
  alElegir: (l: Sugerencia) => void
  alArmar: (ids: string[]) => void
}) {
  const { closet, tiempo } = useEntorno()
  // El cambio respeta lo que pidió: colores, tipos y clima.
  const opciones = [...new Set([...look.prendas, ...filtrar(closet.prendas, conAnimo(plan)).prendas])]
  const cambiar = useCambio(look, alCambiar, { ...plan, clima: climaDelPlan(plan, tiempo) }, opciones)
  return (
    <article className="look" aria-label={`Opción ${numero}`}>
      <div className="vitrina escena viva" style={escena(look.prendas)}><Tablero prendas={look.prendas} alQuitar={cambiar} accion="Cambiar" /></div>
      <p>{razon}</p>
      <div className="acciones">
        <button type="button" className="boton principal" disabled={ocupado} onClick={() => alElegir(look)}>Elegir</button>
        <BotonProbar prendas={look.prendas} />
        <button type="button" className="enlace" onClick={() => alArmar(look.prendas.map((p) => p.id))}>Editar</button>
      </div>
    </article>
  )
}
