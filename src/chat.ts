import { climaDe, consejo, type Pronostico } from './clima'
import { ANIMOS, conAnimo, filtrar, interpretar, NOMBRE_TIPO, PLAN_VACIO, type Animo, type Plan, type Pregunta } from './conversacion'
import { azarDe } from './escena'
import { diaCorto, diaLargo, hoy, sumarDias } from './fechas'
import { claveOutfit, recomendar, type Contexto, type Sugerencia } from './recomendar'
import { CLIMAS, OCASIONES, type Clima, type Ocasion, type Prenda } from './tipos'

export interface Mensaje {
  id: string
  de: 'ella' | 'app'
  texto: string
  looks?: Sugerencia[]
  /** El plan con el que se hicieron las ideas, para guardarlas en el día correcto. */
  plan?: Plan
  chips?: string[]
}

export interface Charla {
  mensajes: Mensaje[]
  plan: Plan
  /** Combinaciones ya mostradas, para no repetirlas. */
  vistas: string[]
  escribiendo: boolean
}

export const INICIO_CHIPS = ['No sé qué ponerme', 'Cena romántica el viernes', 'Hoy me siento cansada', '¿Cómo estará el clima?']

const hora = new Date().getHours()
const SALUDO = hora < 5 ? 'Hola' : hora < 12 ? 'Buenos días' : hora < 19 ? 'Buenas tardes' : 'Buenas noches'

export const CHARLA_VACIA: Charla = {
  mensajes: [{ id: 'inicio', de: 'app', texto: `${SALUDO}, Naye. ¿Cómo va tu día? Cuéntame qué plan tienes o cómo te sientes. Si no sabes qué ponerte, lo vemos paso a paso.`, chips: INICIO_CHIPS }],
  plan: PLAN_VACIO, vistas: [], escribiendo: false,
}

const LISTA = new Intl.ListFormat('es', { type: 'conjunction' })
const minuscula = (t: string) => t.charAt(0).toLowerCase() + t.slice(1)
export const cuando = (dia: string) => (dia === hoy() ? 'hoy' : `el ${minuscula(diaLargo(dia))}`)

export const climaDelPlan = (plan: Plan, tiempo: Map<string, Pronostico>): Clima | undefined => {
  if (plan.clima) return plan.clima
  const t = tiempo.get(plan.dia ?? hoy())
  // De noche pesa más la mínima.
  return t && (plan.noche ? climaDe(t.min, t.max) : t.clima)
}

type Contextual = (dia?: string, ocasion?: Ocasion, clima?: Clima) => Contexto

export interface Respuesta {
  texto: string
  plan: Plan
  looks?: Sugerencia[]
  chips?: string[]
  elegir?: number
}

const PREGUNTAS: Record<Exclude<Pregunta, 'guardar'>, { textos: string[]; chips: string[] }> = {
  plan: { textos: ['¿Qué vas a hacer?', '¿Para qué plan es?'], chips: ['Trabajo', 'Salgo con amigas', 'Tengo una cita', 'Una fiesta', 'Me quedo en casa', 'No tengo plan'] },
  animo: { textos: ['¿Y cómo te sientes?', '¿De qué humor andas?', '¿Con qué ánimo vas?'], chips: ['Feliz', 'Cansada', 'Coqueta', 'Segura', 'Nerviosa', 'Un poco triste', 'Tranquila'] },
  prenda: { textos: ['¿Qué se te antoja usar?', '¿Tienes ganas de algo en especial?'], chips: ['Vestido', 'Falda', 'Pantalón', 'Me da igual'] },
  queja: { textos: ['Está bien, le buscamos. ¿Qué no te convenció?', 'Sin problema. ¿Qué le cambiarías?'], chips: ['Los colores', 'Las prendas', 'Los zapatos', 'Muy formal', 'Muy casual'] },
  color: { textos: ['¿Qué color se te antoja hoy?'], chips: ['Negro', 'Blanco', 'Rosa', 'Rojo', 'Azul', 'Verde', 'Beige'] },
  zapatos: { textos: ['¿Qué zapatos prefieres?'], chips: ['Tenis', 'Botas', 'Tacones', 'Zapatos cómodos'] },
}

