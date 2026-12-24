import React, { useMemo, useState } from 'react';
import { ScrollView, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { spacing } from '../../theme';

const GAP = spacing.sm;
const MAX_PER_PAGE = 3;

interface PagedPillRowProps {
  children: React.ReactElement[];
  style?: StyleProp<ViewStyle>;
}

/**
 * Horizontal pills that never show a cut-off chip.
 * Each page holds 1, 2, or 3 pills, and those pills fill the page.
 */
export function PagedPillRow({ children, style }: PagedPillRowProps) {
  const items = React.Children.toArray(children).filter(React.isValidElement) as React.ReactElement[];
  const [rowWidth, setRowWidth] = useState(0);
  const [widths, setWidths] = useState<number[]>([]);
  const measured = rowWidth > 0 && widths.length === items.length && widths.every((width) => width > 0);

  const pages = useMemo(() => {
    if (!measured) return [] as number[][];
    const groups: number[][] = [];
    let current: number[] = [];
    let used = 0;

    widths.forEach((width, index) => {
      const next = current.length === 0 ? width : used + GAP + width;
      const overflows = current.length > 0 && next > rowWidth;
      if (current.length >= MAX_PER_PAGE || overflows) {
        groups.push(current);
        current = [index];
        used = width;
        return;
      }
      current.push(index);
      used = next;
    });

    if (current.length) groups.push(current);
    return groups;
  }, [measured, rowWidth, widths]);

  return (
    <View style={style} onLayout={(event) => setRowWidth(event.nativeEvent.layout.width)}>
      <View style={styles.measure} pointerEvents="none">
        {items.map((child, index) => (
          <View
            key={String(child.key ?? index)}
            onLayout={(event) => {
              const width = Math.ceil(event.nativeEvent.layout.width);
              setWidths((prev) => {
                if (prev[index] === width && prev.length === items.length) return prev;
                const next = prev.slice(0, items.length);
                next[index] = width;
                return next;
              });
            }}
          >
            {child}
          </View>
        ))}
      </View>

      {measured ? (
        <ScrollView
          horizontal
          pagingEnabled
          nestedScrollEnabled
          showsHorizontalScrollIndicator={false}
          snapToInterval={rowWidth}
          snapToAlignment="start"
          decelerationRate="fast"
          disableIntervalMomentum
        >
          {pages.map((page, pageIndex) => (
            <View key={pageIndex} style={[styles.page, { width: rowWidth }]}>
              {page.map((itemIndex) => {
                const child = items[itemIndex] as React.ReactElement<{ style?: StyleProp<ViewStyle> }>;
                return (
                  <View key={String(child.key ?? itemIndex)} style={styles.slot}>
                    {React.cloneElement(child, {
                      style: [child.props.style, styles.fill],
                    })}
                  </View>
                );
              })}
            </View>
          ))}
        </ScrollView>
      ) : (
        <View style={styles.placeholder} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  measure: {
    position: 'absolute',
    opacity: 0,
    height: 0,
    overflow: 'hidden',
    flexDirection: 'row',
    left: 0,
    top: 0,
  },
  page: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: GAP,
  },
  slot: {
    flex: 1,
  },
  fill: {
    width: '100%',
    alignSelf: 'stretch',
    marginRight: 0,
  },
  placeholder: {
    height: 40,
  },
});
