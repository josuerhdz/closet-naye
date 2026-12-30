import { diasEntre } from './fechas'
import { CLIMAS, OCASIONES, type Categoria, type Clima, type Color, type Ocasion, type Perfil, type Prenda } from './tipos'

export interface Uso {
  veces: number
  ultimo: string
}

export interface Contexto {
  hoy: string
  ocasion?: Ocasion
  clima?: Clima
  perfil: Perfil
  usos: Map<string, Uso>
  /** Prendas que eligió la persona: siempre se conservan. */
  fijas?: string[]
  /** Combinaciones que no se deben repetir, como claves de `claveOutfit`. */
  evitar?: Set<string>
  /** Prendas ya comprometidas en días cercanos. */
  ocupadas?: Set<string>
  azar?: () => number
  /** Colores que pidió: basta con que alguna prenda lo lleve. */
  quiere?: Color[]
  conAbrigo?: boolean
}

export interface Sugerencia {
  prendas: Prenda[]
  razones: string[]
}

export const claveOutfit = (ids: string[]) => [...ids].sort().join()

const NEUTROS: Color[] = ['negro', 'blanco', 'gris', 'beige', 'café', 'mezclilla']
const OSCUROS: Color[] = ['negro', 'café', 'azul', 'mezclilla', 'morado']
const COMBINAN: [Color, Color][] = [
  ['azul', 'amarillo'], ['azul', 'naranja'], ['azul', 'rosa'], ['azul', 'rojo'], ['rosa', 'rojo'],
  ['rosa', 'verde'], ['morado', 'amarillo'], ['morado', 'rosa'], ['verde', 'amarillo'], ['naranja', 'rosa'],
]

/** Un neutro va con todo; dos colores fuertes solo suman si combinan. */
function puntosColor(a: Color, b: Color): number {
  if (NEUTROS.includes(a) || NEUTROS.includes(b)) return a === b ? 0.5 : 1
  if (a === b) return 1
  return COMBINAN.some(([x, y]) => (x === a && y === b) || (x === b && y === a)) ? 1.5 : -3
}

const promedio = (n: number[]) => (n.length ? n.reduce((a, b) => a + b, 0) / n.length : 0)
const conEstampado = (p: Prenda) => p.estampado !== '' && p.estampado !== 'liso'

function tallaEsperada(p: Prenda, perfil: Perfil): string {
  return { arriba: perfil.tallaArriba, abrigo: perfil.tallaArriba, abajo: perfil.tallaAbajo, vestido: perfil.tallaVestido, calzado: perfil.tallaCalzado, accesorio: '', otro: '' }[p.categoria]
}
const mismaTalla = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

function puntosPrenda(p: Prenda, c: Contexto): number {
  let n = 0
  if (c.ocasion && p.ocasiones.length) n += p.ocasiones.includes(c.ocasion) ? 2 : -5
  if (c.clima && p.climas.length) n += p.climas.includes(c.clima) ? 1.5 : -5
  if (p.favorita) n += 0.8
  const uso = c.usos.get(p.id)
  // El calzado y los accesorios se repiten sin problema; la ropa no tanto.
  const pesa = p.categoria === 'calzado' || p.categoria === 'accesorio' || p.categoria === 'abrigo' ? 0.3 : 1
  const dias = uso ? diasEntre(uso.ultimo, c.hoy) : Infinity
  if (dias < 4) n -= 3 * pesa
  else if (dias < 8) n -= 1.2 * pesa
  else if (dias > 45) n += 0.6
  if (c.ocupadas?.has(p.id)) n -= 4 * pesa
  const talla = tallaEsperada(p, c.perfil)
  if (talla && p.talla && !mismaTalla(talla, p.talla)) n -= 1
  return n
}

function puntosPar(a: Prenda, b: Prenda): number {
  let n = promedio(a.colores.flatMap((x) => b.colores.map((y) => puntosColor(x, y))))
  if (conEstampado(a) && conEstampado(b)) n -= 2
  return n
}

/**
 * Reglas suaves de proporción. Solo desempatan: ninguna descarta una prenda.
 * Con la cadera más ancha que el busto se lleva la atención arriba; con el busto más ancho, abajo.
 */
