import { doc, getDoc } from 'firebase/firestore'
import { cargarFoto } from './drive'
import { db } from './firebase'
import { claveOutfit } from './recomendar'
import type { Prenda } from './tipos'

/**
 * Probador con IA: demostración pública y gratuita de FASHN VTON 1.5 en Hugging Face.
 * Aquí es el único lugar de la app donde una foto sale a un servicio externo de IA,
 * por eso solo se llama cuando la persona aceptó y pulsó el botón.
 */
const SERVICIO = 'https://fashn-ai-fashn-vton-1-5.hf.space/gradio_api'
const RESULTADOS = 'closet-naye-probador'
export const ID_MODELO = 'modelo'

const TIPO = { arriba: 'tops', abajo: 'bottoms', vestido: 'one-pieces' } as const
type Probable = keyof typeof TIPO
const ORDEN: Probable[] = ['vestido', 'abajo', 'arriba']

/** El servicio pone una prenda a la vez y no admite calzado, accesorios ni dibujos. */
export const probables = (prendas: Prenda[]): Prenda[] =>
  ORDEN.flatMap((c) => prendas.filter((p) => p.categoria === c && !p.silueta))

export async function leerModelo(): Promise<string | null> {
  const datos: unknown = (await getDoc(doc(db, 'fotos', ID_MODELO))).get('datos')
  return typeof datos === 'string' && /^data:image\/(webp|jpeg);base64,/.test(datos) ? datos : null
}

async function subir(foto: Blob): Promise<string> {
  const cuerpo = new FormData()
  // Nombre neutro: el del archivo original podría decir algo personal.
  cuerpo.append('files', foto, `foto.${foto.type === 'image/png' ? 'png' : foto.type === 'image/webp' ? 'webp' : 'jpg'}`)
  const r = await fetch(`${SERVICIO}/upload`, { method: 'POST', body: cuerpo })
  if (!r.ok) throw new Error('El probador no respondió. Inténtalo más tarde.')
  const [ruta] = await r.json()
  return ruta
}

export const LIMITE = 'Se acabó el tiempo gratis del probador por hoy, o está muy ocupado. Inténtalo más tarde.'

/** Lee la respuesta por eventos del servicio. */
export function leerEventos(texto: string): { path: string; url: string } | null {
  const bien = texto.match(/event: complete\r?\ndata: (.*)/)
  if (!bien) return null
  const [imagen] = JSON.parse(bien[1])
  return imagen?.path && imagen.url ? imagen : null
}

async function poner(persona: string, prenda: string, categoria: string, puesta: boolean, senal: AbortSignal) {
  const archivo = (path: string) => ({ path, meta: { _type: 'gradio.FileData' } })
  const r = await fetch(`${SERVICIO}/call/try_on`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: senal,
    // Pasos, guía, semilla y modo sin recorte, según los valores sugeridos por el modelo.
    body: JSON.stringify({ data: [archivo(persona), archivo(prenda), categoria, puesta ? 'model' : 'flat-lay', 30, 1.5, 42, true] }),
  })
  if (!r.ok) throw new Error(LIMITE)
  const { event_id } = await r.json()
  const eventos = await fetch(`${SERVICIO}/call/try_on/${event_id}`, { signal: senal })
  const imagen = leerEventos(await eventos.text())
  if (!imagen) throw new Error(LIMITE)
  if (new URL(imagen.url).origin !== new URL(SERVICIO).origin) throw new Error('El probador dio una respuesta inesperada.')
  return imagen
}

const claveDe = (modelo: string, prendas: Prenda[]) => {
  // Si cambia su foto o la de una prenda, el resultado guardado ya no sirve.
  let suma = 0
  for (let i = 0; i < modelo.length; i += 97) suma = (suma * 31 + modelo.charCodeAt(i)) | 0
  return `/probador/${suma >>> 0}/${claveOutfit(prendas.map((p) => `${p.id}@${p.modificado}`))}`
}

export async function yaProbado(modelo: string, prendas: Prenda[]): Promise<Blob | null> {
  const r = await (await caches.open(RESULTADOS)).match(claveDe(modelo, prendas))
  return r ? r.blob() : null
}

/** Pone las prendas una por una sobre la foto. `puestas` son las que en su foto trae alguien. Avisa del avance para no dejar la espera en blanco. */
export async function probar(modelo: string, prendas: Prenda[], puestas: string[], scriptUrl: string | null, senal: AbortSignal, avance: (hechas: number, parcial?: string) => void): Promise<Blob> {
  const fotos = await Promise.all(prendas.map(async (p) => (await fetch(await cargarFoto(scriptUrl, p.id, p.modificado))).blob()))
  let persona = await subir(await (await fetch(modelo)).blob())
  let url = ''
  for (const [i, p] of prendas.entries()) {
    avance(i, url || undefined)
    const imagen = await poner(persona, await subir(fotos[i]), TIPO[p.categoria as Probable], puestas.includes(p.id), senal)
    persona = imagen.path
    url = imagen.url
  }
  const r = await fetch(url, { signal: senal })
  if (!r.ok) throw new Error('No se pudo descargar el resultado. Inténtalo de nuevo.')
  const final = await r.blob()
  await (await caches.open(RESULTADOS)).put(claveDe(modelo, prendas), new Response(final))
  return final
}

export const olvidarPruebas = () => caches.delete(RESULTADOS)
