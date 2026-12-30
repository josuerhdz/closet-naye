import { COLORES, NOMBRES_COLOR, type Color } from './tipos'

/** Compara en Lab, donde la distancia se parece a la que ve el ojo. */
export function aLab(r: number, g: number, b: number): [number, number, number] {
  const [R, G, B] = [r, g, b].map((v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4 })
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116)
  const x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047)
  const y = f(0.2126 * R + 0.7152 * G + 0.0722 * B)
  const z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883)
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)]
}

const PALETA = NOMBRES_COLOR.map((nombre) => {
  const n = parseInt(COLORES[nombre].slice(1), 16)
  return { nombre, lab: aLab(n >> 16, (n >> 8) & 255, n & 255) }
})

export function colorCercano(r: number, g: number, b: number): Color {
  const lab = aLab(r, g, b)
  const d = (o: number[]) => (o[0] - lab[0]) ** 2 * 0.6 + (o[1] - lab[1]) ** 2 + (o[2] - lab[2]) ** 2
  return PALETA.reduce((a, c) => (d(c.lab) < d(a.lab) ? c : a)).nombre
}

/** Uno o dos colores principales del centro de la foto, donde suele estar la prenda. */
export async function detectarColores(src: string): Promise<Color[]> {
  const imagen = new Image()
  imagen.src = src
  await imagen.decode()
  const lado = 40
  const lienzo = document.createElement('canvas')
  lienzo.width = lienzo.height = lado
  const c = lienzo.getContext('2d', { willReadFrequently: true })!
  const { naturalWidth: w, naturalHeight: h } = imagen
  c.drawImage(imagen, w * 0.3, h * 0.25, w * 0.4, h * 0.5, 0, 0, lado, lado)
  const { data } = c.getImageData(0, 0, lado, lado)
  const votos = new Map<Color, number>()
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue
    const nombre = colorCercano(data[i], data[i + 1], data[i + 2])
    votos.set(nombre, (votos.get(nombre) ?? 0) + 1)
  }
  const orden = [...votos].sort((a, b) => b[1] - a[1])
  const total = orden.reduce((n, [, v]) => n + v, 0)
  return orden.filter(([, v], i) => i === 0 || v / total > 0.28).slice(0, 2).map(([nombre]) => nombre)
}
