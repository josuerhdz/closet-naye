export type Categoria = 'arriba' | 'abajo' | 'vestido' | 'abrigo' | 'calzado' | 'accesorio'

export interface Prenda {
  id: string
  nombre: string
  categoria: Categoria
  colores: string[]
  /** Identificador de la foto en Drive. La imagen nunca se copia al repositorio. */
  driveFileId: string
}

export interface Outfit {
  id: string
  nombre: string
  prendaIds: string[]
}
