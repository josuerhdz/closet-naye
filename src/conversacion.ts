import { aFecha, sumarDias } from './fechas'
import type { Categoria, Clima, Color, Ocasion, Prenda } from './tipos'

/** Lo que se sabe del plan hasta ahora. Cada mensaje lo completa o lo corrige. */
export interface Plan {
  dia?: string
  ocasion?: Ocasion
  titulo?: string
  noche: boolean
  /** Lo que ella siente manda sobre el pronóstico. */
  clima?: Clima
  comodo: boolean
  evitar: Color[]
  quiere: Color[]
  sin: Tipo[]
  con: Tipo[]
  /** Prendas concretas que pidió o que rechazó. */
  fijas: string[]
  fuera: string[]
  animo?: Animo
  /** No sabe qué ponerse: se platica antes de enseñar ideas. */
  guia: boolean
  /** Lo último que se le preguntó, para entender respuestas cortas. */
  preguntando?: Pregunta
  preguntadas: Pregunta[]
}

export type Animo = 'feliz' | 'cansada' | 'triste' | 'segura' | 'coqueta' | 'nerviosa' | 'relajada'
export type Pregunta = 'plan' | 'animo' | 'prenda' | 'queja' | 'color' | 'zapatos' | 'guardar'

/** Cómo cambia la búsqueda según el ánimo. */
export const ANIMOS: Record<Animo, { nombre: string; comodo?: boolean; colores: Color[]; busca: string }> = {
  feliz: { nombre: 'Feliz', colores: ['amarillo', 'rosa', 'rojo', 'naranja', 'verde'], busca: 'colores alegres' },
  cansada: { nombre: 'Cansada', comodo: true, colores: [], busca: 'algo cómodo y sin tacones' },
  triste: { nombre: 'Con el ánimo bajo', comodo: true, colores: ['rosa', 'azul', 'amarillo'], busca: 'algo cómodo con un toque de color' },
  segura: { nombre: 'Segura', colores: ['negro', 'rojo'], busca: 'negro o rojo, que se notan' },
  coqueta: { nombre: 'Coqueta', colores: ['rojo', 'rosa', 'negro'], busca: 'rojo, rosa o negro' },
  nerviosa: { nombre: 'Nerviosa', colores: ['azul', 'beige', 'blanco'], busca: 'colores tranquilos y fáciles de llevar' },
  relajada: { nombre: 'Tranquila', comodo: true, colores: ['mezclilla', 'beige', 'blanco'], busca: 'algo sencillo y cómodo' },
}

/** El ánimo solo completa lo que ella no haya pedido. */
export function conAnimo(plan: Plan): Plan {
  if (!plan.animo) return plan
  const a = ANIMOS[plan.animo]
  return { ...plan, comodo: plan.comodo || (a.comodo ?? false), quiere: plan.quiere.length ? plan.quiere : a.colores.filter((c) => !plan.evitar.includes(c)) }
}

export const PLAN_VACIO: Plan = { noche: false, comodo: false, evitar: [], quiere: [], sin: [], con: [], fijas: [], fuera: [], guia: false, preguntadas: [] }

export type Tipo = 'vestido' | 'falda' | 'pantalon' | 'short' | 'tacones' | 'tenis' | 'botas' | 'abrigo' | 'accesorio' | 'blusa'

export type Accion =
  | { tipo: 'ideas' }
  | { tipo: 'elegir'; numero: number }
  | { tipo: 'saludo' | 'gracias' | 'ayuda' | 'nuevo' | 'platica' | 'queja' | 'opinion' | 'porque' | 'crisis' | 'comoestas' | 'quien' | 'carino' | 'risa' | 'clima' }
  | { tipo: 'preguntar'; que: Pregunta }
  | { tipo: 'nada' }

export const normal = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim()

