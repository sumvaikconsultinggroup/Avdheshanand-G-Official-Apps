import React from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { AppText } from '../../components/common';

interface Teaching { title: string; body: string; image: number }

/** Full-height photographs you swipe through, with the next one always peeking in. */
export function TeachingsCarousel({ items }: { items: Teaching[] }) {
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(width * 0.78, 340);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      decelerationRate="fast"
      snapToInterval={cardWidth + GAP}
      contentContainerStyle={styles.rail}
    >
      {items.map((item) => (
        // minHeight, not height: long Tamil or Malayalam copy grows the card instead of clipping.
        <View key={item.title} style={[styles.card, { width: cardWidth }]}>
          <Image source={item.image} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
          <LinearGradient
            colors={['rgba(26,10,8,0)', 'rgba(26,10,8,0.7)', 'rgba(26,10,8,0.92)']}
            locations={[0.2, 0.62, 1]}
            style={StyleSheet.absoluteFill}
          />
          <AppText variant="heading" color="#FFFFFF" accessibilityRole="header">{item.title}</AppText>
          <AppText color="#F3E6DC">{item.body}</AppText>
        </View>
      ))}
    </ScrollView>
  );
}

const GAP = 12;
const styles = StyleSheet.create({
  rail: { paddingHorizontal: 20, gap: GAP },
  card: {
    minHeight: 400, borderRadius: 20, overflow: 'hidden', backgroundColor: '#1A0A08',
    justifyContent: 'flex-end', padding: 20, paddingTop: 170, gap: 6,
  },
});