const REACCION_ANIMO: Record<Animo, string[]> = {
  feliz: ['Qué gusto. Eso hay que lucirlo.', 'Me encanta. Vamos a aprovechar esa energía.'],
  cansada: ['Te entiendo. Hoy manda la comodidad.', 'Entonces nada que apriete ni que estorbe.'],
  triste: ['Siento que el día esté pesado. Vamos a hacerlo fácil, con algo que te abrace.', 'Lo siento. No tienes que esforzarte hoy, yo busco y tú eliges.'],
  segura: ['Eso. Que se note cuando entres.', 'Muy bien. Vamos con algo que tenga presencia.'],
  coqueta: ['Me gusta el plan. Vamos con algo que llame la atención.', 'Perfecto, algo que te haga sentir guapa.'],
  nerviosa: ['Es normal. Con algo que te quede cómodo vas a tener una cosa menos en qué pensar.', 'Respira, la ropa la resolvemos aquí.'],
  relajada: ['Qué rico. Algo sencillo, entonces.', 'Va, sin complicarnos.'],
}
const REACCION_PLAN: Partial<Record<string, string>> = {
  Boda: 'Qué bonito, una boda.', Cita: 'Qué emoción.', Entrevista: 'Mucho éxito, te va a ir bien.', Trabajo: 'Va, algo para el trabajo.', Aniversario: 'Felicidades a los dos.',
  Fiesta: 'Qué divertido, fiesta.', Salida: 'Qué divertido.', Concierto: 'Qué padre, un concierto.', Playa: 'Qué rico, playa.', Viaje: 'Qué padre, un viaje.', Graduación: 'Felicidades, una graduación.',
  Funeral: 'Lo siento mucho.', Ejercicio: 'Bien, a moverse.', 'Día en casa': 'Qué rico, día en casa.', 'Salida casual': 'Suena bien.', 'Año Nuevo': 'Año Nuevo pide algo especial.',
}

const variar = (opciones: string[], n: number) => opciones[n % opciones.length]
const deRevisar = (charla: Charla) => [...charla.mensajes].reverse().find((m) => m.looks?.length)?.looks
const ORDINAL = ['primera', 'segunda', 'tercera']

/** Lo que falta saber, en el orden en que se platica. */
function siguiente(plan: Plan): 'plan' | 'animo' | 'prenda' | undefined {
  const falta = (q: Pregunta) => !plan.preguntadas.includes(q)
  if (!plan.ocasion && falta('plan')) return 'plan'
  if (!plan.animo && falta('animo') && plan.titulo !== 'Funeral') return 'animo'
  if (plan.guia && !plan.con.length && !plan.fijas.length && plan.ocasion !== 'deporte' && falta('prenda')) return 'prenda'
  return undefined
}

function preguntar(que: Exclude<Pregunta, 'guardar'>, plan: Plan, n: number, antes = ''): Respuesta {
  const { textos, chips } = PREGUNTAS[que]
  return { texto: `${antes} ${variar(textos, n)}`.trim(), chips, plan: { ...plan, preguntando: que, preguntadas: [...new Set([...plan.preguntadas, que])] } }
}

/** Reacciona solo a lo nuevo que dijo en este mensaje. */
function reaccion(previo: Plan, plan: Plan, n: number): string {
  const nuevoPlan = plan.titulo && plan.titulo !== previo.titulo
  const nuevoAnimo = plan.animo && plan.animo !== previo.animo
  return [
    nuevoPlan && (REACCION_PLAN[plan.titulo!] ?? `Va, ${minuscula(plan.titulo!)}.`),
    nuevoAnimo && variar(REACCION_ANIMO[plan.animo!], n),
  ].filter(Boolean).join(' ')
}

