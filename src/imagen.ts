const LADO = 900
/** Un documento de Firestore admite 1 MB; se deja margen para el resto. */
const MAXIMO = 700_000

const aTexto = (blob: Blob) => new Promise<string>((listo, falla) => {
  const lector = new FileReader()
  lector.onload = () => listo(lector.result as string)
  lector.onerror = () => falla(lector.error)
  lector.readAsDataURL(blob)
})

/** Reduce la foto en el dispositivo y la devuelve lista para guardar. */
export async function prepararFoto(original: Blob): Promise<string> {
  const mapa = await createImageBitmap(original)
  for (let lado = LADO; lado > 300; lado *= 0.75) {
    const escala = Math.min(1, lado / Math.max(mapa.width, mapa.height))
    const lienzo = document.createElement('canvas')
    lienzo.width = Math.max(1, Math.round(mapa.width * escala))
    lienzo.height = Math.max(1, Math.round(mapa.height * escala))
    const c = lienzo.getContext('2d')!
    // JPEG no admite transparencia y la pintaría de negro.
    c.fillStyle = '#fff'
    c.fillRect(0, 0, lienzo.width, lienzo.height)
    c.drawImage(mapa, 0, 0, lienzo.width, lienzo.height)
    // Safari no crea WebP y devuelve PNG, por eso se comprueba el tipo.
    let blob = await new Promise<Blob | null>((r) => lienzo.toBlob(r, 'image/webp', 0.82))
    if (blob?.type !== 'image/webp') blob = await new Promise<Blob | null>((r) => lienzo.toBlob(r, 'image/jpeg', 0.84))
    if (!blob) break
    const datos = await aTexto(blob)
    if (datos.length < MAXIMO) return datos
  }
  throw new Error('No se pudo preparar la foto.')
}
