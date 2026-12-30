import { FirebaseError } from 'firebase/app'
import { GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth'
import { useState } from 'react'
import { borrarFotosGuardadas } from './drive'
import { auth } from './firebase'
import { Silueta } from './partes/Silueta'
import { ProgramaEjemplo, ProgramaReal } from './Programa'
import { useSesion } from './useSesion'

const CANCELADO = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request']

async function salir() {
  await borrarFotosGuardadas().catch(() => {})
  await signOut(auth)
}

export function App() {
  const sesion = useSesion()
  const [ejemplo, setEjemplo] = useState(() => new URLSearchParams(location.search).has('ejemplo'))
  const [aviso, setAviso] = useState('')

  if (ejemplo) {
    return <ProgramaEjemplo alSalir={() => { history.replaceState(null, '', location.pathname); setEjemplo(false) }} />
  }
  if (sesion.estado === 'dentro') {
    return <ProgramaReal admin={sesion.admin} correo={sesion.usuario.email ?? ''} alSalir={salir} alVerEjemplo={() => setEjemplo(true)} />
  }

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
    <main className="portada">
      <div className="perchero" aria-hidden="true">
        <Silueta tipo="blusa" color="rosa" />
        <Silueta tipo="chamarra" color="mezclilla" />
        <Silueta tipo="vestido" color="rojo" />
        <Silueta tipo="abrigo" color="beige" />
        <Silueta tipo="sueter" color="verde" />
      </div>
      <h1>Closet Naye</h1>
      {sesion.estado === 'cargando' && <p role="status">Abriendo…</p>}
      {sesion.estado === 'fuera' && <p>Tus prendas, listas para combinar.</p>}
      {sesion.estado === 'sin-permiso' && <p>Tu cuenta todavía no tiene acceso a este clóset.</p>}
      {sesion.estado === 'error' && <p role="alert">No se pudo comprobar tu acceso. Recarga la página.</p>}
      <div className="acciones">
        {sesion.estado === 'fuera' && <button type="button" className="boton principal" onClick={entrar}>Entrar con Google</button>}
        {'usuario' in sesion && <button type="button" className="boton" onClick={salir}>Cerrar sesión</button>}
        {sesion.estado !== 'cargando' && <button type="button" className="boton" onClick={() => setEjemplo(true)}>Ver con prendas de ejemplo</button>}
      </div>
      {aviso && <p role="alert">{aviso}</p>}
    </main>
  )
}