export function responder(texto: string, charla: Charla, closet: Prenda[], tiempo: Map<string, Pronostico>, contexto: Contextual): Respuesta {
  const previo = charla.plan
  const { plan, accion } = interpretar(texto, previo, closet, hoy())
  const n = charla.mensajes.length >> 1
  const looks = deRevisar(charla)
  const seguir = (antes: string): Respuesta => {
    const q = siguiente({ ...plan, guia: true })
    return q ? preguntar(q, { ...plan, guia: true }, n, antes) : { texto: `${antes} ¿Te enseño ideas?`.trim(), plan, chips: ['Enséñame ideas', 'Otro plan'] }
  }
  switch (accion.tipo) {
    case 'elegir': return { texto: '', plan, elegir: accion.numero }
    case 'crisis': return { texto: 'Siento mucho que te sientas así. Lo de la ropa puede esperar. ¿Puedes hablar ahora con alguien de confianza? En México, la Línea de la Vida atiende gratis las 24 horas en el 800 911 2000. Si estás en peligro, llama al 911.', plan }
    case 'nuevo': return preguntar('plan', { ...PLAN_VACIO, guia: true }, n, 'Va, empezamos de nuevo.')
    case 'saludo': return seguir('Hola, qué gusto.')
    case 'comoestas': return seguir('Muy bien, con ganas de abrir tu clóset.')
    case 'quien': return seguir('Soy el asistente de tu clóset. No soy una persona, pero conozco toda tu ropa.')
    case 'carino': return seguir('Y yo a tu clóset.')
    case 'risa': return seguir('Me gusta que te rías.')
    case 'gracias': return { texto: 'Con gusto. Aquí ando cuando salga otro plan.', plan, chips: ['Otro plan'] }
    case 'ayuda': return seguir('Platícame a dónde vas o cómo te sientes y busco en tu clóset. También puedes decirme “sin tacones”, “quiero algo rosa” o “¿cuál me recomiendas?”.')
    case 'preguntar': return preguntar(accion.que as 'color', plan, n)
    case 'queja': return looks ? preguntar('queja', plan, n) : seguir('Va, cuéntame más.')
    case 'opinion':
      if (!looks) return seguir('Primero dime un poco más.')
      return { texto: `Yo me iría por la primera. ${looks[0].razones.join('. ')}. ¿La guardo?`, plan: { ...plan, preguntando: 'guardar' }, chips: ['Me quedo con la primera', 'Otras opciones', 'Ninguna me gusta'] }
    case 'porque': {
      if (!looks) return seguir('Todavía no te enseño nada.')
      const comunes = looks[0].razones.filter((r) => looks.every((l) => l.razones.includes(r)))
      const propias = looks.flatMap((l, i) => { const r = l.razones.filter((x) => !comunes.includes(x)); return r.length && looks.length > 1 ? [`De la ${ORDINAL[i]}: ${minuscula(r.join('. '))}.`] : [] })
      const animo = plan.animo ? `Además, por tu ánimo busqué ${ANIMOS[plan.animo].busca}.` : ''
      return { texto: [comunes.length ? `${comunes.join('. ')}.` : '', ...propias, animo, '¿Te late alguna?'].filter(Boolean).join(' '), plan, chips: ['¿Cuál me recomiendas?', 'Otras opciones', 'Ninguna me gusta'] }
    }
    case 'clima': {
      if (tiempo.size === 0) return { texto: 'Todavía no tengo el clima. Revisa que tu ciudad esté elegida en Perfil.', plan }
      const suyo = interpretar(texto, PLAN_VACIO, [], hoy()).plan.dia
      if (suyo) {
        const c = tiempo.get(suyo)
        if (!c) return { texto: 'Para ese día aún no hay pronóstico. Sale unas dos semanas antes.', plan, chips: ['¿Cómo estará el clima?'] }
        return { texto: `${suyo === hoy() ? 'Hoy' : diaLargo(suyo)}: de ${c.min}° a ${c.max}°, con ${c.lluvia}% de probabilidad de lluvia. ${consejo(c)}`.trim(), plan, chips: ['¿Qué me pongo ese día?', '¿Cómo estará el clima?'] }
      }
      const dias = Array.from({ length: 7 }, (_, i) => sumarDias(hoy(), i)).filter((d) => tiempo.has(d))
      return { texto: ['Así viene la semana:', ...dias.map((d) => { const c = tiempo.get(d)!; return `${d === hoy() ? 'Hoy' : diaCorto(d)}: ${c.min}° a ${c.max}°${c.lluvia >= 40 ? `, lluvia ${c.lluvia}%` : ''}` }), '¿Para qué día buscamos outfit?'].join('\n'), plan, chips: ['¿Qué me pongo hoy?', '¿Qué me pongo mañana?', 'Este fin de semana'] }
    }
    case 'nada': {
      const q = previo.preguntando
      return q && q !== 'guardar' ? preguntar(q, plan, n + 1, 'Eso no lo entendí bien.') : seguir('Eso no lo entendí bien, pero sigo contigo.')
    }
  }
  const dicho = reaccion(previo, plan, n)
  if (plan.guia) {
    const q = accion.tipo === 'platica' || !/ensena|sorprend|\bya\b/i.test(texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '')) ? siguiente(plan) : undefined
    if (q) return preguntar(q, plan, n, dicho || (accion.tipo === 'platica' && !previo.preguntando ? 'Tranquila, lo resolvemos juntas.' : 'Va.'))
  }
  return ideas({ ...plan, guia: false }, charla, closet, tiempo, contexto, dicho)
}