/** De lo más específico a lo más general: gana la primera que aparezca. */
const PLANES: [RegExp, Ocasion, string, Partial<Plan>?][] = [
  [/cita (con el |con la |del |de la |de |en el |al )?(medic|doctor|dentista|gine|psicolog|terapia|banco|sat\b|visa|pasaporte)/, 'casual', 'Cita'],
  [/entrevista/, 'trabajo', 'Entrevista'],
  [/\bboda\b|\bcasamiento\b/, 'formal', 'Boda', { evitar: ['blanco'] }],
  [/graduacion/, 'formal', 'Graduación'],
  [/bautizo|primera comunion/, 'formal', 'Bautizo'],
  [/\b(xv|quince) ?(anos|anera)?\b/, 'formal', 'XV años'],
  [/funeral|velorio|sepelio/, 'formal', 'Funeral', { quiere: ['negro'] }],
  [/\bgala\b|coctel|teatro|opera\b/, 'formal', 'Evento'],
  [/\bmisa\b|iglesia/, 'formal', 'Misa'],
  [/ano nuevo|fin de ano|nochevieja/, 'fiesta', 'Año Nuevo', { noche: true }],
  [/navidad|nochebuena|posada/, 'fiesta', 'Navidad', { noche: true }],
  [/concierto|festival/, 'fiesta', 'Concierto', { comodo: true }],
  [/antro|\bbar\b|discoteca|bailar|reven/, 'fiesta', 'Salida', { noche: true }],
  [/cumple|fiesta|reunion con amig|despedida/, 'fiesta', 'Fiesta'],
  [/aniversario/, 'cita', 'Aniversario'],
  [/\bcita\b|romantic|\bdate\b|san valentin|mi novi[oa]|mi espos[oa]|mi pareja|\bcena\b|cenar/, 'cita', 'Cita'],
  [/\bgym\b|gimnasio|correr|entrenar|yoga|pilates|ejercicio|senderismo|hiking|deporte|\bcrossfit\b/, 'deporte', 'Ejercicio', { comodo: true }],
  [/trabaj|oficina|\bjunta\b|cliente|presentacion|conferencia/, 'trabajo', 'Trabajo'],
  [/playa|alberca|balneario/, 'casual', 'Playa', { clima: 'calor', comodo: true }],
  [/viaje|viajar|aeropuerto|vuelo|carretera/, 'casual', 'Viaje', { comodo: true }],
  [/caminar|pasear|paseo|parque|feria|zoologico|turist|centro\b/, 'casual', 'Paseo', { comodo: true }],
  [/en casa|en mi casa|home office|no (voy a )?sal(go|ir|dre)/, 'casual', 'Día en casa', { comodo: true }],
  [/escuela|clase|universidad|\buni\b/, 'casual', 'Escuela'],
  [/\bcafe con\b|\bun cafe\b|por (un )?cafe|cafeteria|brunch|desayun|comida|comer|\bcine\b|\bplaza\b|compras|super\b|suegr|famili|amig|casual|mandado/, 'casual', 'Salida casual'],
  [/elegante|formal/, 'formal', ''],
]

