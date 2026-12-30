import { onAuthStateChanged, type User } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { auth, db } from './firebase'

export type Sesion =
  | { estado: 'cargando' }
  | { estado: 'fuera' }
  | { estado: 'sin-permiso'; usuario: User }
  | { estado: 'dentro'; usuario: User; admin: boolean }
  | { estado: 'error'; usuario: User }

export function useSesion(): Sesion {
  const [sesion, setSesion] = useState<Sesion>({ estado: 'cargando' })

  useEffect(() => {
    let vigente = 0
    const cancelar = onAuthStateChanged(auth, async (usuario) => {
      const turno = ++vigente
      if (!usuario) {
        setSesion({ estado: 'fuera' })
        return
      }
      setSesion({ estado: 'cargando' })
      try {
        const miembro = await getDoc(doc(db, 'miembros', usuario.uid))
        if (turno === vigente) {
          setSesion(
            miembro.exists()
              ? { estado: 'dentro', usuario, admin: miembro.get('rol') === 'admin' }
              : { estado: 'sin-permiso', usuario },
          )
        }
      } catch {
        if (turno === vigente) setSesion({ estado: 'error', usuario })
      }
    })
    return () => {
      vigente = -1
      cancelar()
    }
  }, [])

  return sesion
}
