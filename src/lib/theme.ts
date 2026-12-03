// Gemmy design tokens — match the design canvas.
export const C = {
  bg: '#110D18',
  bgDeep: '#0B0810',
  surface: '#1B1625',
  surface2: '#251E33',
  surface3: '#2A2140',
  line: '#2F2740',
  lineStrong: '#3A3050',
  text: '#F5F0FF',
  textSoft: '#E4DCF5',
  muted: '#A99FC0',
  faint: '#8E84A6',
  accent: '#BFA6FF',
  pink: '#FF9ACB',
  sky: '#9FD8F0',
  onAccent: '#1A1224',
  scrim: 'rgba(17,13,24,0.72)',
  /** Warm postcard cream, for stamps and small travel accents. */
  cream: '#F6EBDD',
  sun: '#FFC98B',
} as const;

export const F = {
  display: 'BricolageGrotesque_800ExtraBold',
  displayBold: 'BricolageGrotesque_700Bold',
  /** Editorial travel-magazine serif for place names and section titles. */
  serif: 'InstrumentSerif_400Regular',
  serifItalic: 'InstrumentSerif_400Regular_Italic',
  body: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export const R = { sm: 12, md: 16, lg: 20, xl: 24, pill: 999 } as const;

export const MaxWidth = 520;
