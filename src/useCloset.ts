import { addDoc, collection, deleteDoc, doc, onSnapshot, setDoc, updateDoc, writeBatch } from 'firebase/firestore'
import { useEffect, useMemo, useState } from 'react'
import { adivinarCategoria, listarFotos, nombreLimpio } from './drive'
import { OUTFITS_EJEMPLO, PRENDAS_EJEMPLO } from './ejemplos'
import { db } from './firebase'
import type { ConfigDrive, Outfit, Prenda } from './tipos'

export interface Closet {
  cargando: boolean
  error: boolean
  prendas: Prenda[]
  outfits: Outfit[]
  config: ConfigDrive | null
  editarPrenda(id: string, cambios: Pick<Prenda, 'nombre' | 'categoria' | 'colores'>): Promise<void>
  guardarOutfit(outfit: Omit<Outfit, 'id' | 'creado'>, id?: string): Promise<void>
  borrarOutfit(id: string): Promise<void>
  guardarConfig(config: ConfigDrive): Promise<void>
  /** Agrega las fotos nuevas de Drive. Devuelve cuántas son nuevas y cuántas hay en total. */
  sincronizar(config: ConfigDrive): Promise<{ nuevas: number; total: number }>
}

export function useClosetReal(): Closet {
  const [prendas, setPrendas] = useState<Prenda[] | null>(null)
  const [outfits, setOutfits] = useState<Outfit[] | null>(null)
  const [config, setConfig] = useState<ConfigDrive | null | undefined>(undefined)
  const [error, setError] = useState(false)

  useEffect(() => {
    const falla = () => setError(true)
    const bajas = [
      onSnapshot(collection(db, 'prendas'), (s) => setPrendas(s.docs.map((d) => ({ ...(d.data() as Omit<Prenda, 'id'>), id: d.id }))), falla),
      onSnapshot(collection(db, 'outfits'), (s) => setOutfits(s.docs.map((d) => ({ ...(d.data() as Omit<Outfit, 'id'>), id: d.id }))), falla),
      onSnapshot(doc(db, 'config', 'drive'), (d) => setConfig(d.exists() ? (d.data() as ConfigDrive) : null), falla),
    ]
    return () => bajas.forEach((baja) => baja())
  }, [])

  return useMemo(() => ({
    cargando: !prendas || !outfits || config === undefined,
    error,
    prendas: ordenar(prendas ?? []),
    outfits: [...(outfits ?? [])].sort((a, b) => b.creado - a.creado),
    config: config ?? null,
    editarPrenda: (id, cambios) => updateDoc(doc(db, 'prendas', id), { ...cambios }),
    async guardarOutfit(outfit, id) {
      if (id) await updateDoc(doc(db, 'outfits', id), { ...outfit })
      else await addDoc(collection(db, 'outfits'), { ...outfit, creado: Date.now() })
    },
    borrarOutfit: (id) => deleteDoc(doc(db, 'outfits', id)),
    guardarConfig: (nueva) => setDoc(doc(db, 'config', 'drive'), nueva),
    async sincronizar(usar) {
      const { fotos } = await listarFotos(usar)
      const conocidas = new Map((prendas ?? []).map((p) => [p.id, p]))
      const nuevas = fotos.filter((f) => !conocidas.has(f.id))
      const cambiadas = fotos.filter((f) => conocidas.has(f.id) && conocidas.get(f.id)!.modificado !== f.modificado)
      const escrituras = [
        ...nuevas.map((f) => ({ id: f.id, datos: { nombre: nombreLimpio(f.nombre), categoria: adivinarCategoria(f), colores: [], modificado: f.modificado } })),
        ...cambiadas.map((f) => ({ id: f.id, datos: { modificado: f.modificado } })),
      ]
      for (let i = 0; i < escrituras.length; i += 400) {
        const lote = writeBatch(db)
        for (const { id, datos } of escrituras.slice(i, i + 400)) lote.set(doc(db, 'prendas', id), datos, { merge: true })
        await lote.commit()
      }
      return { nuevas: nuevas.length, total: fotos.length }
    },
  }), [prendas, outfits, config, error])
}

export function useClosetEjemplo(): Closet {
  const [prendas, setPrendas] = useState(PRENDAS_EJEMPLO)
  const [outfits, setOutfits] = useState(OUTFITS_EJEMPLO)
  return useMemo(() => ({
    cargando: false,
    error: false,
    prendas,
    outfits,
    config: null,
    async editarPrenda(id, cambios) {
      setPrendas((l) => l.map((p) => (p.id === id ? { ...p, ...cambios } : p)))
    },
    async guardarOutfit(outfit, id) {
      setOutfits((l) => id ? l.map((o) => (o.id === id ? { ...o, ...outfit } : o)) : [{ ...outfit, id: crypto.randomUUID(), creado: Date.now() }, ...l])
    },
    async borrarOutfit(id) {
      setOutfits((l) => l.filter((o) => o.id !== id))
    },
    async guardarConfig() {},
    async sincronizar() {
      return { nuevas: 0, total: 0 }
    },
  }), [prendas, outfits])
}

const ordenar = (lista: Prenda[]) => [...lista].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
