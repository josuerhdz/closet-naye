import type { Perfil } from './tipos'

/** Tabla genérica en centímetros (límite superior). Cada marca usa la suya, por eso solo orienta. */
const TABLA = [
  { talla: 'XS', busto: 84, cintura: 66, cadera: 92 },
  { talla: 'S', busto: 89, cintura: 71, cadera: 97 },
  { talla: 'M', busto: 94, cintura: 76, cadera: 102 },
  { talla: 'L', busto: 100, cintura: 82, cadera: 108 },
  { talla: 'XL', busto: 107, cintura: 89, cadera: 115 },
]

export function tallasOrientativas(p: Pick<Perfil, 'busto' | 'cintura' | 'cadera'>) {
  const de = (...medidas: ('busto' | 'cintura' | 'cadera')[]) => {
    if (medidas.some((m) => !p[m])) return ''
    return TABLA.find((f) => medidas.every((m) => p[m]! <= f[m]))?.talla ?? 'XXL'
  }
  return { arriba: de('busto'), abajo: de('cintura', 'cadera'), vestido: de('busto', 'cintura', 'cadera') }
}
