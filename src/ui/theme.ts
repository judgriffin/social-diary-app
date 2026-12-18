import { useColorScheme } from 'react-native';

// Putty ground, paper cards, fountain-pen blue as the only accent (from the prototype).
const light = {
  ground: '#CFCCC2',
  groundEdge: '#B9B6AC',
  card: '#FAF8F4',
  cardHi: 'rgba(255,255,255,0.92)',
  ink: '#1B1E24',
  ink2: '#5A5F69',
  ink3: '#8B909A',
  accent: '#2B4C86',
  accentSoft: 'rgba(43,76,134,0.13)',
  shadow: 'rgba(34,31,26,1)',
  rule: 'rgba(27,30,36,0.13)',
  chrome: 'rgba(250,248,244,0.72)',
  onAccent: '#FAF8F4',
};

const dark: typeof light = {
  ground: '#0F1114',
  groundEdge: '#050607',
  card: '#22262E',
  cardHi: 'rgba(255,255,255,0.09)',
  ink: '#ECEEF1',
  ink2: '#A3A9B5',
  ink3: '#6D7280',
  accent: '#8CAEF2',
  accentSoft: 'rgba(140,174,242,0.15)',
  shadow: 'rgba(0,0,0,1)',
  rule: 'rgba(255,255,255,0.10)',
  chrome: 'rgba(15,17,20,0.72)',
  onAccent: '#0F1114',
};

export type Palette = typeof light;

export function usePalette(): Palette {
  return useColorScheme() === 'dark' ? dark : light;
}

export const fonts = {
  serif: 'InstrumentSerif_400Regular',
  serifItalic: 'InstrumentSerif_400Regular_Italic',
  sans: 'Archivo_400Regular',
  sansMedium: 'Archivo_500Medium',
  sansSemi: 'Archivo_600SemiBold',
};

// Small caps labels: uppercase, tracked out, semibold.
export const label = {
  fontFamily: fonts.sansSemi,
  textTransform: 'uppercase' as const,
};
