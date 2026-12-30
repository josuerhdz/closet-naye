import type { Categoria, Color, Prenda } from './tipos'

const NEUTROS: Color[] = ['negro', 'blanco', 'gris', 'beige', 'café', 'mezclilla']
const COMBINAN: [Color, Color][] = [
  ['azul', 'amarillo'], ['azul', 'naranja'], ['azul', 'rosa'], ['azul', 'rojo'], ['rosa', 'rojo'],
  ['rosa', 'verde'], ['morado', 'amarillo'], ['morado', 'rosa'], ['verde', 'amarillo'], ['naranja', 'rosa'],
]

/** Un neutro va con todo; dos colores fuertes solo suman si combinan. */
function puntosPar(a: Color, b: Color): number {
  if (NEUTROS.includes(a) || NEUTROS.includes(b)) return a === b ? 0 : 1
  if (a === b) return 1
  return COMBINAN.some(([x, y]) => (x === a && y === b) || (x === b && y === a)) ? 2 : -3
}

export function puntuar(prendas: Prenda[]): number {
  let total = 0
  for (let i = 0; i < prendas.length; i++) {
    for (let j = i + 1; j < prendas.length; j++) {
      for (const a of prendas[i].colores) for (const b of prendas[j].colores) total += puntosPar(a, b)
    }
  }
  return total
}

/** Propone un outfit completo distinto al actual, o null si faltan prendas básicas. */
export function recomendar(closet: Prenda[], actual: string[], azar: () => number = Math.random): Prenda[] | null {
  const de = (c: Categoria) => closet.filter((p) => p.categoria === c)
  const una = (lista: Prenda[]) => lista[Math.floor(azar() * lista.length)]
  const [arriba, abajo, vestidos, abrigos, calzado, accesorios] = (
    ['arriba', 'abajo', 'vestido', 'abrigo', 'calzado', 'accesorio'] as const
  ).map(de)

  const hayConjunto = arriba.length > 0 && abajo.length > 0
  if (!hayConjunto && vestidos.length === 0) return null

  const clave = (ids: string[]) => [...ids].sort().join()
  const claveActual = clave(actual)
  let mejor: Prenda[] | null = null
  let mejorNota = -Infinity

  for (let i = 0; i < 40; i++) {
    const conVestido = vestidos.length > 0 && (!hayConjunto || azar() < 0.3)
    const propuesta = conVestido ? [una(vestidos)] : [una(arriba), una(abajo)]
    if (calzado.length) propuesta.push(una(calzado))
    if (abrigos.length && azar() < 0.4) propuesta.push(una(abrigos))
    if (accesorios.length && azar() < 0.6) propuesta.push(una(accesorios))
    if (clave(propuesta.map((p) => p.id)) === claveActual) continue
    const pares = (propuesta.length * (propuesta.length - 1)) / 2 || 1
    const nota = puntuar(propuesta) / pares + azar()
    if (nota > mejorNota) [mejor, mejorNota] = [propuesta, nota]
  }
  return mejor
}
