import React from 'react';
import { StyleProp, Text, TextProps, TextStyle } from 'react-native';
import { fonts } from '../../theme';
import { useTheme } from '../../context/ThemeContext';

type Variant = 'display' | 'heading' | 'title' | 'reading' | 'body' | 'label';
type Script = 'latin' | 'devanagari' | 'other';

// Content language and app language often differ (a Hindi title in the English
// app), so the face follows the text itself rather than the i18n setting.
function scriptOf(text: string): Script {
  if (/[\u0900-\u097F]/.test(text)) return 'devanagari';
  if (/[\u0980-\u0D7F]/.test(text)) return 'other';
  return 'latin';
}

const serif: Record<Script, TextStyle> = {
  latin: { fontFamily: fonts.serif },
  devanagari: { fontFamily: fonts.devanagariSerif },
  other: { fontWeight: '700' },
};
const sans: Record<Script, TextStyle> = {
  latin: { fontFamily: fonts.sans },
  devanagari: {},
  other: {},
};
const sansBold: Record<Script, TextStyle> = {
  latin: { fontFamily: fonts.sansBold },
  devanagari: { fontWeight: '700' },
  other: { fontWeight: '700' },
};

// [latin size, latin line, indic size, indic line]. Yrsa runs small for its
// point size; Indic scripts need more line height for matras above and below.
const scale: Record<Variant, [number, number, number, number]> = {
  display: [34, 38, 27, 43],
  heading: [27, 31, 22, 35],
  title: [16, 22, 16, 26],
  reading: [17, 27, 17, 29],
  body: [15, 22, 15, 25],
  label: [13, 18, 13, 21],
};
const faces = { display: serif, heading: serif, title: sansBold, reading: sans, body: sans, label: sansBold };

interface AppTextProps extends Omit<TextProps, 'style' | 'children'> {
  variant?: Variant;
  tone?: 'strong' | 'muted' | 'accent';
  color?: string;
  style?: StyleProp<TextStyle>;
  children: string;
}

export function AppText({ variant = 'body', tone = 'strong', color, style, children, ...rest }: AppTextProps) {
  const { colors } = useTheme();
  const script = scriptOf(children);
  const [size, line, indicSize, indicLine] = scale[variant];
  const face = faces[variant][script];
  // No lineHeight on Android's own Indic fonts: it makes a shrink-wrapped label
  // drop its last word ("सभी देखें" drew as "सभी"). Their natural height is ample.
  const metrics =
    script === 'latin'
      ? { fontSize: size, lineHeight: line }
      : { fontSize: indicSize, ...(face.fontFamily ? { lineHeight: indicLine } : null) };

  return (
    <Text {...rest} style={[{ color: color ?? colors.ink[tone] }, metrics, face, style]}>
      {children}
    </Text>
  );
}