function puntosSilueta(prendas: Prenda[], perfil: Perfil): { nota: number; razon?: string } {
  const arriba = prendas.find((p) => p.categoria === 'arriba')
  const abajo = prendas.find((p) => p.categoria === 'abajo')
  let nota = 0
  let razon: string | undefined
  if (arriba?.corte && abajo?.corte) {
    if (arriba.corte === 'holgado' && abajo.corte === 'holgado') nota -= 1
    else if (arriba.corte !== abajo.corte) {
      nota += 0.6
      razon = 'Equilibra un corte más suelto con otro más ceñido'
    }
  }
  if (!perfil.usarMedidas) return { nota, razon }
  const { busto, cintura, cadera, estatura } = perfil
  if (cintura && cadera && cintura / cadera < 0.8 && prendas.some((p) => p.detalles.includes('cintura') || p.detalles.includes('tiroAlto'))) {
    nota += 0.8
    razon = 'Define la cintura, según tus medidas'
  }
  if (estatura && estatura < 165 && abajo?.detalles.includes('tiroAlto')) {
    nota += 0.5
    razon = 'El tiro alto alarga la pierna, según tus medidas'
  }
  if (busto && cadera && arriba && abajo && Math.abs(cadera - busto) >= 6) {
    const [llamativa, discreta] = cadera > busto ? [arriba, abajo] : [abajo, arriba]
    const resalta = conEstampado(llamativa) || llamativa.colores.some((c) => !OSCUROS.includes(c))
    if (resalta && !conEstampado(discreta) && discreta.colores.some((c) => OSCUROS.includes(c))) nota += 0.7
  }
  return { nota, razon }
}

function puntuar(prendas: Prenda[], c: Contexto): number {
  const pares: number[] = []
  for (let i = 0; i < prendas.length; i++) for (let j = i + 1; j < prendas.length; j++) pares.push(puntosPar(prendas[i], prendas[j]))
  let n = promedio(prendas.map((p) => puntosPrenda(p, c))) + promedio(pares) + puntosSilueta(prendas, c.perfil).nota
  const abrigo = prendas.some((p) => p.categoria === 'abrigo')
  if (c.quiere?.length) n += prendas.some((p) => p.colores.some((x) => c.quiere!.includes(x))) ? 4 : 0
  if (c.conAbrigo) n += abrigo ? 5 : 0
  if (c.clima === 'frio') n += abrigo ? 2 : 0
  if (c.clima === 'calor' && abrigo) n -= 4
  return n
}

export function razonesDe(prendas: Prenda[], c: Contexto): string[] {
  const r: string[] = []
  const { ocasion, clima } = c
  if (ocasion && prendas.filter((p) => p.ocasiones.includes(ocasion)).length >= Math.ceil(prendas.length / 2)) r.push(`Va con la ocasión: ${OCASIONES[ocasion].toLowerCase()}`)
  if (clima && prendas.filter((p) => p.climas.includes(clima)).length >= Math.ceil(prendas.length / 2)) r.push(`Buena para clima ${CLIMAS[clima].toLowerCase()}`)
  const silueta = puntosSilueta(prendas, c.perfil)
  if (silueta.razon) r.push(silueta.razon)
  const colores = [...new Set(prendas.flatMap((p) => p.colores))]
  const fuertes = colores.filter((x) => !NEUTROS.includes(x))
  if (colores.length > 1 && fuertes.length === 0) r.push('Colores neutros que combinan entre sí')
  else if (fuertes.length === 1 && colores.length > 1) r.push(`El ${fuertes[0]} resalta sobre tonos neutros`)
  else if (fuertes.length === 2 && puntosColor(fuertes[0], fuertes[1]) > 0) r.push(`Combina ${fuertes[0]} con ${fuertes[1]}`)
  const olvidada = prendas.find((p) => { const u = c.usos.get(p.id); return u && diasEntre(u.ultimo, c.hoy) > 45 })
  if (olvidada) r.push(`Hace tiempo que no usas: ${olvidada.nombre}`)
  return r.slice(0, 3)
}

const ANCHO = 60

