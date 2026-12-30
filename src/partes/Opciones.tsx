/** Grupo de etiquetas. Con `una`, elegir otra reemplaza y tocar la misma la quita. */
export function Opciones<T extends string>({ titulo, opciones, valor, alCambiar, una = false }: {
  titulo: string
  opciones: Record<T, string>
  valor: T[]
  alCambiar: (v: T[]) => void
  una?: boolean
}) {
  return (
    <fieldset className="campo">
      <legend>{titulo}</legend>
      <div className="opciones">
        {(Object.keys(opciones) as T[]).map((o) => {
          const puesta = valor.includes(o)
          return (
            <button
              key={o}
              type="button"
              className="chip"
              aria-pressed={puesta}
              onClick={() => alCambiar(puesta ? valor.filter((x) => x !== o) : una ? [o] : [...valor, o])}
            >
              {opciones[o]}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
