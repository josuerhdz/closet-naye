import { collection, deleteDoc, doc, onSnapshot, setDoc, updateDoc, writeBatch, type DocumentData } from 'firebase/firestore'
import { useEffect, useMemo, useState } from 'react'
import { adivinarCategoria, listarFotos, nombreLimpio, recordarFoto } from './drive'
import { citasEjemplo, OUTFITS_EJEMPLO, PERFIL_EJEMPLO, PRENDAS_EJEMPLO } from './ejemplos'
import { db } from './firebase'
import type { Uso } from './recomendar'
import { PERFIL_VACIO, SIN_ETIQUETAS, type Cita, type ConfigDrive, type Etiquetas, type Outfit, type Perfil, type Prenda } from './tipos'

export interface Closet {
  cargando: boolean
  error: boolean
  prendas: Prenda[]
  outfits: Outfit[]
  citas: Cita[]
  perfil: Perfil
  usos: Map<string, Uso>
  config: ConfigDrive | null
  /** Guarda una prenda agregada desde la app junto con su foto. */
  agregarPrenda(prenda: Prenda, foto: string): Promise<void>
  borrarPrenda(id: string): Promise<void>
  ejemplo: boolean
  /** Foto de cuerpo completo para el probador; null la borra. */
  guardarModelo(foto: string | null): Promise<void>
  editarPrendas(ids: string[], cambios: Partial<Etiquetas>): Promise<void>
  guardarOutfit(outfit: Pick<Outfit, 'nombre' | 'prendaIds'>, id?: string): Promise<void>
  borrarOutfit(id: string): Promise<void>
  /** Crea las citas nuevas y reemplaza las que ya existen. */
  guardarCitas(citas: Cita[]): Promise<void>
  borrarCita(id: string): Promise<void>
  guardarPerfil(perfil: Perfil): Promise<void>
  cargarEjemplos(): Promise<void>
  /** Quita las prendas de ejemplo y lo que dependía solo de ellas. */
  quitarEjemplos(): Promise<void>
  guardarConfig(config: ConfigDrive): Promise<void>
  /** Agrega las fotos nuevas de Drive. Devuelve cuántas son nuevas y cuántas hay en total. */
  sincronizar(config: ConfigDrive): Promise<{ nuevas: number; total: number }>
}

export const esEjemplo = (id: string) => id.startsWith('ejemplo-')

const porNombre = (l: Prenda[]) => [...l].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
const porFecha = (l: Cita[]) => [...l].sort((a, b) => a.fecha.localeCompare(b.fecha) || Number(b.especial) - Number(a.especial))

/** Los usos salen del calendario: así, al desmarcar un día todo vuelve a su lugar. */
function contarUsos(citas: Cita[]): Map<string, Uso> {
  const usos = new Map<string, Uso>()
  for (const c of citas) {
    if (!c.usado) continue
    for (const id of c.prendaIds) {
      const u = usos.get(id)
      usos.set(id, { veces: (u?.veces ?? 0) + 1, ultimo: u && u.ultimo > c.fecha ? u.ultimo : c.fecha })
    }
  }
  return usos
}

type Escritura = { coleccion: string; id: string; datos: DocumentData | null; unir?: boolean }

/** Firestore admite hasta 500 cambios por lote. */
async function escribir(cambios: Escritura[]) {
  for (let i = 0; i < cambios.length; i += 400) {
    const lote = writeBatch(db)
    for (const { coleccion, id, datos, unir } of cambios.slice(i, i + 400)) {
      const ref = doc(db, coleccion, id)
      if (datos) lote.set(ref, datos, { merge: unir ?? false })
      else lote.delete(ref)
    }
    await lote.commit()
  }
}

const sinId = <T extends { id: string }>({ id: _, ...datos }: T) => datos

function useColeccion<T extends { id: string }>(nombre: string, alFallar: () => void): T[] | null {
  const [lista, setLista] = useState<T[] | null>(null)
  useEffect(
    () => onSnapshot(collection(db, nombre), (s) => setLista(s.docs.map((d) => ({ ...d.data(), id: d.id }) as T)), alFallar),
    [nombre, alFallar],
  )
  return lista
}

function useAjuste<T>(nombre: string, alFallar: () => void): T | null | undefined {
  const [valor, setValor] = useState<T | null | undefined>(undefined)
  useEffect(
    () => onSnapshot(doc(db, 'config', nombre), (d) => setValor(d.exists() ? (d.data() as T) : null), alFallar),
    [nombre, alFallar],
  )
  return valor
}

