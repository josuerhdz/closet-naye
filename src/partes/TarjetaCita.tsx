import { useState } from 'react'
import { useEntorno } from '../entorno'
import { escena } from '../escena'
import { diaCorto, hoy } from '../fechas'
import { OCASIONES, type Cita } from '../tipos'
import { Dialogo } from './Dialogo'
import { EditorCita } from './EditorCita'
import { BotonProbar } from './Probador'
import { Tablero } from './Tablero'

export function TarjetaCita({ cita }: { cita: Cita }) {
  const { closet } = useEntorno()
  const prendas = cita.prendaIds.flatMap((id) => closet.prendas.find((p) => p.id === id) ?? [])
  const nombre = cita.titulo || OCASIONES[cita.ocasion]
  const sucias = prendas.filter((p) => p.porLavar)

  return (
    <article className="tarjeta" data-especial={cita.especial || undefined}>
      <header>
        <h3>{nombre}</h3>
        <p>{[cita.especial && 'Ocasión especial', cita.titulo && OCASIONES[cita.ocasion], cita.usado && 'Usado'].filter(Boolean).join(' · ')}</p>
      </header>
      {prendas.length > 0 ? <div className="lienzo escena" style={escena(prendas)}><Tablero prendas={prendas} /></div> : <p className="nota">Falta elegir el outfit.</p>}
      {!cita.usado && sucias.length > 0 && <p className="alerta">Falta lavar: {sucias.map((p) => p.nombre).join(', ')}</p>}
      {cita.notas && <p className="nota">{cita.notas}</p>}
      <div className="acciones"><AccionesCita cita={cita} />{prendas.length > 0 && <BotonProbar prendas={prendas} />}</div>
    </article>
  )
}

/** Lo que se puede hacer con un día programado: marcarlo, lavar, cambiarlo o borrarlo. */
export function AccionesCita({ cita }: { cita: Cita }) {
  const { closet, hacer } = useEntorno()
  const [modo, setModo] = useState<'editar' | 'borrar' | null>(null)
  const prendas = cita.prendaIds.flatMap((id) => closet.prendas.find((p) => p.id === id) ?? [])
  const nombre = cita.titulo || OCASIONES[cita.ocasion]
  // Zapatos y accesorios no van a la lavadora con cada uso.
  const lavables = prendas.filter((p) => !p.porLavar && ['arriba', 'abajo', 'vestido'].includes(p.categoria))

  return (
    <>
      {prendas.length > 0 && cita.fecha <= hoy() && (
        <button type="button" className={cita.usado ? 'boton' : 'boton principal'} onClick={() => hacer(() => closet.guardarCitas([{ ...cita, usado: !cita.usado }]), cita.usado ? 'Se quitó el uso' : 'Uso registrado')}>
          {cita.usado ? 'No me lo puse' : 'Me lo puse'}
        </button>
      )}
      {cita.usado && lavables.length > 0 && (
        <button type="button" className="boton" onClick={() => hacer(() => closet.editarPrendas(lavables.map((p) => p.id), { porLavar: true }), 'Prendas marcadas por lavar')}>Mandar a lavar</button>
      )}
      {!cita.usado && <button type="button" className="boton" onClick={() => setModo('editar')} aria-label={`Editar ${nombre}`}>{prendas.length ? 'Editar' : 'Elegir outfit'}</button>}
      <button type="button" className="enlace" onClick={() => setModo('borrar')} aria-label={`Borrar ${nombre}`}>Borrar</button>
      {modo === 'editar' && <EditorCita cita={cita} titulo="Editar" alCerrar={() => setModo(null)} />}
      {modo === 'borrar' && (
        <Dialogo titulo="Borrar del calendario" alCerrar={() => setModo(null)}>
          <p>Se borrará “{nombre}” del {diaCorto(cita.fecha).toLowerCase()}.{cita.usado && ' También se descuenta su uso.'}</p>
          <div className="acciones">
            <button type="button" className="boton peligro" onClick={() => hacer(() => closet.borrarCita(cita.id), 'Borrado del calendario')}>Borrar</button>
            <button type="button" className="boton" onClick={() => setModo(null)}>Conservar</button>
          </div>
        </Dialogo>
      )}
    </>
  )
}
