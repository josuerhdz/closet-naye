import { climaDe, type Pronostico } from './clima'
import { filtrar, interpretar, NOMBRE_TIPO, PLAN_VACIO, type Plan } from './conversacion'
import { azarDe } from './escena'
import { diaLargo, hoy } from './fechas'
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

export const INICIO_CHIPS = ['¿Qué me pongo hoy?', 'Mañana tengo junta', 'Cena romántica el viernes', 'Boda el sábado en la noche']

export const CHARLA_VACIA: Charla = {
  mensajes: [{ id: 'inicio', de: 'app', texto: 'Hola. Cuéntame qué plan tienes y busco en tu clóset qué te puedes poner. Puedes decirme el día, si va a hacer frío o qué no quieres usar.', chips: INICIO_CHIPS }],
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

export function responder(texto: string, charla: Charla, closet: Prenda[], tiempo: Map<string, Pronostico>, contexto: Contextual): Respuesta {
  const { plan, accion } = interpretar(texto, charla.plan, closet, hoy())
  if (accion.tipo === 'elegir') return { texto: '', plan, elegir: accion.numero }
  if (accion.tipo === 'nuevo') return { texto: 'Va, empezamos de nuevo. ¿Cuál es el plan?', plan, chips: INICIO_CHIPS }
  if (accion.tipo === 'saludo') return { texto: 'Hola. ¿Qué plan tienes?', plan, chips: INICIO_CHIPS }
  if (accion.tipo === 'gracias') return { texto: 'Con gusto. Si sale otro plan, aquí lo vemos.', plan, chips: ['Otro plan'] }
  if (accion.tipo === 'ayuda') return { texto: 'Dime a dónde vas y cuándo. Después puedes pedirme cambios, como “sin tacones”, “algo más abrigado”, “quiero algo rosa” o “más casual”.', plan, chips: INICIO_CHIPS }
  if (accion.tipo === 'nada') return { texto: 'No te entendí bien. Dime a dónde vas, qué día, o qué te gustaría usar.', plan, chips: ['Es algo casual', 'Es para el trabajo', 'Es una fiesta', 'Es algo formal'] }
  return ideas(plan, charla, closet, tiempo, contexto)
}

/** Propone tres outfits para el plan y cuenta qué tomó en cuenta. */
export function ideas(plan: Plan, charla: Charla, closet: Prenda[], tiempo: Map<string, Pronostico>, contexto: Contextual): Respuesta {
  const dia = plan.dia ?? hoy()
  const clima = climaDelPlan(plan, tiempo)
  const { prendas, faltan } = filtrar(closet, plan)
  const base = contexto(dia, plan.ocasion ?? 'casual', clima)
  const pedir = (vistas: string[]) => recomendar(prendas, {
    ...base, fijas: plan.fijas, quiere: plan.quiere, conAbrigo: plan.con.includes('abrigo'),
    evitar: new Set([...(base.evitar ?? []), ...vistas]), azar: azarDe(`${charla.mensajes.length}${dia}`),
  }, 3)
  let looks = pedir(charla.vistas)
  const repetidas = looks.length === 0 && charla.vistas.length > 0
  if (repetidas) looks = pedir([])

  const frases: string[] = []
  const t = tiempo.get(dia)
  const nombre = plan.titulo ?? (plan.ocasion ? `Plan ${OCASIONES[plan.ocasion].toLowerCase()}` : 'Algo casual')
  const estilo = plan.titulo && plan.ocasion === 'formal' && plan.titulo !== 'Boda' ? ', en versión formal' : ''
  frases.push(`${nombre}${estilo} ${cuando(dia)}${plan.noche ? ' en la noche' : ''}${t && !plan.clima ? `, con ${plan.noche ? `mínima de ${t.min}°` : `${t.min}° a ${t.max}°`}${t.lluvia >= 40 ? ' y posible lluvia' : ''}` : ''}.`)
  if (faltan.length) frases.push(`No encontré ${LISTA.format(faltan)} en tu ropa limpia, así que busqué lo más parecido.`)
  const cuida = [
    plan.clima && `pensé en clima ${CLIMAS[plan.clima].toLowerCase()}`,
    plan.titulo === 'Boda' && plan.evitar.includes('blanco') && 'evité el blanco porque es una boda',
    plan.evitar.some((c) => !(plan.titulo === 'Boda' && c === 'blanco')) && `quité lo ${LISTA.format(plan.evitar.filter((c) => !(plan.titulo === 'Boda' && c === 'blanco')).map((c) => (c === 'mezclilla' ? 'de mezclilla' : `de color ${c}`)))}`,
    plan.comodo && 'dejé zapatos cómodos',
    plan.sin.length > 0 && `quité ${LISTA.format(plan.sin.map((x) => NOMBRE_TIPO[x]))}`,
  ].filter((x): x is string => Boolean(x))
  if (cuida.length) { const f = LISTA.format(cuida); frases.push(`${f.charAt(0).toUpperCase()}${f.slice(1)}.`) }

  if (looks.length === 0) {
    return { texto: `${frases.join(' ')} Con eso no me alcanza para un outfit completo. Quita alguna condición o revisa si hay ropa por lavar.`, plan, chips: ['Otro plan'] }
  }
  frases.push(repetidas ? 'Ya te enseñé todas las combinaciones, así que estas se repiten.' : looks.length === 1 ? 'Esta es mi idea.' : `Estas son mis ${looks.length === 2 ? 'dos' : 'tres'} ideas.`)
  if (!plan.ocasion) frases.push('¿Para qué plan es? Así las afino.')
  else if (!clima) frases.push('¿Va a hacer frío o calor?')

  const chips = !plan.ocasion
    ? ['Es para el trabajo', 'Es una cita', 'Es una fiesta', 'Es algo formal']
    : [
        ...(!clima ? ['Hará frío', 'Hará calor'] : clima === 'frio' ? [] : ['Algo más abrigado']),
        'Otras opciones',
        ...(!plan.sin.includes('vestido') && looks.some((l) => l.prendas.some((p) => p.categoria === 'vestido')) ? ['Sin vestido'] : []),
        ...(!plan.comodo ? ['Zapatos cómodos'] : []),
        ...(plan.ocasion === 'formal' ? ['Más casual'] : ['Más formal']),
      ]
  return { texto: frases.join(' '), plan, looks, chips }
}

export const vistasDe = (looks: Sugerencia[] = []) => looks.map((l) => claveOutfit(l.prendas.map((p) => p.id)))
