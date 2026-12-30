import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

// Identificadores públicos: Firebase los necesita en el navegador y no dan acceso por sí solos.
// Lo que protege los datos son las reglas de firestore.rules.
const app = initializeApp({
  apiKey: 'AIzaSyDC4FXWM_DSZLg2PyNh_mcnQRqXLhL2z1Y',
  authDomain: 'closet-naye.firebaseapp.com',
  projectId: 'closet-naye',
  appId: '1:331188604546:web:8c8bc782ef88de5e0eae9b',
})

export const auth = getAuth(app)
export const db = getFirestore(app)
