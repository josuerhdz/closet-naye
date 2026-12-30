import { hoy, sumarDias } from './fechas'
import { SIN_ETIQUETAS, type Cita, type Etiquetas, type Outfit, type Perfil, type Prenda, type Silueta } from './tipos'

const p = (id: string, silueta: Silueta, etiquetas: Partial<Etiquetas>): Prenda => ({
  ...SIN_ETIQUETAS, estampado: 'liso', corte: 'regular', ...etiquetas, id: `ejemplo-${id}`, silueta, modificado: 0,
})

export const PRENDAS_EJEMPLO: Prenda[] = [
  p('blusa-rosa', 'blusa', { nombre: 'Blusa rosa', categoria: 'arriba', colores: ['rosa'], talla: 'S', ocasiones: ['casual', 'trabajo', 'cita'], climas: ['calor', 'templado'], favorita: true }),
  p('playera-blanca', 'playera', { nombre: 'Playera blanca', categoria: 'arriba', colores: ['blanco'], talla: 'S', ocasiones: ['casual', 'deporte'], climas: ['calor', 'templado'] }),
  p('playera-rayas', 'playera', { nombre: 'Playera de rayas', categoria: 'arriba', colores: ['azul'], talla: 'S', estampado: 'rayas', ocasiones: ['casual'], climas: ['calor', 'templado'] }),
  p('playera-negra', 'playera', { nombre: 'Playera negra', categoria: 'arriba', colores: ['negro'], talla: 'M', corte: 'holgado', ocasiones: ['casual', 'deporte'], climas: ['calor', 'templado'] }),
  p('sueter-verde', 'sueter', { nombre: 'Suéter verde', categoria: 'arriba', colores: ['verde'], talla: 'M', corte: 'holgado', ocasiones: ['casual', 'trabajo'], climas: ['frio', 'templado'] }),
  p('sueter-beige', 'sueter', { nombre: 'Suéter beige', categoria: 'arriba', colores: ['beige'], talla: 'S', ocasiones: ['casual', 'trabajo', 'cita'], climas: ['frio'] }),
  p('blusa-blanca', 'blusa', { nombre: 'Blusa blanca formal', categoria: 'arriba', colores: ['blanco'], talla: 'S', detalles: ['cintura'], ocasiones: ['trabajo', 'formal'], climas: ['calor', 'templado', 'frio'] }),
  p('top-negro', 'top', { nombre: 'Top negro', categoria: 'arriba', colores: ['negro'], talla: 'S', corte: 'ajustado', detalles: ['corto', 'brillo'], ocasiones: ['fiesta', 'cita'], climas: ['calor', 'templado'] }),
  p('top-deporte', 'top', { nombre: 'Top deportivo', categoria: 'arriba', colores: ['morado'], talla: 'S', corte: 'ajustado', ocasiones: ['deporte'], climas: ['calor', 'templado'] }),
  p('jeans-rectos', 'pantalon', { nombre: 'Jeans rectos', categoria: 'abajo', colores: ['mezclilla'], talla: 'M', detalles: ['tiroAlto'], ocasiones: ['casual', 'cita'], climas: ['templado', 'frio'], favorita: true }),
  p('pantalon-negro', 'pantalon', { nombre: 'Pantalón negro', categoria: 'abajo', colores: ['negro'], talla: 'M', corte: 'ajustado', detalles: ['tiroAlto', 'cintura'], ocasiones: ['trabajo', 'formal', 'fiesta', 'cita'], climas: ['templado', 'frio'] }),
  p('pantalon-beige', 'pantalon', { nombre: 'Pantalón beige', categoria: 'abajo', colores: ['beige'], talla: 'M', corte: 'holgado', ocasiones: ['trabajo', 'casual'], climas: ['calor', 'templado'] }),
  p('leggings', 'pantalon', { nombre: 'Leggings', categoria: 'abajo', colores: ['negro'], talla: 'M', corte: 'ajustado', ocasiones: ['deporte'], climas: ['calor', 'templado', 'frio'] }),
  p('falda-cafe', 'falda', { nombre: 'Falda café', categoria: 'abajo', colores: ['café'], talla: 'M', detalles: ['cintura'], ocasiones: ['trabajo', 'cita'], climas: ['templado', 'calor'] }),
  p('falda-cuadros', 'falda', { nombre: 'Falda de cuadros', categoria: 'abajo', colores: ['rojo'], talla: 'M', estampado: 'cuadros', detalles: ['tiroAlto'], ocasiones: ['casual', 'cita'], climas: ['templado', 'frio'] }),
  p('short', 'short', { nombre: 'Short de mezclilla', categoria: 'abajo', colores: ['mezclilla'], talla: 'M', ocasiones: ['casual'], climas: ['calor'], porLavar: true }),
  p('vestido-rojo', 'vestido', { nombre: 'Vestido rojo', categoria: 'vestido', colores: ['rojo'], talla: 'M', corte: 'ajustado', detalles: ['cintura'], ocasiones: ['fiesta', 'cita', 'formal'], climas: ['calor', 'templado'], favorita: true }),
  p('vestido-azul', 'vestido', { nombre: 'Vestido azul', categoria: 'vestido', colores: ['azul'], talla: 'M', detalles: ['cintura'], ocasiones: ['trabajo', 'formal'], climas: ['templado', 'calor'] }),
  p('vestido-flores', 'vestido', { nombre: 'Vestido de flores', categoria: 'vestido', colores: ['verde'], talla: 'M', corte: 'holgado', estampado: 'flores', ocasiones: ['casual', 'cita'], climas: ['calor'] }),
  p('chamarra', 'chamarra', { nombre: 'Chamarra de mezclilla', categoria: 'abrigo', colores: ['mezclilla'], talla: 'M', ocasiones: ['casual', 'cita'], climas: ['templado', 'frio'] }),
  p('abrigo-beige', 'abrigo', { nombre: 'Abrigo beige', categoria: 'abrigo', colores: ['beige'], talla: 'M', detalles: ['largo'], ocasiones: ['trabajo', 'formal', 'cita', 'casual'], climas: ['frio'] }),
  p('saco-negro', 'abrigo', { nombre: 'Saco negro', categoria: 'abrigo', colores: ['negro'], talla: 'M', ocasiones: ['trabajo', 'formal', 'fiesta'], climas: ['templado', 'frio'] }),
  p('tenis', 'tenis', { nombre: 'Tenis blancos', categoria: 'calzado', colores: ['blanco'], ocasiones: ['casual', 'deporte'], climas: ['calor', 'templado', 'frio'] }),
  p('botas', 'botas', { nombre: 'Botas cafés', categoria: 'calzado', colores: ['café'], ocasiones: ['casual', 'trabajo', 'cita'], climas: ['frio', 'templado'] }),
  p('tacones-negros', 'tacones', { nombre: 'Tacones negros', categoria: 'calzado', colores: ['negro'], ocasiones: ['fiesta', 'formal', 'trabajo', 'cita'], climas: ['calor', 'templado', 'frio'] }),
  p('tacones-beige', 'tacones', { nombre: 'Tacones beige', categoria: 'calzado', colores: ['beige'], ocasiones: ['formal', 'trabajo', 'cita', 'fiesta'], climas: ['calor', 'templado'] }),
  p('bolsa-amarilla', 'bolsa', { nombre: 'Bolsa amarilla', categoria: 'accesorio', colores: ['amarillo'], ocasiones: ['casual', 'cita'], climas: [] }),
  p('bolsa-negra', 'bolsa', { nombre: 'Bolsa negra', categoria: 'accesorio', colores: ['negro'], ocasiones: ['trabajo', 'formal', 'fiesta', 'cita'], climas: [] }),
  p('lentes', 'lentes', { nombre: 'Lentes de sol', categoria: 'accesorio', colores: ['negro'], ocasiones: ['casual'], climas: ['calor'] }),
  p('collar', 'collar', { nombre: 'Collar dorado', categoria: 'accesorio', colores: ['amarillo'], detalles: ['brillo'], ocasiones: ['fiesta', 'formal', 'cita'], climas: [] }),
]

