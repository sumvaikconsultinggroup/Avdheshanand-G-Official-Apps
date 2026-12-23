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

export const fonts = {
  regular: 'System',
  medium: 'System',
  bold: 'System',
};

export const spacing = {
  xs: 4,
  sm: 8,
  // Between a label and its control, or between lines inside one row.
  smd: 12,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

/** Smallest height or width of anything that can be tapped. */
export const TOUCH = 48;

export const TAB_PILL_HEIGHT = 66;

/**
 * Bottom padding a tab screen needs so its last row clears the floating tab bar.
 * Prefer `useBottomSpace()`, which also accounts for the device's safe area.
 */
export const TAB_BAR_CLEARANCE = 112;

export const borderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
};

export const typography = {
  hero: { fontSize: 28, lineHeight: 36, fontWeight: '700' as const },
  titleLg: { fontSize: 22, lineHeight: 30, fontWeight: '700' as const },
  title: { fontSize: 18, lineHeight: 26, fontWeight: '700' as const },
  titleSm: { fontSize: 16, lineHeight: 24, fontWeight: '600' as const },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400' as const },
  bodySm: { fontSize: 14, lineHeight: 21, fontWeight: '400' as const },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '600' as const },
  micro: { fontSize: 12, lineHeight: 17, fontWeight: '600' as const },
};

export const shadows = {
  soft: {
    shadowColor: '#2A1512',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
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
