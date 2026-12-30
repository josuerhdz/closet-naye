import type { Outfit, Prenda } from './tipos'

const p = (id: string, nombre: string, categoria: Prenda['categoria'], silueta: Prenda['silueta'], ...colores: Prenda['colores']): Prenda => ({
  id, nombre, categoria, silueta, colores, modificado: 0,
})

export const PRENDAS_EJEMPLO: Prenda[] = [
  p('e1', 'Blusa rosa', 'arriba', 'blusa', 'rosa'),
  p('e2', 'Playera blanca', 'arriba', 'playera', 'blanco'),
  p('e3', 'Suéter verde', 'arriba', 'sueter', 'verde'),
  p('e4', 'Playera negra', 'arriba', 'playera', 'negro'),
  p('e5', 'Jeans rectos', 'abajo', 'pantalon', 'mezclilla'),
  p('e6', 'Falda café', 'abajo', 'falda', 'café'),
  p('e7', 'Pantalón negro', 'abajo', 'pantalon', 'negro'),
  p('e8', 'Vestido rojo', 'vestido', 'vestido', 'rojo'),
  p('e9', 'Vestido azul', 'vestido', 'vestido', 'azul'),
  p('e10', 'Chamarra de mezclilla', 'abrigo', 'chamarra', 'mezclilla'),
  p('e11', 'Abrigo beige', 'abrigo', 'abrigo', 'beige'),
  p('e12', 'Tenis blancos', 'calzado', 'tenis', 'blanco'),
  p('e13', 'Botas cafés', 'calzado', 'botas', 'café'),
  p('e14', 'Bolsa amarilla', 'accesorio', 'bolsa', 'amarillo'),
  p('e15', 'Lentes de sol', 'accesorio', 'lentes', 'negro'),
]

export const OUTFITS_EJEMPLO: Outfit[] = [
  { id: 'o1', nombre: 'Domingo de café', prendaIds: ['e1', 'e5', 'e12', 'e14'], creado: 3 },
  { id: 'o2', nombre: 'Cena', prendaIds: ['e8', 'e11', 'e13'], creado: 2 },
  { id: 'o3', nombre: 'Oficina', prendaIds: ['e3', 'e7', 'e13', 'e15'], creado: 1 },
]
