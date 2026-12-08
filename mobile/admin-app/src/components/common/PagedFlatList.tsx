import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, FlatListProps, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { borderRadius, colors, spacing, typography } from '../../theme';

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
        ) : null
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

  return (
    <View style={styles.bar}>
      <Text style={styles.count}>{start}–{end} of {total}</Text>
      <View style={styles.controls}>
        <TouchableOpacity
          style={[styles.button, page <= 1 && styles.buttonDisabled]}
          onPress={() => onPageChange(page - 1)}
          disabled={page <= 1}
          activeOpacity={0.85}
        >
          <Text style={[styles.buttonText, page <= 1 && styles.buttonTextDisabled]}>Previous</Text>
        </TouchableOpacity>
        <Text style={styles.pageLabel}>{page} / {totalPages}</Text>
        <TouchableOpacity
          style={[styles.button, page >= totalPages && styles.buttonDisabled]}
          onPress={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          activeOpacity={0.85}
        >
          <Text style={[styles.buttonText, page >= totalPages && styles.buttonTextDisabled]}>Next</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border.gold as string,
    backgroundColor: colors.background.warmWhite,
    gap: spacing.sm,
  },
  count: {
    ...typography.bodySm,
    color: colors.text.secondary,
    textAlign: 'center',
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  button: {
    minHeight: 44,
    minWidth: 96,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primary.maroon,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: {
    backgroundColor: colors.background.sandstone,
  },
  buttonText: {
    ...typography.label,
    color: colors.text.white,
  },
  buttonTextDisabled: {
    color: colors.text.secondary,
  },
  pageLabel: {
    ...typography.titleSm,
    color: colors.primary.maroon,
  },
});