/** Propone tres outfits para el plan y cuenta qué tomó en cuenta. */
export function ideas(plan: Plan, charla: Charla, closet: Prenda[], tiempo: Map<string, Pronostico>, contexto: Contextual, dicho = ''): Respuesta {
  const previo = charla.plan
  const real = conAnimo(plan)
  const dia = plan.dia ?? hoy()
  const clima = climaDelPlan(plan, tiempo)
  const { prendas, faltan } = filtrar(closet, real)
  const base = contexto(dia, plan.ocasion ?? 'casual', clima)
  const pedir = (vistas: string[]) => recomendar(prendas, {
    ...base, fijas: plan.fijas, quiere: real.quiere, conAbrigo: plan.con.includes('abrigo'),
    evitar: new Set([...(base.evitar ?? []), ...vistas]), azar: azarDe(`${charla.mensajes.length}${dia}`),
  }, 3)
  let looks = pedir(charla.vistas)
  const repetidas = looks.length === 0 && charla.vistas.length > 0
  if (repetidas) looks = pedir([])

  const frases = dicho ? [dicho] : []
  const primera = !deRevisar(charla)
  // El día y el clima se dicen al principio o cuando cambian, no en cada mensaje.
  if (primera || plan.dia !== previo.dia || plan.titulo !== previo.titulo) {
    const t = tiempo.get(dia)
    const frio = t && !plan.clima ? ` ${dia === hoy() ? 'hay' : 'se esperan'} ${plan.noche ? `mínimas de ${t.min}°` : `de ${t.min}° a ${t.max}°`}${t.lluvia >= 40 ? ' y puede llover' : ''}` : ''
    if (frio) { const c = cuando(dia); frases.push(`${c.charAt(0).toUpperCase()}${c.slice(1)}${plan.noche ? ' en la noche' : ''}${frio}.`) }
  }
  const nuevos = <T,>(a: T[], b: T[]) => a.filter((x) => !b.includes(x))
  const colores = (l: string[]) => LISTA.format(l)
  const sin = [...nuevos(plan.sin, previo.sin).map((x) => NOMBRE_TIPO[x]), ...nuevos(plan.evitar, previo.evitar)]
  const con = [...nuevos(plan.con, previo.con).map((x) => NOMBRE_TIPO[x]), ...nuevos(plan.quiere, previo.quiere)]
  const cambios = [
    sin.length > 0 && (plan.titulo === 'Boda' && sin.length === 1 && sin[0] === 'blanco' ? 'sin blanco, porque es de la novia' : `sin ${colores(sin)}`),
    con.length > 0 && `con ${colores(con)}`,
    plan.clima && plan.clima !== previo.clima && (plan.clima === 'frio' ? 'más abrigado' : `para clima ${CLIMAS[plan.clima].toLowerCase()}`),
    plan.comodo && !previo.comodo && 'con zapatos cómodos',
    plan.ocasion && plan.titulo === previo.titulo && previo.ocasion && plan.ocasion !== previo.ocasion && `en versión ${OCASIONES[plan.ocasion].toLowerCase()}`,
  ].filter((x): x is string => Boolean(x))
  if (cambios.length) frases.push(`Va, ${LISTA.format(cambios)}.`)
  if (plan.animo && plan.animo !== previo.animo || (primera && plan.animo)) frases.push(`Por tu ánimo busqué ${ANIMOS[plan.animo!].busca}.`)
  if (faltan.length) frases.push(`No encontré ${LISTA.format(faltan)} en tu ropa limpia, así que busqué lo más parecido.`)

  if (looks.length === 0) {
    return { texto: `${frases.join(' ')} Con eso no me alcanza para un outfit completo. ¿Quitamos alguna condición? También puede que haya ropa por lavar.`.trim(), plan, chips: ['Otro plan'] }
  }
  const n = charla.mensajes.length >> 1
  frases.push(repetidas ? 'Ya te enseñé todas las combinaciones, así que estas se repiten.' : looks.length === 1 ? 'Mira esta.' : variar(['Mira estas.', 'Te propongo estas.', 'A ver qué te parecen.'], n))
  const q = siguiente(plan)
  if (q) {
    const r = preguntar(q, plan, n, `${frases.join(' ')}`)
    return { ...r, looks }
  }
  frases.push(variar(['¿Te late alguna?', '¿Con cuál te quedas?', '¿Cómo las ves?'], n))
  const chips = ['¿Cuál me recomiendas?', 'Otras opciones', 'Ninguna me gusta', ...(clima === 'frio' ? [] : ['Algo más abrigado']), plan.ocasion === 'formal' ? 'Más casual' : 'Más formal']
  return { texto: frases.join(' '), plan, looks, chips }
}

export const vistasDe = (looks: Sugerencia[] = []) => looks.map((l) => claveOutfit(l.prendas.map((p) => p.id)))
