import { FirebaseError } from 'firebase/app'
import { GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth'
import { useState } from 'react'
import { auth } from './firebase'
import { useSesion } from './useSesion'

const CANCELADO = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request']

export function App() {
  const sesion = useSesion()
  const [aviso, setAviso] = useState('')

  async function entrar() {
    setAviso('')
    try {
      await signInWithPopup(auth, new GoogleAuthProvider())
    } catch (error) {
      if (error instanceof FirebaseError && CANCELADO.includes(error.code)) return
      setAviso('No se pudo iniciar sesión. Revisa que el navegador permita ventanas emergentes e inténtalo de nuevo.')
    }
  }

  return (
    <main>
      <h1>Closet Naye</h1>
      {sesion.estado === 'cargando' && <p role="status">Cargando…</p>}
      {sesion.estado === 'fuera' && (
        <button type="button" onClick={entrar}>
          Entrar con Google
        </button>
      )}
      {sesion.estado === 'sin-permiso' && <p>Tu cuenta todavía no tiene acceso a este clóset.</p>}
      {sesion.estado === 'error' && <p role="alert">No se pudo comprobar tu acceso. Recarga la página.</p>}
      {sesion.estado === 'dentro' && <p>Muy pronto: tus prendas, tus outfits y recomendaciones.</p>}
      {'usuario' in sesion && (
        <button type="button" onClick={() => signOut(auth)}>
          Cerrar sesión
        </button>
      )}
      {aviso && <p role="alert">{aviso}</p>}
    </main>
  )
}