const COLORES: [Color, string][] = [
  ['negro', 'negr[oa]s?'], ['blanco', 'blanc[oa]s?'], ['gris', 'gris(?:es)?'], ['beige', 'beige|crema'], ['café', 'cafes?|marron(?:es)?'],
  ['mezclilla', 'mezclilla'], ['azul', 'azul(?:es)?'], ['rojo', 'roj[oa]s?'], ['rosa', 'rosas?|rosita'], ['verde', 'verdes?'],
  ['amarillo', 'amarill[oa]s?'], ['morado', 'morad[oa]s?|lila'], ['naranja', 'naranjas?'],
]
const TIPOS: [Tipo, string][] = [
  ['vestido', 'vestidos?'], ['falda', 'faldas?'], ['pantalon', 'pantalon(?:es)?|jeans?'], ['short', 'shorts?'],
  ['tacones', 'tacon(?:es)?|zapatillas'], ['tenis', 'tenis'], ['botas', 'botas?|botines'], ['abrigo', 'abrigos?|chamarras?|sacos?|sueter encima'],
  ['accesorio', 'bolsas?|accesorios?|collar(?:es)?|lentes'], ['blusa', 'blusas?|playeras?|camisas?|tops?|sueter(?:es)?'],
]
const ANIMO: [RegExp, Animo][] = [
  [/cansad|agotad|\bsueno\b|desvelad|floj(a|era)|\bcruda\b|sin energia|hueva|enferm|colico|hinchad|inflamad/, 'cansada'],
  [/nervios|ansios|estres|agobiad|preocupad|insegura/, 'nerviosa'],
  [/triste|mal dia|deprimid|bajon|desanimad|de malas|enojad|\bsad\b|llor/, 'triste'],
  [/segura|poderosa|empoderad|imponente|con todo|jefa/, 'segura'],
  [/coqueta|sexy|guapa|atrevida|sensual|(ver|sentir)me .*(bonita|linda|hermosa)/, 'coqueta'],
  [/feliz|content[ao]|alegre|con energia|animada|emocionad|de buenas|buen humor/, 'feliz'],
  [/tranquil|relajad|\bnormal\b|\bchill\b|\bequis\b/, 'relajada'],
]

function leerAnimo(t: string, preguntando?: Pregunta): Animo | undefined {
  // "Algo más relajado" habla de la ropa, no de ella; "no estoy triste" no es tristeza.
  const limpio = t.replace(/\b(algo )?(mas|menos) \w+|\balgo \w+|\b(no (estoy|me siento|ando)( muy| tan)?) \w+/g, ' ')
  const animo = ANIMO.find(([r]) => r.test(limpio))?.[1]
  if (animo || preguntando !== 'animo') return animo
  if (/\b(mal|fatal|horrible|meh|mas o menos|regular)\b/.test(t)) return 'triste'
  if (/\b(bien|super|genial|increible|excelente|padre)\b/.test(t)) return 'feliz'
  return undefined
}

const NEGAR = '(?:sin|nada de|no (?:me )?(?:quiero|gustan?|pongas?|uses?|usar|quisiera|traigo|va(?:n)?)|odio|evita|quita(?:me)?|menos|excepto|ni)'
const ARTICULO = '(?: (?:de|con|el|la|los|las|un|una|unos|unas|mi|mis|usar|llevar|ponerme|ropa|color|nada))*'

const DIAS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado']
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const NUMEROS: Record<string, number> = { un: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7 }

const dosCifras = (n: number) => String(n).padStart(2, '0')

export function leerDia(t: string, hoy: string): string | undefined {
  if (/pasado manana/.test(t)) return sumarDias(hoy, 2)
  // "En la mañana" es una hora, no el día siguiente.
  if (/\bmanana\b/.test(t.replace(/\b(por|en|de) la manana\b/g, ''))) return sumarDias(hoy, 1)
  if (/\bhoy\b|esta (noche|tarde)|al rato|ahorita/.test(t)) return hoy
  const en = t.match(/\b(?:en|dentro de) (\d{1,2}|un|una|dos|tres|cuatro|cinco|seis|siete) (dias?|semanas?)\b/)
  if (en) return sumarDias(hoy, (NUMEROS[en[1]] ?? Number(en[1])) * (en[2].startsWith('semana') ? 7 : 1))
  const fecha = t.match(new RegExp(`\\b(\\d{1,2})(?: de)? (${MESES.join('|')})\\b`))
  if (fecha) {
    const [dia, mes] = [Number(fecha[1]), MESES.indexOf(fecha[2]) + 1]
    const ano = Number(hoy.slice(0, 4))
    const en = (a: number) => `${a}-${dosCifras(mes)}-${dosCifras(dia)}`
    if (dia < 1 || dia > new Date(ano, mes, 0).getDate()) return undefined
    return en(ano) >= hoy ? en(ano) : en(ano + 1)
  }
  const semana = DIAS.findIndex((d) => new RegExp(`\\b${d}\\b`).test(t))
  if (semana >= 0) {
    const n = (semana - aFecha(hoy).getDay() + 7) % 7
    return sumarDias(hoy, n === 0 && /proxim|que viene/.test(t) ? 7 : n)
  }
  if (/fin de semana/.test(t)) return sumarDias(hoy, (6 - aFecha(hoy).getDay() + 7) % 7)
  const suelto = t.match(/\bel (?:dia )?(\d{1,2})\b(?! (?:opcion|outfit))/)
  if (suelto) {
    for (let i = 0; i < 62; i++) if (Number(sumarDias(hoy, i).slice(8)) === Number(suelto[1])) return sumarDias(hoy, i)
  }
  if (/ano nuevo|fin de ano|nochevieja/.test(t)) return `${hoy.slice(0, 4)}-12-31`
  if (/nochebuena/.test(t)) return `${hoy.slice(0, 4)}-12-24` >= hoy ? `${hoy.slice(0, 4)}-12-24` : undefined
  if (/san valentin/.test(t)) return `${hoy.slice(5) > '02-14' ? Number(hoy.slice(0, 4)) + 1 : hoy.slice(0, 4)}-02-14`
  return undefined
}

