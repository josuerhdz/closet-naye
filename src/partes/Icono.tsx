const TRAZOS = {
  closet: 'M12 7a2 2 0 1 1 2-2c0 1.500-2 1.500-2 3.500L3.500 15c-1 .8-.5 2.500 1 2.500h15c1.500 0 2-1.700 1-2.500L12 8.500',
  armar: 'M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z',
  outfits: 'M12 20s-7.500-4.500-7.500-10A4.200 4.200 0 0 1 12 7.500 4.200 4.200 0 0 1 19.500 10c0 5.500-7.500 10-7.500 10Z',
  ajustes: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5',
  sugerir: 'M12 3l1.800 5.200L19 10l-5.200 1.800L12 17l-1.800-5.200L5 10l5.200-1.800ZM19 16v5M16.500 18.500h5',
  cerrar: 'M6 6l12 12M18 6 6 18',
  sincronizar: 'M20 11a8 8 0 0 0-14.500-3.500L4 9M4 4v5h5M4 13a8 8 0 0 0 14.500 3.500L20 15M20 20v-5h-5',
} as const

export function Icono({ nombre }: { nombre: keyof typeof TRAZOS }) {
  return (
    <svg className="icono" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={TRAZOS[nombre]} />
    </svg>
  )
}