export function useClosetReal(): Closet {
  const [error, setError] = useState(false)
  const [falla] = useState(() => () => setError(true))
  const prendas = useColeccion<Prenda>('prendas', falla)
  const outfits = useColeccion<Outfit>('outfits', falla)
  const citas = useColeccion<Cita>('agenda', falla)
  const config = useAjuste<ConfigDrive>('drive', falla)
  const perfil = useAjuste<Partial<Perfil>>('perfil', falla)

  return useMemo(() => {
    const lista = porNombre((prendas ?? []).map((p) => ({ ...SIN_ETIQUETAS, ...p })))
    return {
      cargando: !prendas || !outfits || !citas || config === undefined || perfil === undefined,
      error,
      ejemplo: false,
      guardarModelo: (foto) => escribir([{ coleccion: 'fotos', id: 'modelo', datos: foto === null ? null : { datos: foto } }]),
      prendas: lista,
      outfits: [...(outfits ?? [])].sort((a, b) => b.creado - a.creado),
      citas: porFecha(citas ?? []),
      perfil: { ...PERFIL_VACIO, ...perfil },
      usos: contarUsos(citas ?? []),
      config: config ?? null,
      editarPrendas: (ids, cambios) => escribir(ids.map((id) => ({ coleccion: 'prendas', id, datos: { ...cambios }, unir: true }))),
      async agregarPrenda(prenda, foto) {
        await escribir([
          { coleccion: 'fotos', id: prenda.id, datos: { datos: foto } },
          { coleccion: 'prendas', id: prenda.id, datos: sinId(prenda) },
        ])
        recordarFoto(prenda.id, prenda.modificado, foto)
      },
      borrarPrenda: (id) => escribir([{ coleccion: 'prendas', id, datos: null }, { coleccion: 'fotos', id, datos: null }]),
      async guardarOutfit(outfit, id) {
        if (id) await updateDoc(doc(db, 'outfits', id), { ...outfit })
        else await setDoc(doc(collection(db, 'outfits')), { ...outfit, creado: Date.now() })
      },
      borrarOutfit: (id) => deleteDoc(doc(db, 'outfits', id)),
      guardarCitas: (nuevas) => escribir(nuevas.map((c) => ({ coleccion: 'agenda', id: c.id, datos: sinId(c) }))),
      borrarCita: (id) => deleteDoc(doc(db, 'agenda', id)),
      guardarPerfil: (nuevo) => setDoc(doc(db, 'config', 'perfil'), nuevo),
      cargarEjemplos: () => escribir([
        ...PRENDAS_EJEMPLO.map((p) => ({ coleccion: 'prendas', id: p.id, datos: sinId(p) })),
        ...OUTFITS_EJEMPLO.map((o) => ({ coleccion: 'outfits', id: o.id, datos: sinId(o) })),
      ]),
      quitarEjemplos() {
        const soloEjemplos = (ids: string[]) => ids.length > 0 && ids.every(esEjemplo)
        return escribir([
          ...lista.filter((p) => esEjemplo(p.id)).map((p) => ({ coleccion: 'prendas', id: p.id, datos: null })),
          ...(outfits ?? []).filter((o) => soloEjemplos(o.prendaIds)).map((o) => ({ coleccion: 'outfits', id: o.id, datos: null })),
          // Una ocasión con nombre se conserva, solo pierde el outfit de ejemplo.
          ...(citas ?? []).filter((c) => c.prendaIds.some(esEjemplo)).map((c) => ({
            coleccion: 'agenda',
            id: c.id,
            datos: soloEjemplos(c.prendaIds) && !c.titulo ? null : { prendaIds: c.prendaIds.filter((id) => !esEjemplo(id)) },
            unir: true,
          })),
        ])
      },
      guardarConfig: (nueva) => setDoc(doc(db, 'config', 'drive'), nueva),
      async sincronizar(usar) {
        const { fotos } = await listarFotos(usar)
        const conocidas = new Map(lista.map((p) => [p.id, p]))
        const nuevas = fotos.filter((f) => !conocidas.has(f.id))
        const cambiadas = fotos.filter((f) => conocidas.has(f.id) && conocidas.get(f.id)!.modificado !== f.modificado)
        await escribir([
          ...nuevas.map((f) => ({
            coleccion: 'prendas', id: f.id, unir: true,
            datos: { ...SIN_ETIQUETAS, nombre: nombreLimpio(f.nombre), categoria: adivinarCategoria(f), modificado: f.modificado },
          })),
          ...cambiadas.map((f) => ({ coleccion: 'prendas', id: f.id, datos: { modificado: f.modificado }, unir: true })),
        ])
        return { nuevas: nuevas.length, total: fotos.length }
      },
    }
  }, [prendas, outfits, citas, config, perfil, error])
}

export function useClosetEjemplo(): Closet {
  const [prendas, setPrendas] = useState(PRENDAS_EJEMPLO)
  const [outfits, setOutfits] = useState(OUTFITS_EJEMPLO)
  const [citas, setCitas] = useState(() => citasEjemplo())
  const [perfil, setPerfil] = useState(PERFIL_EJEMPLO)
  return useMemo(() => ({
    cargando: false,
    error: false,
    ejemplo: true,
    async guardarModelo() {},
    prendas: porNombre(prendas),
    outfits,
    citas: porFecha(citas),
    perfil,
    usos: contarUsos(citas),
    config: null,
    async editarPrendas(ids, cambios) {
      setPrendas((l) => l.map((p) => (ids.includes(p.id) ? { ...p, ...cambios } : p)))
    },
    async agregarPrenda(prenda, foto) {
      recordarFoto(prenda.id, prenda.modificado, foto)
      setPrendas((l) => [...l, prenda])
    },
    async borrarPrenda(id) {
      setPrendas((l) => l.filter((p) => p.id !== id))
    },
    async guardarOutfit(outfit, id) {
      setOutfits((l) => id ? l.map((o) => (o.id === id ? { ...o, ...outfit } : o)) : [{ ...outfit, id: crypto.randomUUID(), creado: Date.now() }, ...l])
    },
    async borrarOutfit(id) {
      setOutfits((l) => l.filter((o) => o.id !== id))
    },
    async guardarCitas(nuevas) {
      setCitas((l) => [...l.filter((c) => !nuevas.some((n) => n.id === c.id)), ...nuevas])
    },
    async borrarCita(id) {
      setCitas((l) => l.filter((c) => c.id !== id))
    },
    async guardarPerfil(nuevo) {
      setPerfil(nuevo)
    },
    async cargarEjemplos() {},
    async quitarEjemplos() {},
    async guardarConfig() {},
    async sincronizar() {
      return { nuevas: 0, total: 0 }
    },
  }), [prendas, outfits, citas, perfil])
}