const ORDINALES: [RegExp, number][] = [
  [/\b(primer[oa]?|opcion 1|(?:el|la) (?:1|uno|una))\b/, 1], [/\b(segund[oa]|opcion 2|(?:el|la) (?:2|dos))\b/, 2], [/\b(tercer[oa]?|opcion 3|(?:el|la) (?:3|tres))\b/, 3],
]

const unir = <T,>(a: T[], b: T[]) => [...new Set([...a, ...b])]
const quitar = <T,>(a: T[], b: T[]) => a.filter((x) => !b.includes(x))

/** Prendas del clóset que se mencionan por su nombre completo, como "mi falda de cuadros". */
const nombradas = (t: string, closet: Prenda[]) => closet.filter((p) => {
  const n = normal(p.nombre)
  return n.includes(' ') && new RegExp(`\\b${n}\\b`).test(t)
})

export function interpretar(texto: string, previo: Plan, closet: Prenda[], hoy: string): { plan: Plan; accion: Accion } {
  let t = normal(texto)
  if (/^(empecemos|empezar|empieza) de nuevo$|^otro plan$|^nuevo plan$|^borra(r)? todo$/.test(t)) return { plan: PLAN_VACIO, accion: { tipo: 'nuevo' } }

  if (/suicid|quiero morir|no quiero vivir|hacerme dano|lastimarme|cortarme (?!el)|matarme/.test(t)) return { plan: previo, accion: { tipo: 'crisis' } }

  const quiereEse = /me gusta|me encanta|me llevo|me quedo con|me late|ese mero|guarda|eleg|escoj|prefiero|usare|me pongo|programa/.test(t)
  const numero = ORDINALES.find(([r]) => r.test(t))?.[1]
  if (!/\bno me (gusta|encanta)|que me pongo/.test(t) && ((numero && (quiereEse || t.split(' ').length <= 4)) || (quiereEse && /\b(ese|este|esa|esta|asi)\b/.test(t) && t.split(' ').length <= 6))) {
    return { plan: previo, accion: { tipo: 'elegir', numero: numero ?? 1 } }
  }

  if (previo.preguntando === 'guardar' && /^(si|va|sale|ok|claro|dale|esta bien|perfecto|guardal[oa])\b/.test(t)) return { plan: previo, accion: { tipo: 'elegir', numero: 1 } }
  if (/cual (de \w+ )?(me )?(recomiendas|eliges|prefieres|te gusta|escoges|escogerias|usarias|es (la |el )?mejor|me pongo|uso)|que opinas|tu cual/.test(t)) return { plan: previo, accion: { tipo: 'opinion' } }
  if (/^(y )?por que\b/.test(t)) return { plan: previo, accion: { tipo: 'porque' } }

  if (/(que|como).*\b(clima|tiempo hara|tiempo va)|^(el )?(clima|pronostico)|pronostico|temperatura|va a llover|llovera|(va a )?(hacer|hara) (mucho )?(frio|calor) (hoy|manana|el|este|en)/.test(t) && !/me pongo/.test(t)) {
    const dia = leerDia(t, hoy)
    return { plan: { ...previo, dia: dia ?? previo.dia }, accion: { tipo: 'clima' } }
  }

  let plan: Plan = { ...previo, preguntando: undefined }
  let entendio = false
  const nota = (cambios: Partial<Plan>) => { plan = { ...plan, ...cambios }; entendio = true }

  const dia = leerDia(t, hoy)
  if (dia) nota({ dia })

  const plano = PLANES.find(([r]) => r.test(t))
  if (plano) {
    const [, ocasion, titulo, extra = {}] = plano
    // "Más formal" ajusta el plan actual; una boda después de un café es un plan nuevo.
    const otro = titulo !== '' && previo.titulo !== undefined && previo.titulo !== titulo && titulo !== 'Salida casual'
    const base = otro ? { ...PLAN_VACIO, dia: dia ?? (previo.titulo ? undefined : previo.dia), animo: previo.animo, preguntadas: previo.preguntadas.filter((q) => q === 'animo') } : plan
    plan = {
      ...base, ...extra, ocasion,
      titulo: titulo || base.titulo,
      evitar: unir(base.evitar, extra.evitar ?? []),
      quiere: unir(base.quiere, extra.quiere ?? []),
      noche: extra.noche ?? base.noche,
      comodo: extra.comodo ?? base.comodo,
    }
    entendio = true
  }
  if (/no tengo (ningun )?plan|sin plan|nada (en )?especial|dia normal/.test(t)) nota({ ocasion: 'casual' })
  const animo = leerAnimo(t, previo.preguntando)
  if (animo) nota({ animo, guia: plan.guia || !plan.ocasion })
  if (/(menos|muy|demasiado) (formal|elegante)|mas (casual|relajad|sencill|informal)/.test(t)) nota({ ocasion: 'casual' })
  else if (/(muy|demasiado) (casual|sencill|informal)|mas (formal|elegante|arreglad|chic)|bien arreglada/.test(t)) nota({ ocasion: plan.ocasion === 'trabajo' ? 'trabajo' : 'formal' })
  if (/\bnoche\b|\bcena\b|cenar/.test(t)) nota({ noche: true })
  else if (/(por|en|de) la (manana|tarde)|mediodia|desayun|brunch/.test(t)) nota({ noche: false })

  if (/no (tengo|hace|hara) (tanto )?frio|mas fresc|mucho calor|hace calor|hara calor|calurosa|menos abrigad/.test(t)) nota({ clima: 'calor' })
  else if (/frio|friolent|abrigad|calentit|helad[oa]?\b/.test(t)) nota({ clima: 'frio', sin: quitar(plan.sin, ['abrigo']) })
  if (/comod[oa]|parada|de pie|caminar mucho|bailar mucho|me duelen los pies/.test(t)) nota({ comodo: true })

  // Primero lo que se niega, y se quita del texto para no leerlo como un gusto.
  for (const lista of [COLORES, TIPOS] as [string, string][][]) {
    for (const [valor, patron] of lista) {
      const r = new RegExp(`\\b${NEGAR}${ARTICULO} (?:${patron})\\b`)
      if (!r.test(t)) continue
      if (lista === (COLORES as [string, string][])) nota({ evitar: unir(plan.evitar, [valor as Color]), quiere: quitar(plan.quiere, [valor as Color]) })
      else nota({ sin: unir(plan.sin, [valor as Tipo]), con: quitar(plan.con, [valor as Tipo]) })
      t = t.replace(r, ' ')
    }
  }
  const mencionadas = nombradas(t, closet)
  if (mencionadas.length) {
    nota({ fijas: unir(plan.fijas, mencionadas.map((p) => p.id)), fuera: quitar(plan.fuera, mencionadas.map((p) => p.id)) })
    for (const p of mencionadas) t = t.replace(normal(p.nombre), ' ')
  }
  // "Café" casi siempre es la bebida, salvo que acompañe a una prenda o diga color.
  const sinBebida = /(color|falda|botas?|bolsa|abrigo|pantalon|vestido|sueter|zapatos?|algo) (en |de )?cafe/.test(t) ? t : t.replace(/\bcafes?\b/g, ' ')
  for (const [valor, patron] of COLORES) {
    if (new RegExp(`\\b(?:${patron})\\b`).test(sinBebida)) nota({ quiere: unir(plan.quiere, [valor]), evitar: quitar(plan.evitar, [valor]) })
  }
  for (const [valor, patron] of TIPOS) {
    if (new RegExp(`\\b(?:${patron})\\b`).test(t)) {
      // Pedir falda cambia el pantalón que se había pedido antes.
      const excluye: Tipo[][] = [['vestido', 'falda', 'pantalon', 'short'], ['tacones', 'tenis', 'botas']]
      const grupo = excluye.find((g) => g.includes(valor)) ?? []
      nota({ con: [...quitar(plan.con, grupo), valor], sin: quitar(plan.sin, [valor]) })
    }
  }

  if (/no se (que|como|cual)\b|no estoy segura|no tengo (ni )?idea|nada que pon|ayuda(me)? a (elegir|escoger|decidir)|indecisa|que me pongo|que me pondre|que uso\b|que llevo\b/.test(t)) return { plan: { ...plan, guia: true }, accion: { tipo: 'platica' } }
  if (!entendio) {
    const antes = previo.preguntando
    if (antes && /\b(da igual|no se|lo que sea|cualquiera|tu (elige|decide|escoge)|no importa|ningun[oa]?|nada|paso|sorprend\w*)\b/.test(t)) return { plan: antes === 'plan' ? { ...plan, ocasion: 'casual' } : plan, accion: /sorprend/.test(t) ? { tipo: 'ideas' } : { tipo: 'platica' } }
    if (antes === 'queja' || /^(los |las )?(zapatos|colores|prendas)$/.test(t)) {
      if (/color/.test(t)) return { plan, accion: { tipo: 'preguntar', que: 'color' } }
      if (/zapato|calzado/.test(t)) return { plan, accion: { tipo: 'preguntar', que: 'zapatos' } }
      if (/prenda|ropa|estilo|todo/.test(t)) return { plan, accion: { tipo: 'preguntar', que: 'prenda' } }
    }
    if (/ningun[oa]?\b|no me (gust|convenc|lat|encant)|\b(feo|fea|feos|feas)\b/.test(t)) return { plan, accion: { tipo: 'queja' } }
    if (/(como|que tal) (estas|te va|andas|amaneciste)|^(muy )?bien y (tu|usted)/.test(t)) return { plan, accion: { tipo: 'comoestas' } }
    if (/quien eres|como te llamas|eres (un |una )?(robot|ia|persona|real|bot)/.test(t)) return { plan, accion: { tipo: 'quien' } }
    if (/te (quiero|amo|adoro)|eres (lo maximo|genial|la mejor|el mejor)/.test(t)) return { plan, accion: { tipo: 'carino' } }
    if (/^(ja|je|ji){2,}\w*$|^(jaja|lol|xd)/.test(t)) return { plan, accion: { tipo: 'risa' } }
    if (/aburrid|platica|habla(me)?\b/.test(t)) return { plan: { ...plan, guia: true }, accion: { tipo: 'platica' } }
  }

  if (entendio || /\b(otr[oa]s?|mas ideas|mas opciones|diferente|cambia|sugier|recomiend|ensena|sorprend)/.test(t)) return { plan, accion: { tipo: 'ideas' } }
  if (/^(hola|hey|buen[oa]s|que tal|holi)\b/.test(t)) return { plan, accion: { tipo: 'saludo' } }
  if (/gracias|perfecto|genial|excelente|^(ok|va|sale|listo)$/.test(t)) return { plan, accion: { tipo: 'gracias' } }
  if (/ayuda|que (puedes|sabes) hacer|como funciona/.test(t)) return { plan, accion: { tipo: 'ayuda' } }
  return { plan, accion: { tipo: 'nada' } }
}

