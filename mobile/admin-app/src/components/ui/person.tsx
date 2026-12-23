import React from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { colors, spacing, typography } from '../../theme';
import { whatsappNumber } from '../../utils/format';
import { IconName, Press } from './buttons';
import { toast } from './feedback';
import { Initials, surface } from './list';

export async function openLink(url: string, failure = 'Could not open that on this phone.') {
  try {
    await Linking.openURL(url);
  } catch {
    toast(failure, 'bad');
  }
}

/** Who this is, plus the fastest ways to reach them. */
export function PersonHeader({
  name,
  line,
  phone,
  whatsapp,
  email,
  status,
}: {
  name: string;
  line?: string;
  phone?: string | null;
  whatsapp?: string | null;
  email?: string | null;
  status?: React.ReactNode;
}) {
  const chat = whatsappNumber(whatsapp || phone);
  const ways: { icon: IconName; label: string; url: string }[] = [
    ...(phone ? [{ icon: 'phone-outline' as const, label: 'Call', url: `tel:${phone.replace(/[^\d+]/g, '')}` }] : []),
    ...(chat ? [{ icon: 'whatsapp' as const, label: 'WhatsApp', url: `https://wa.me/${chat}` }] : []),
    ...(email ? [{ icon: 'email-outline' as const, label: 'Email', url: `mailto:${email}` }] : []),
  ];
  return (
    <View style={styles.wrap}>
      <View style={styles.top}>
        <Initials name={name} size={64} />
        <View style={styles.text}>
          <Text style={styles.name}>{name}</Text>
          {line ? <Text style={styles.line}>{line}</Text> : null}
          {status ? <View style={styles.status}>{status}</View> : null}
        </View>
      </View>
      {ways.length ? (
        <View style={styles.ways}>
          {ways.map((way) => (
            <Press key={way.label} onPress={() => openLink(way.url)} label={`${way.label} ${name}`} role="link" wrapStyle={styles.wayWrap} style={styles.way}>
              <Icon name={way.icon} size={22} color={colors.primary.saffron} />
              <Text style={styles.wayText}>{way.label}</Text>
            </Press>
          ))}
        </View>
      ) : null}
    </View>
  );
}

export interface Fact {
  label: string;
  value?: string | number | null | false;
  /** Longer text that reads better on its own line. */
  long?: boolean;
  link?: string | null;
}

/** Label and value pairs. Anything the person left blank is simply not shown. */
export function Facts({ items }: { items: Fact[] }) {
  const shown = items.filter((item) => item.value !== undefined && item.value !== null && item.value !== '' && item.value !== false);
  if (!shown.length) return null;
  return (
    <View style={surface.card}>
      {shown.map((item, index) => (
        <View key={item.label} style={[styles.fact, item.long && styles.factLong, index > 0 && styles.divided]}>
          <Text style={[styles.factLabel, !item.long && styles.factLabelSide]}>{item.label}</Text>
          <Text
            style={[styles.factValue, item.long ? null : styles.factValueSide, !!item.link && styles.link]}
            selectable={!item.link}
            onPress={item.link ? () => openLink(item.link as string) : undefined}
            accessibilityRole={item.link ? 'link' : undefined}
          >
            {String(item.value)}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  text: { flex: 1, gap: 2 },
  name: { ...typography.titleLg, color: colors.text.primary },
  line: { ...typography.bodySm, color: colors.text.secondary },
  status: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: spacing.xs },
  ways: { flexDirection: 'row', gap: spacing.sm },
  wayWrap: { flex: 1 },
  way: {
    minHeight: 64,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border.maroon,
    backgroundColor: colors.background.warmWhite,
  },
  wayText: { ...typography.label, color: colors.text.primary },
  fact: { flexDirection: 'row', gap: spacing.md, paddingHorizontal: spacing.md, paddingVertical: spacing.smd },
  factLong: { flexDirection: 'column', gap: 2 },
  divided: { borderTopWidth: 1, borderTopColor: colors.border.gold },
  factLabel: { ...typography.bodySm, color: colors.text.secondary },
  factLabelSide: { width: 112, paddingTop: 1 },
  factValue: { ...typography.body, color: colors.text.primary },
  factValueSide: { flex: 1 },
  link: { color: colors.primary.saffron, textDecorationLine: 'underline' },
});
