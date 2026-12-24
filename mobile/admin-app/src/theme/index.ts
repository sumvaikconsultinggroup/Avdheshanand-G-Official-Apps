/**
 * Admin theme. Shares its paper, ink and brand red with the devotee app so the
 * two read as one family. No orange anywhere; gold is an accent, never a fill
 * behind body text. Every text colour here passes WCAG AA on page and card.
 */
export const colors = {
  primary: {
    // "saffron" is the historical token name for the action colour. It is the brand red.
    saffron: '#9D1F1C',
    maroon: '#6B1414',
    deepRed: '#4E0E0C',
    vermillion: '#B3261E',
  },
  gold: {
    main: '#B8862B',
    light: '#E8CF96',
    dark: '#80590B',
  },
  background: {
    parchment: '#FFF8F5',
    sandstone: '#F7ECE5',
    warmWhite: '#FFFFFF',
    cream: '#FBF1EB',
  },
  accent: {
    peacock: '#006D6F',
    lotus: '#E8A0BF',
    sage: '#4F6B45',
  },
  text: {
    primary: '#2A1512',
    secondary: '#6B514B',
    gold: '#80590B',
    white: '#FFFFFF',
  },
  status: {
    success: '#1E6B3E',
    warning: '#7A5200',
    error: '#A8231C',
    info: '#245A8D',
  },
  border: {
    gold: '#EBDBD3',
    maroon: '#D9BDB2',
    // Input outlines need 3:1 against the card, unlike decorative hairlines.
    field: '#9C867D',
  },
};

/** Soft fills that sit behind each status colour. */
export const tints = {
  brand: '#F8E7E4',
  success: '#E3F1E8',
  warning: '#F8ECD0',
  error: '#FBE5E2',
  info: '#E4EDF6',
  neutral: '#F3E8E1',
};

export type Tone = keyof typeof tints;

export const toneText: Record<Tone, string> = {
  brand: colors.primary.saffron,
  success: colors.status.success,
  warning: colors.status.warning,
  error: colors.status.error,
  info: colors.status.info,
  neutral: colors.text.secondary,
};

/**
 * IBM Plex Sans Devanagari draws English and Hindi in one voice. Each weight is its own
 * family, so set `fontFamily` and never `fontWeight`, which Android would fake on top.
 */
export const fonts = {
  regular: 'IBMPlexSansDevanagari_400Regular',
  medium: 'IBMPlexSansDevanagari_500Medium',
  semibold: 'IBMPlexSansDevanagari_600SemiBold',
  bold: 'IBMPlexSansDevanagari_700Bold',
};

export const spacing = {
  xs: 4,
  sm: 8,
  // Between a label and its control, or between lines inside one row.
  smd: 12,
  md: 16,
  /** Side margin of every page. */
  page: 20,
  lg: 24,
  xl: 32,
  xxl: 48,
};

/** Smallest height or width of anything that can be tapped. */
export const TOUCH = 48;

export const TAB_BAR_HEIGHT = 64;

export const borderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
};

/** Lines are about one and a half times the letters, so Hindi vowel signs are never cut. */
export const typography = {
  hero: { fontSize: 28, lineHeight: 40, fontFamily: fonts.bold, letterSpacing: -0.4 },
  titleLg: { fontSize: 22, lineHeight: 32, fontFamily: fonts.semibold, letterSpacing: -0.2 },
  title: { fontSize: 18, lineHeight: 27, fontFamily: fonts.semibold, letterSpacing: -0.1 },
  titleSm: { fontSize: 16, lineHeight: 24, fontFamily: fonts.semibold },
  body: { fontSize: 16, lineHeight: 25, fontFamily: fonts.regular },
  bodySm: { fontSize: 14, lineHeight: 21, fontFamily: fonts.regular },
  label: { fontSize: 14, lineHeight: 21, fontFamily: fonts.medium },
  micro: { fontSize: 12.5, lineHeight: 19, fontFamily: fonts.medium },
  /** Amounts and counts that lead a page. */
  figure: { fontSize: 36, lineHeight: 50, fontFamily: fonts.semibold, letterSpacing: -0.8 },
};

export const shadows = {
  soft: {
    shadowColor: '#2A1512',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 1,
  },
  raised: {
    shadowColor: '#2A1512',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 6,
  },
  maroonGlow: {
    shadowColor: '#4E0E0C',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.24,
    shadowRadius: 14,
    elevation: 6,
  },
};

export const gradients = {
  maroon: ['#9D1F1C', '#7A1816', '#5E1210'] as const,
  crimson: ['#9D1F1C', '#8A1B18', '#6B1414'] as const,
  gold: ['#E8CF96', '#B8862B', '#80590B'] as const,
  hero: ['#7A1816', '#4E0E0C'] as const,
  parchment: ['#FFF8F5', '#FBF1EB', '#F7ECE5'] as const,
};
