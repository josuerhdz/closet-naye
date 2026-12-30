/** Las fechas son días locales AAAA-MM-DD; el mediodía evita saltos por horario de verano. */
export const aDia = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const aFecha = (dia: string) => new Date(`${dia}T12:00:00`)
export const hoy = () => aDia(new Date())

export function sumarDias(dia: string, n: number): string {
  const d = aFecha(dia)
  d.setDate(d.getDate() + n)
  return aDia(d)
}

export const diasEntre = (desde: string, hasta: string) =>
  Math.round((aFecha(hasta).getTime() - aFecha(desde).getTime()) / 86_400_000)

const formato = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('es-MX', o)
const LARGO = formato({ weekday: 'long', day: 'numeric', month: 'long' })
const CORTO = formato({ weekday: 'short', day: 'numeric', month: 'short' })
const SEMANA = formato({ weekday: 'long' })
const MES = formato({ month: 'long', year: 'numeric' })
const RELATIVO = new Intl.RelativeTimeFormat('es-MX', { numeric: 'auto' })

const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
export const diaLargo = (dia: string) => mayuscula(LARGO.format(aFecha(dia)))
export const diaSemana = (dia: string) => mayuscula(SEMANA.format(aFecha(dia)))
export const diaCorto = (dia: string) => mayuscula(CORTO.format(aFecha(dia)))
export const mesLargo = (dia: string) => mayuscula(MES.format(aFecha(dia)))
export const faltan = (dia: string, desde = hoy()) => mayuscula(RELATIVO.format(diasEntre(desde, dia), 'day'))

/** Semanas completas, de lunes a domingo, que cubren el mes. */
export function diasDelMes(dia: string): string[] {
  const primero = `${dia.slice(0, 8)}01`
  const inicio = sumarDias(primero, -((aFecha(primero).getDay() + 6) % 7))
  const dias: string[] = []
  for (let d = inicio; dias.length % 7 !== 0 || d.slice(0, 7) <= dia.slice(0, 7); d = sumarDias(d, 1)) dias.push(d)
  return dias
}

export function moverMes(dia: string, n: number): string {
  const d = aFecha(`${dia.slice(0, 8)}01`)
  d.setMonth(d.getMonth() + n)
  return aDia(d)
}