const ids = (...n: string[]) => n.map((x) => `ejemplo-${x}`)

export const OUTFITS_EJEMPLO: Outfit[] = [
  { id: 'ejemplo-o1', nombre: 'Domingo de café', prendaIds: ids('blusa-rosa', 'jeans-rectos', 'tenis', 'bolsa-amarilla'), creado: 3 },
  { id: 'ejemplo-o2', nombre: 'Cena', prendaIds: ids('vestido-rojo', 'saco-negro', 'tacones-negros', 'collar'), creado: 2 },
  { id: 'ejemplo-o3', nombre: 'Oficina', prendaIds: ids('blusa-blanca', 'pantalon-negro', 'tacones-beige', 'bolsa-negra'), creado: 1 },
]

/** Relativa a hoy para que el calendario de ejemplo siempre tenga algo cerca. */
export function citasEjemplo(dia = hoy()): Cita[] {
  const c = (n: number, id: string, resto: Partial<Cita>): Cita => ({
    id: `ejemplo-${id}`, fecha: sumarDias(dia, n), titulo: '', ocasion: 'casual', especial: false, prendaIds: [], notas: '', usado: false, ...resto,
  })
  return [
    c(-70, 'c1', { prendaIds: ids('sueter-verde', 'falda-cafe', 'botas'), usado: true }),
    c(-9, 'c2', { prendaIds: ids('playera-rayas', 'jeans-rectos', 'tenis'), usado: true }),
    c(-2, 'c3', { titulo: 'Oficina', ocasion: 'trabajo', prendaIds: ids('blusa-blanca', 'pantalon-negro', 'tacones-beige'), usado: true }),
    c(1, 'c4', { titulo: 'Café con amigas', prendaIds: ids('blusa-rosa', 'jeans-rectos', 'tenis', 'bolsa-amarilla') }),
    c(5, 'c5', { titulo: 'Cumpleaños de mamá', ocasion: 'fiesta', especial: true, notas: 'Comprar regalo' }),
    c(18, 'c6', { titulo: 'Boda', ocasion: 'formal', especial: true, prendaIds: ids('vestido-rojo', 'tacones-negros', 'collar') }),
  ]
}

/** Medidas inventadas para la demostración. */
export const PERFIL_EJEMPLO: Perfil = {
  busto: 90, cintura: 70, cadera: 96, estatura: 165,
  tallaArriba: 'S', tallaAbajo: 'M', tallaVestido: 'M', tallaCalzado: '', usarMedidas: true, ciudad: null,
}
