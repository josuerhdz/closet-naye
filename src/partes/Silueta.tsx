import type { ReactNode } from 'react'
import { COLORES, type Color, type Estampado, type Silueta as Tipo } from '../tipos'

const linea = { fill: 'none', stroke: 'rgb(0 0 0 / .22)', strokeWidth: 1.5, strokeLinecap: 'round' } as const

const FORMAS: Record<Tipo, ReactNode> = {
  playera: (<>
    <path d="M35 14 14 25 4 48l17 8 5-9v59h48V47l5 9 17-8-10-23-21-11c-4 9-26 9-30 0Z" />
    <path d="M35 14c4 12 26 12 30 0" {...linea} />
  </>),
  blusa: (<>
    <path d="M36 12C22 16 12 24 9 40L3 72c5 5 13 6 18 3l6-22-5 53c18 6 38 6 56 0l-5-53 6 22c5 3 13 2 18-3l-6-32C88 24 78 16 64 12L50 34Z" />
    <path d="M50 34v72M36 12l14 22 14-22M27 53l3-13M73 53l-3-13" {...linea} />
  </>),
  sueter: (<>
    <path d="M36 14C20 17 13 25 10 42L4 92h15l8-36v52h46V56l8 36h15l-6-50C87 25 80 17 64 14c-6 6-22 6-28 0Z" />
    <path d="M36 14c4 10 24 10 28 0M27 101h46M5 85h15M80 85h15M40 40v50M50 42v50M60 40v50" {...linea} />
  </>),
  pantalon: (<>
    <path d="M26 6h48l8 110H58L50 40l-8 76H18Z" />
    <path d="M25 16h50M50 16v24M28 18c1 8 5 11 11 12M72 18c-1 8-5 11-11 12" {...linea} />
  </>),
  falda: (<>
    <path d="M31 18h38l19 78c-22 9-54 9-76 0Z" />
    <path d="M29 28h42M40 30 31 98M50 30v72M60 30l9 68" {...linea} />
  </>),
  vestido: (<>
    <path d="M34 4h6c2 14 18 14 20 0h6l4 24-7 20 22 62c-22 9-48 9-70 0l22-62-7-20Z" />
    <path d="M37 48h26M43 52l-9 60M57 52l9 60" {...linea} />
  </>),
  chamarra: (<>
    <path d="M36 14 18 22 6 78l16 5 5-26v43h46V57l5 26 16-5-12-56-18-8-14 8Z" />
    <path d="M50 22v78M36 14l-4 14 18-6 18 6-4-14M33 48h11v12H33zM56 48h11v12H56zM27 91h46" {...linea} />
  </>),
  abrigo: (<>
    <path d="M38 6 20 14 8 74l14 4 5-24-5 62h56l-5-62 5 24 14-4-12-60-18-8-12 8Z" />
    <path d="M50 46v70M38 6l-7 22 19 18 19-18-7-22M44 60h.1M44 74h.1M28 78l12 2M72 78l-12 2" {...linea} strokeWidth={2} />
  </>),
  tenis: (<>
    <path d="M8 44c8 5 16 4 23-5l27 21c8 5 24 5 32 11 4 3 4 9 3 14H7c-3-14-3-28 1-41Z" />
    <path d="M7 77h86M38 45l-6 7M46 51l-6 7M54 57l-6 7M8 58c8 0 14 4 16 19" {...linea} strokeWidth={2} />
  </>),
  botas: (<>
    <path d="M28 10h32l-1 60c10 6 26 6 29 18v16H60l-4-8-4 8H29Z" />
    <path d="M28 20h32M29 95h27M59 95h29M59 70c-6 0-10 2-13 7" {...linea} />
  </>),
  top: (<>
    <path d="M30 22h7c3 14 23 14 26 0h7l6 26-4 42c-14 5-30 5-44 0l-4-42Z" />
    <path d="M28 78c14 5 30 5 44 0M37 22c3 14 23 14 26 0" {...linea} />
  </>),
  short: (<>
    <path d="M24 26h52l10 56-31 4-5-26-5 26-31-4Z" />
    <path d="M22 36h56M50 36v24M27 38c1 8 5 11 11 12M73 38c-1 8-5 11-11 12" {...linea} />
  </>),
  tacones: (<>
    <path d="M10 34c10 4 16 10 26 24 8 11 22 15 42 19 9 2 14 6 14 11H64C44 88 32 74 22 62l-3 28h-5Z" />
    <path d="M36 58c6 2 10 1 14-3" {...linea} strokeWidth={2} />
  </>),
  collar: (<>
    <path d="M18 18c2 50 62 50 64 0" fill="none" stroke="currentColor" strokeWidth="4" strokeDasharray="1 7" strokeLinecap="round" />
    <path d="M50 58l10 12-10 18-10-18Z" />
    <path d="M40 70h20M50 58v30" {...linea} />
  </>),
  bolsa: (<>
    <path d="M32 48C32 8 68 8 68 48" fill="none" stroke="currentColor" strokeWidth="5" />
    <path d="M14 46h72l6 54c-26 7-58 7-84 0Z" />
    <path d="M13 58c22 16 52 16 74 0M50 70v10" {...linea} strokeWidth={2} />
  </>),
  lentes: (<>
    <path d="M6 46h38l-3 20c-2 9-28 9-31 0ZM56 46h38l-4 20c-3 9-29 9-31 0Z" />
    <path d="M42 50c4-5 12-5 16 0M6 47 2 42M94 47l4-5" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
  </>),
}

const TRAMAS: Partial<Record<Estampado, ReactNode>> = {
  rayas: <path d="M0 3h14" stroke="#fff" strokeOpacity=".75" strokeWidth="3" />,
  cuadros: <path d="M0 3h14M3 0v14" stroke="#fff" strokeOpacity=".45" strokeWidth="4" />,
  flores: <g fill="#fff" fillOpacity=".8"><circle cx="4" cy="4" r="2" /><circle cx="11" cy="11" r="1.6" /></g>,
}

export function Silueta({ tipo, color, estampado }: { tipo: Tipo; color: Color; estampado?: Estampado | '' }) {
  const trama = estampado ? TRAMAS[estampado] : undefined
  return (
    <svg viewBox="0 0 100 120" className="silueta" aria-hidden="true" style={{ color: COLORES[color] }}>
      {trama && <defs><pattern id={`trama-${estampado}`} width="14" height="14" patternUnits="userSpaceOnUse">{trama}</pattern></defs>}
      <g fill="currentColor">{FORMAS[tipo]}</g>
      {trama && <g fill={`url(#trama-${estampado})`}>{FORMAS[tipo]}</g>}
    </svg>
  )
}
