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

export type Silueta =
  | 'playera' | 'blusa' | 'sueter' | 'pantalon' | 'falda' | 'vestido'
  | 'chamarra' | 'abrigo' | 'tenis' | 'botas' | 'bolsa' | 'lentes'

export interface Prenda {
  /** Es el identificador de la foto en Drive. La imagen nunca se copia al repositorio. */
  id: string
  nombre: string
  categoria: Categoria
  colores: Color[]
  /** Fecha de cambio de la foto, para no mostrar una versión vieja. */
  modificado: number
  /** Solo en las prendas de ejemplo. */
  silueta?: Silueta
}

export interface Outfit {
  id: string
  nombre: string
  prendaIds: string[]
  creado: number
}

export interface ConfigDrive {
  carpetaId: string
  scriptUrl: string
}