const PALABRAS: Record<Tipo, RegExp> = {
  vestido: /vestido|dress/, falda: /falda|skirt/, pantalon: /pantalon|jean|legging|pants/, short: /short/, tacones: /tacon|zapatilla|heel/,
  tenis: /tenis|sneaker/, botas: /bota|botin|boot/, abrigo: /./, accesorio: /./, blusa: /./,
}
const CATEGORIA: Record<Tipo, Categoria> = {
  vestido: 'vestido', falda: 'abajo', pantalon: 'abajo', short: 'abajo', tacones: 'calzado', tenis: 'calzado', botas: 'calzado', abrigo: 'abrigo', accesorio: 'accesorio', blusa: 'arriba',
}

export function esTipo(p: Prenda, tipo: Tipo): boolean {
  if (p.categoria !== CATEGORIA[tipo]) return false
  return tipo === 'vestido' || PALABRAS[tipo].test(`${normal(p.nombre)} ${p.silueta ?? ''}`)
}

/**
 * Deja solo lo que cumple el plan. Si una petición vaciaría una categoría,
 * se ignora y se avisa, en vez de quedarse sin ideas.
 */
export function filtrar(closet: Prenda[], plan: Plan): { prendas: Prenda[]; faltan: string[] } {
  const faltan: string[] = []
  const deFijas = (p: Prenda) => plan.fijas.includes(p.id)
  let lista = closet.filter((p) => deFijas(p) || !plan.fuera.includes(p.id))
  for (const tipo of plan.sin) lista = lista.filter((p) => deFijas(p) || !esTipo(p, tipo))
  const colorFuera = lista.filter((p) => deFijas(p) || !p.colores.some((c) => plan.evitar.includes(c)))
  if (sirve(colorFuera)) lista = colorFuera
  else if (plan.evitar.length) faltan.push(`suficientes prendas limpias sin ${plan.evitar.join(' ni ')}`)
  if (plan.comodo && !plan.con.includes('tacones')) {
    const bajos = lista.filter((p) => deFijas(p) || !esTipo(p, 'tacones'))
    if (bajos.some((p) => p.categoria === 'calzado')) lista = bajos
  }
  for (const tipo of plan.con) {
    const limpias = lista.filter((p) => esTipo(p, tipo) && !p.porLavar)
    if (limpias.length === 0) { faltan.push(NOMBRE_TIPO[tipo]); continue }
    const cat = CATEGORIA[tipo]
    lista = lista.filter((p) => deFijas(p) || (p.categoria === cat ? limpias.includes(p) : cat === 'vestido' ? p.categoria !== 'arriba' && p.categoria !== 'abajo' : cat === 'abajo' || cat === 'arriba' ? p.categoria !== 'vestido' : true))
  }
  return { prendas: lista, faltan }
}

export const NOMBRE_TIPO: Record<Tipo, string> = {
  vestido: 'vestidos', falda: 'faldas', pantalon: 'pantalones', short: 'shorts', tacones: 'tacones', tenis: 'tenis', botas: 'botas', abrigo: 'abrigos', accesorio: 'accesorios', blusa: 'blusas',
}

const sirve = (l: Prenda[]) => {
  const hay = (c: Categoria) => l.some((p) => p.categoria === c && !p.porLavar)
  return hay('vestido') || (hay('arriba') && hay('abajo'))
}
