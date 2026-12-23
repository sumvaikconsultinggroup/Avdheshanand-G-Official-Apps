import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, FlatListProps, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { colors, spacing, typography } from '../../theme';

const PAGE_SIZE = 8;

interface PagedFlatListProps<T> extends Omit<FlatListProps<T>, 'data'> {
  items: T[];
  /** Change this when a filter changes so the list returns to page 1. */
  resetKey?: unknown;
  pageSize?: number;
}

export function PagedFlatList<T>({
  items,
  resetKey,
  pageSize = PAGE_SIZE,
  ...rest
}: PagedFlatListProps<T>) {
  const listRef = useRef<FlatList<T>>(null);
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const skipFirstScroll = useRef(true);

  useEffect(() => {
    setPage(1);
  }, [resetKey]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  useEffect(() => {
    if (skipFirstScroll.current) {
      skipFirstScroll.current = false;
      return;
    }
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  }, [safePage]);

  const pageItems = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return items.slice(start, start + pageSize);
  }, [items, pageSize, safePage]);

  return (
    <FlatList
      ref={listRef}
      {...rest}
      data={pageItems}
      ListFooterComponent={
        totalPages > 1 ? (
          <ListPagination page={safePage} totalPages={totalPages} total={items.length} pageSize={pageSize} onPageChange={setPage} />
        ) : undefined
      }
    />
  );
}

function ListPagination({
  page,
  totalPages,
  total,
  pageSize,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  total: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}) {
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(total, page * pageSize);

  const step = (to: number, title: string, icon: 'chevron-left' | 'chevron-right', off: boolean) => (
    <Pressable
      style={({ pressed }) => [styles.button, pressed && styles.pressed, off && styles.off]}
      onPress={() => onPageChange(to)}
      disabled={off}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: off }}
    >
      <Icon name={icon} size={26} color={off ? colors.border.maroon : colors.primary.saffron} />
    </Pressable>
  );

  return (
    <View style={styles.bar}>
      {step(page - 1, 'Previous page', 'chevron-left', page <= 1)}
      <Text style={styles.count} accessibilityLabel={`Page ${page} of ${totalPages}`}>
        {start}–{end} of {total}
      </Text>
      {step(page + 1, 'Next page', 'chevron-right', page >= totalPages)}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  count: {
    ...typography.label,
    minWidth: 104,
    textAlign: 'center',
    color: colors.text.primary,
    fontVariant: ['tabular-nums'],
  },
  button: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border.maroon,
    backgroundColor: colors.background.warmWhite,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { backgroundColor: colors.background.cream },
  off: { borderColor: colors.border.gold, backgroundColor: 'transparent' },
});
