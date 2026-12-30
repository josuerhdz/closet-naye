import type { Ciudad, Clima } from './tipos'

export interface Pronostico {
  max: number
  min: number
  lluvia: number
  clima: Clima
}

/** Se usa la temperatura del día, no la de la madrugada. */
export const climaDe = (max: number, min: number): Clima => {
  const media = max * 0.7 + min * 0.3
  return media >= 24 ? 'calor' : media >= 17 ? 'templado' : 'frio'
}

const pedir = async (url: URL) => {
  const r = await fetch(url)
  if (!r.ok) throw new Error('Sin respuesta del servicio de clima')
  return r.json()
}

export async function buscarCiudades(nombre: string): Promise<(Ciudad & { detalle: string })[]> {
  const url = new URL('https://geocoding-api.open-meteo.com/v1/search')
  url.search = new URLSearchParams({ name: nombre, count: '5', language: 'es' }).toString()
  const { results = [] } = await pedir(url)
  return results.map((r: { name: string; admin1?: string; country?: string; latitude: number; longitude: number }) => ({
    nombre: r.name,
    detalle: [r.admin1, r.country].filter(Boolean).join(', '),
    // Un decimal basta para el clima y no señala una dirección.
    lat: Math.round(r.latitude * 10) / 10,
    lon: Math.round(r.longitude * 10) / 10,
  }))
}

/** Pronóstico por día (AAAA-MM-DD) para los próximos 16 días, el máximo del servicio. */
export async function pronostico(ciudad: Ciudad): Promise<Map<string, Pronostico>> {
  const url = new URL('https://api.open-meteo.com/v1/forecast')
  url.search = new URLSearchParams({
    latitude: String(ciudad.lat), longitude: String(ciudad.lon), timezone: 'auto', forecast_days: '16',
    daily: 'temperature_2m_max,temperature_2m_min,precipitation_probability_max',
  }).toString()
  const { daily } = await pedir(url)
  return new Map(daily.time.map((dia: string, i: number) => {
    const max = Math.round(daily.temperature_2m_max[i])
    const min = Math.round(daily.temperature_2m_min[i])
    return [dia, { max, min, lluvia: daily.precipitation_probability_max[i] ?? 0, clima: climaDe(max, min) }]
  }))
}

export const cielo = (c?: Pronostico) => (!c ? undefined : c.lluvia >= 40 ? 'lluvia' : c.clima)
export const ICONO_CIELO = { lluvia: 'lluvia', calor: 'hoy', templado: 'nube', frio: 'frio' } as const

/** Qué conviene llevar ese día. */
export const consejo = (c: Pronostico): string =>
  c.lluvia >= 40 ? 'Lleva algo para la lluvia.' : c.max - c.min >= 12 && c.min < 16 ? 'Refresca mucho en la noche, lleva una capa.' : c.clima === 'frio' ? 'Conviene un abrigo.' : c.clima === 'calor' ? 'Mejor algo fresco.' : ''
