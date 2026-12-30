import { doc, getDoc } from 'firebase/firestore'
import { auth, db } from './firebase'
import type { Categoria, ConfigDrive } from './tipos'

export interface FotoDrive {
  id: string
  nombre: string
  carpeta: string
  modificado: number
}

const CACHE = 'closet-naye-fotos'
const URL_SCRIPT = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/

export const esUrlScript = (url: string) => URL_SCRIPT.test(url)

/** Acepta el enlace de la carpeta o su identificador. */
export function leerCarpetaId(texto: string): string | null {
  const limpio = texto.trim()
  const id = limpio.match(/\/folders\/([\w-]{10,})/)?.[1] ?? limpio.match(/^[\w-]{10,}$/)?.[0]
  return id ?? null
}

async function llamar<T>(scriptUrl: string, datos: object): Promise<T> {
  // El token identifica a la persona, así que solo se envía a un Apps Script de Google.
  if (!esUrlScript(scriptUrl)) throw new Error('El enlace de Apps Script no es válido.')
  const token = await auth.currentUser?.getIdToken()
  if (!token) throw new Error('Vuelve a iniciar sesión.')
  // Sin cabeceras propias: Apps Script no responde a la consulta previa de CORS.
  const respuesta = await fetch(scriptUrl, { method: 'POST', body: JSON.stringify({ ...datos, token }) })
  const cuerpo = await respuesta.json()
  if (cuerpo.error) throw new Error(cuerpo.error)
  return cuerpo as T
}

export const listarFotos = (config: ConfigDrive) =>
  llamar<{ carpeta: string; fotos: FotoDrive[] }>(config.scriptUrl, { accion: 'listar' })

// Apps Script atiende pocas llamadas a la vez; las demás esperan su turno.
let activas = 0
const espera: (() => void)[] = []
async function conTurno<T>(tarea: () => Promise<T>): Promise<T> {
  if (activas >= 4) await new Promise<void>((seguir) => espera.push(seguir))
  else activas++
  try {
    return await tarea()
  } finally {
    const siguiente = espera.shift()
    if (siguiente) siguiente()
    else activas--
  }
}

const enMemoria = new Map<string, Promise<string>>()

/** Las prendas agregadas desde la app guardan su foto en Firestore, no en Drive. */
export const esPropia = (id: string) => id.startsWith('propia-')

/** Deja lista una foto recién agregada, sin volver a descargarla. */
export function recordarFoto(id: string, modificado: number, datos: string) {
  enMemoria.set(`/foto/${id}?m=${modificado}`, Promise.resolve(datos))
}

const aBlob = (base64: string, tipo: string) => new Blob([Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))], { type: tipo })

async function descargar(scriptUrl: string | null, id: string): Promise<Blob> {
  if (esPropia(id)) {
    const datos: unknown = (await getDoc(doc(db, 'fotos', id))).get('datos')
    const partes = typeof datos === 'string' && datos.match(/^data:(image\/(?:webp|jpeg));base64,(.+)$/)
    if (!partes) throw new Error('Foto no disponible.')
    return aBlob(partes[2], partes[1])
  }
  if (!scriptUrl) throw new Error('Falta conectar Drive.')
  const { tipo, datos } = await conTurno(() => llamar<{ tipo: string; datos: string }>(scriptUrl, { accion: 'foto', id }))
  return aBlob(datos, tipo)
}

export interface ProductoTienda { nombre: string; color: string; descripcion: string; foto: Blob }

export async function leerTienda(scriptUrl: string, enlace: string): Promise<ProductoTienda> {
  const { tipo, datos, ...resto } = await llamar<Omit<ProductoTienda, 'foto'> & { tipo: string; datos: string }>(scriptUrl, { accion: 'tienda', enlace })
  return { ...resto, foto: aBlob(datos, tipo) }
}

export function cargarFoto(scriptUrl: string | null, id: string, modificado: number): Promise<string> {
  const clave = `/foto/${id}?m=${modificado}`
  const previa = enMemoria.get(clave)
  if (previa) return previa
  const nueva = (async () => {
    const cache = await caches.open(CACHE)
    const guardada = await cache.match(clave)
    if (guardada) return URL.createObjectURL(await guardada.blob())
    const blob = await descargar(scriptUrl, id)
    await cache.put(clave, new Response(blob))
    return URL.createObjectURL(blob)
  })()
  enMemoria.set(clave, nueva)
  nueva.catch(() => enMemoria.delete(clave))
  return nueva
}

/** Al salir no deben quedar fotos en el dispositivo. */
export async function borrarFotosGuardadas() {
  for (const url of enMemoria.values()) url.then(URL.revokeObjectURL, () => {})
  enMemoria.clear()
  await Promise.all([caches.delete(CACHE), caches.delete('closet-naye-probador')])
}

const PISTAS: [Categoria, RegExp][] = [
  ['vestido', /vestido|enterizo|jumpsuit|\bdress(es)?\b/],
  ['abrigo', /abrigo|chamarra|saco|blazer|cardigan|gabardina|\bcoat|jacket/],
  ['calzado', /zapat|calzado|tenis|bota|sandalia|tacon|shoe|boots?\b|heels|sneaker/],
  ['abajo', /pantalon|falda|short|jean|legging|abajo|skirt|pants|trouser/],
  ['arriba', /blusa|playera|camis|sueter|sudadera|\btops?\b|arriba|shirt|blouse|sweater|hoodie/],
  ['accesorio', /accesorio|bols|lentes|cinturon|collar|arete|gorra|sombrero|bufanda|\bbag\b|necklace|\bbelt\b|earring/],
]

/** Adivina la categoría por el nombre de la foto o de su subcarpeta. */
export function adivinarCategoria(foto: Pick<FotoDrive, 'nombre' | 'carpeta'>): Categoria {
  for (const texto of [foto.nombre, foto.carpeta]) {
    const limpio = texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[_-]/g, ' ')
    const pista = PISTAS.find(([, patron]) => patron.test(limpio))
    if (pista) return pista[0]
  }
  return 'otro'
}

export const nombreLimpio = (archivo: string) =>
  archivo.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[_-]+/g, ' ').trim() || 'Prenda'
