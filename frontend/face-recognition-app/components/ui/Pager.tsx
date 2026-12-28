import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { colors, spacing } from '@/constants/theme';
import { Page, paginate } from '@/utils/pagination';

interface PagerProps {
  page: number;
  pageCount: number;
  from: number;
  to: number;
  total: number;
  onPrevious: () => void;
  onNext: () => void;
}

// Page of `items` plus the pager handlers. Goes back to the first page whenever
// `items` is a new list (a filter or a search changed).
export function usePagedList<T>(items: T[], pageSize: number): PagerProps & Page<T> {
  const [state, setState] = useState({ items, page: 1 });
  const requested = state.items === items ? state.page : 1;
  const current = paginate(items, requested, pageSize);

  return {
    ...current,
    onPrevious: () => setState({ items, page: Math.max(1, current.page - 1) }),
    onNext: () => setState({ items, page: Math.min(current.pageCount, current.page + 1) }),
  };
}

const PagerButton: React.FC<{
  label: string;
  accessibilityLabel: string;
  disabled: boolean;
  onPress: () => void;
  direction: 'previous' | 'next';
}> = ({ label, accessibilityLabel, disabled, onPress, direction }) => {
  const color = disabled ? colors.gray400 : colors.primaryDark;
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      style={[styles.button, disabled && styles.buttonDisabled]}
    >
      {direction === 'previous' && <ChevronLeft size={16} color={color} />}
      <Text style={[styles.buttonText, { color }]}>{label}</Text>
      {direction === 'next' && <ChevronRight size={16} color={color} />}
    </TouchableOpacity>
  );
};

// "Anterior · Página 1 de 8 · Siguiente" under a paginated list; hidden when
// everything fits on one page.
const Pager: React.FC<PagerProps> = ({ page, pageCount, from, to, total, onPrevious, onNext }) => {
  if (pageCount <= 1) return null;

  return (
    <View style={styles.pager}>
      <PagerButton
        label="Anterior"
        accessibilityLabel="Página anterior"
        disabled={page <= 1}
        onPress={onPrevious}
        direction="previous"
      />
      <View style={styles.info}>
        <Text style={styles.page}>{`Página ${page} de ${pageCount}`}</Text>
        <Text style={styles.range}>{`Mostrando ${from}–${to} de ${total}`}</Text>
      </View>
      <PagerButton
        label="Siguiente"
        accessibilityLabel="Página siguiente"
        disabled={page >= pageCount}
        onPress={onNext}
        direction="next"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  pager: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  button: {
    height: 40,
    borderRadius: 12,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  buttonDisabled: {
    backgroundColor: colors.gray100,
  },
  buttonText: {
    fontSize: 13,
    fontWeight: '700',
  },
  info: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  page: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  range: {
    fontSize: 11,
    color: colors.textMuted,
  },
});

export default Pager;
