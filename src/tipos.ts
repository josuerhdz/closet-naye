export const CATEGORIAS = ['arriba', 'abajo', 'vestido', 'abrigo', 'calzado', 'accesorio', 'otro'] as const
export type Categoria = (typeof CATEGORIAS)[number]

export const NOMBRE_CATEGORIA: Record<Categoria, string> = {
  arriba: 'Blusas y playeras',
  abajo: 'Pantalones y faldas',
  vestido: 'Vestidos',
  abrigo: 'Abrigos y chamarras',
  calzado: 'Zapatos',
  accesorio: 'Accesorios',
  otro: 'Sin clasificar',
}

export const COLORES = {
  negro: '#26222b',
  blanco: '#fbfaf7',
  gris: '#9a979f',
  beige: '#dcc7a5',
  café: '#7a4e33',
  mezclilla: '#56749c',
  azul: '#2f4fa8',
  rojo: '#c2313a',
  rosa: '#e79ab5',
  verde: '#5f8456',
  amarillo: '#ecc04a',
  morado: '#7d5aa6',
  naranja: '#dd7b3b',
} as const
export type Color = keyof typeof COLORES
export const NOMBRES_COLOR = Object.keys(COLORES) as Color[]

export const OCASIONES = { casual: 'Casual', trabajo: 'Trabajo', cita: 'Cita', fiesta: 'Fiesta', formal: 'Formal', deporte: 'Deporte' } as const
export type Ocasion = keyof typeof OCASIONES
export const CLIMAS = { calor: 'Calor', templado: 'Templado', frio: 'Frío' } as const
export type Clima = keyof typeof CLIMAS
export const CORTES = { ajustado: 'Ajustado', regular: 'Regular', holgado: 'Holgado' } as const
export type Corte = keyof typeof CORTES
export const ESTAMPADOS = { liso: 'Liso', rayas: 'Rayas', flores: 'Flores', cuadros: 'Cuadros', otro: 'Otro' } as const
export type Estampado = keyof typeof ESTAMPADOS
export const DETALLES = { cintura: 'Marca la cintura', tiroAlto: 'Tiro alto', corto: 'Corto o crop', largo: 'Largo', brillo: 'Con brillo' } as const
export type Detalle = keyof typeof DETALLES

export const claves = <T extends object>(o: T) => Object.keys(o) as (keyof T)[]

export type Silueta =
  | 'playera' | 'blusa' | 'sueter' | 'top' | 'pantalon' | 'falda' | 'short' | 'vestido'
  | 'chamarra' | 'abrigo' | 'tenis' | 'botas' | 'tacones' | 'bolsa' | 'lentes' | 'collar'

/** Todo lo que se puede cambiar de una prenda. Vacío significa "sin etiquetar". */
export interface Etiquetas {
  nombre: string
  categoria: Categoria
  colores: Color[]
  talla: string
  corte: Corte | ''
  estampado: Estampado | ''
  detalles: Detalle[]
  ocasiones: Ocasion[]
  climas: Clima[]
  notas: string
  favorita: boolean
  porLavar: boolean
}

export interface Prenda extends Etiquetas {
  /** El identificador de la foto en Drive, o uno propio si se agregó desde la app. */
  id: string
  /** Fecha de cambio de la foto, para no mostrar una versión vieja. */
  modificado: number
  /** Solo en las prendas de ejemplo, que se dibujan en vez de usar una foto. */
  silueta?: Silueta
  /** Página de la tienda de donde salió. */
  enlace?: string
}

export const SIN_ETIQUETAS: Etiquetas = {
  nombre: 'Prenda', categoria: 'otro', colores: [], talla: '', corte: '', estampado: '', detalles: [],
  ocasiones: [], climas: [], notas: '', favorita: false, porLavar: false,
}

export interface Outfit {
  id: string
  nombre: string
  prendaIds: string[]
  creado: number
}

/** Algo programado para un día: un outfit, una ocasión especial o ambos. */
export interface Cita {
  id: string
  /** Día local, AAAA-MM-DD. */
  fecha: string
  titulo: string
  ocasion: Ocasion
  especial: boolean
  prendaIds: string[]
  notas: string
  /** De aquí salen los usos de cada prenda. */
  usado: boolean
}

export interface Ciudad {
  nombre: string
  lat: number
  lon: number
}

/** Datos personales: viven solo en Firestore. No poner valores reales en el código. */
export interface Perfil {
  busto: number | null
  cintura: number | null
  cadera: number | null
  estatura: number | null
  tallaArriba: string
  tallaAbajo: string
  tallaVestido: string
  tallaCalzado: string
  usarMedidas: boolean
  ciudad: Ciudad | null
}

export const PERFIL_VACIO: Perfil = {
  busto: null, cintura: null, cadera: null, estatura: null,
  tallaArriba: '', tallaAbajo: '', tallaVestido: '', tallaCalzado: '', usarMedidas: true, ciudad: null,
}

export interface ConfigDrive {
  carpetaId: string
  scriptUrl: string
}