/** Propone hasta `cuantas` combinaciones, de mejor a peor. Devuelve vacío si faltan prendas básicas limpias. */
export function recomendar(closet: Prenda[], c: Contexto, cuantas = 1): Sugerencia[] {
  const azar = c.azar ?? Math.random
  const fijas = closet.filter((p) => c.fijas?.includes(p.id))
  const disponibles = closet.filter((p) => !p.porLavar)
  const de = (cat: Categoria) => {
    const elegidas = fijas.filter((p) => p.categoria === cat)
    return elegidas.length ? elegidas : disponibles.filter((p) => p.categoria === cat)
  }
  const fija = (cat: Categoria) => fijas.some((p) => p.categoria === cat)
  const nota = new Map<string, number>()
  const calificar = (o: Prenda[]) => {
    const k = claveOutfit(o.map((p) => p.id))
    if (!nota.has(k)) nota.set(k, puntuar(o, c) + azar() * 0.9)
    return nota.get(k)!
  }
  const mejores = (lista: Prenda[][]) => lista.sort((a, b) => calificar(b) - calificar(a)).slice(0, ANCHO)

  const conjuntos = fija('vestido') ? [] : de('arriba').flatMap((a) => de('abajo').map((b) => [a, b]))
  const vestidos = fija('arriba') || fija('abajo') ? [] : de('vestido').map((v) => [v])
  // Se recortan por separado para que un clóset con muchos conjuntos no esconda los vestidos.
  let lista = [...mejores(conjuntos), ...mejores(vestidos)]
  if (lista.length === 0) return []

  for (const cat of ['calzado', 'abrigo', 'accesorio'] as const) {
    const opciones = de(cat)
    if (opciones.length === 0) continue
    const extendidas = lista.flatMap((o) => opciones.map((p) => [...o, p]))
    // El calzado siempre va; lo demás solo cuando mejora la combinación.
    lista = mejores(cat === 'calzado' || fija(cat) ? extendidas : [...lista, ...extendidas])
  }
  // Varios accesorios o prendas sin clasificar elegidos a mano no caben en el paso anterior.
  lista = lista.map((o) => [...o, ...fijas.filter((p) => !o.includes(p))])

  const elegidas: Prenda[][] = []
  const vistas = new Set(c.evitar)
  const orden = mejores(lista)
  const bases = new Set<string>()
  const baseDe = (o: Prenda[]) => claveOutfit(o.filter((p) => ['arriba', 'abajo', 'vestido'].includes(p.categoria)).map((p) => p.id))
  // Primero opciones distintas de verdad; después, si faltan, las que solo cambian zapatos o accesorios.
  for (const repetir of [false, true]) {
    for (const o of orden) {
      if (elegidas.length === cuantas) break
      const k = claveOutfit(o.map((p) => p.id))
      // Una opción muy por debajo de la mejor ya no va con el plan: mejor repetir la base.
      if (vistas.has(k) || (!repetir && (bases.has(baseDe(o)) || calificar(o) < calificar(orden[0]) - 1.8))) continue
      vistas.add(k)
      bases.add(baseDe(o))
      elegidas.push(o)
    }
  }
  return elegidas.map((prendas) => ({ prendas, razones: razonesDe(prendas, c) }))
}

/** Cambia una prenda por la mejor que quede y conserva las demás. Devuelve null si no hay otra. */
export function cambiarPrenda(closet: Prenda[], prendas: Prenda[], vieja: Prenda, c: Contexto, descartadas: Set<string>): Prenda[] | null {
  const resto = prendas.filter((p) => p.id !== vieja.id)
  const libre = (p: Prenda) => !p.porLavar && !descartadas.has(p.id) && !prendas.includes(p)
  if (vieja.categoria === 'vestido') {
    const opciones = closet.filter((p) => resto.includes(p) || (libre(p) && ['vestido', 'arriba', 'abajo'].includes(p.categoria)))
    return recomendar(opciones, { ...c, fijas: resto.map((p) => p.id), evitar: undefined })[0]?.prendas ?? null
  }
  const nota = (p: Prenda) => puntuar([...resto, p], c)
  const [mejor] = closet.filter((p) => libre(p) && p.categoria === vieja.categoria).map((p) => [p, nota(p)] as const).sort((a, b) => b[1] - a[1])
  return mejor ? [...resto, mejor[0]] : null
}
