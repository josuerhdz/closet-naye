import type { Color, Corte, Detalle, Estampado, Etiquetas } from './tipos'

const normal = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

const COLOR: [Color, RegExp][] = [
  ['mezclilla', /mezclilla|denim/],
  ['negro', /\bnegr[oa]s?\b|\bblack\b/],
  ['blanco', /\bblanc[oa]s?\b|\bwhite\b|\bcrudo\b/],
  ['gris', /\bgris(es)?\b|\bgr[ae]y\b/],
  ['beige', /\bbeige\b|\barena\b|\bcamel\b|\bkhaki\b|\bcrema\b/],
  ['café', /\bcafes?\b|\bmarron(es)?\b|\bbrown\b|\bchocolate\b/],
  ['azul', /\bazul(es)?\b|\bblue\b|\bmarino\b|\bnavy\b/],
  ['rojo', /\broj[oa]s?\b|\bred\b|\bvino\b|\bburgundy\b/],
  ['rosa', /\brosas?\b|\bpink\b|\bfucsia\b/],
  ['verde', /\bverdes?\b|\bgreen\b|\bolivo\b/],
  ['amarillo', /\bamarill[oa]s?\b|\byellow\b|\bmostaza\b/],
  ['morado', /\bmorad[oa]s?\b|\blilas?\b|\bpurple\b|\bviolet[a]?\b/],
  ['naranja', /\bnaranjas?\b|\borange\b/],
]
const CORTE: [Corte, RegExp][] = [
  ['holgado', /holgad|oversize|\bloose\b|\bbaggy\b|\bwide leg\b/],
  ['ajustado', /ajustad|entallad|\bslim\b|skinny|\bfitted\b|bodycon/],
]
const ESTAMPADO: [Estampado, RegExp][] = [
  ['rayas', /\brayas?\b|\bstriped?\b/],
  ['flores', /\bflores\b|floral|floread/],
  ['cuadros', /\bcuadros\b|\bplaid\b|\bgingham\b/],
  ['liso', /\blis[oa]\b|\bsolid\b/],
]
const DETALLE: [Detalle, RegExp][] = [
  ['tiroAlto', /tiro alto|high waist/],
  ['corto', /\bcrop|\bmini\b/],
  ['largo', /\bmaxi\b|\blarg[oa]\b(?! manga)|\blong\b(?! sleeve)/],
  ['brillo', /lentejuela|brillos|sequin|glitter|satin/],
  ['cintura', /cinturon|\bbelted\b/],
]

const hallar = <T,>(lista: [T, RegExp][], texto: string) => lista.filter(([, r]) => r.test(texto)).map(([v]) => v)

/** Etiquetas que se deducen de lo que escribió la tienda. Siempre se pueden corregir. */
export function leerPistas({ nombre, color }: { nombre: string; color: string }): Partial<Etiquetas> {
  // "Manga larga" describe la manga, no el largo de la prenda.
  const texto = normal(nombre).replace(/mangas? (larga|corta)s?|(long|short)[ -]sleeved?/g, ' ')
  const colores = hallar(COLOR, normal(color))
  return {
    colores: (colores.length ? colores : hallar(COLOR, texto)).slice(0, 2),
    corte: hallar(CORTE, texto)[0] ?? '',
    estampado: hallar(ESTAMPADO, texto)[0] ?? '',
    detalles: hallar(DETALLE, texto),
  }
}
