import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { Check } from 'lucide-react-native';
import { colors, radius, spacing } from '@/constants/theme';
import { shadows } from '@/styles/common';
import { AreaResponse } from '@/functions/models/area';
import { PlaceResponse } from '@/functions/models/place';
import { UserResponse } from '@/functions/models/user';
import { AdminAttendanceFilters, Period } from '@/utils/attendance';
import Chip from '../ui/Chip';

interface FilterBarProps {
  places: PlaceResponse[];
  areas: AreaResponse[];
  employees: UserResponse[];
  filters: AdminAttendanceFilters;
  period: Period | undefined;
  onPeriod: (period: Period | undefined) => void;
  onChange: <K extends keyof AdminAttendanceFilters>(key: K, value: AdminAttendanceFilters[K]) => void;
}

const PERIODS: { value: Period; label: string }[] = [
  { value: 'today', label: 'Hoy' },
  { value: 'week', label: 'Semana' },
  { value: 'month', label: 'Mes' },
];

type Picker = 'placeId' | 'areaId' | 'userId';

interface Option {
  value: string | number;
  label: string;
}

// Period chips and the place, area and employee dropdown chips of the attendance list.
const FilterBar: React.FC<FilterBarProps> = ({ places, areas, employees, filters, period, onPeriod, onChange }) => {
  const [open, setOpen] = useState<Picker | null>(null);

  const pickers: Record<Picker, { title: string; allLabel: string; options: Option[] }> = {
    placeId: {
      title: 'Sede',
      allLabel: 'Todas',
      options: places.map((place) => ({ value: place.id, label: place.name })),
    },
    areaId: {
      title: 'Área',
      allLabel: 'Todas',
      options: areas.map((area) => ({ value: area.id, label: area.name })),
    },
    userId: {
      title: 'Empleado',
      allLabel: 'Todos',
      options: employees.map((emp) => ({ value: emp.user_id, label: emp.name })),
    },
  };

  // Chip text: the chosen option, or the filter name while it shows everything.
  const chipLabel = (key: Picker) => {
    const value = filters[key];
    const picker = pickers[key];
    return (value && picker.options.find((option) => option.value === value)?.label) || picker.title;
  };

  const choose = (key: Picker, value: string | number | undefined) => {
    if (key === 'userId') onChange('userId', value === undefined ? undefined : String(value));
    else onChange(key, value === undefined ? undefined : Number(value));
    setOpen(null);
  };

  const current = open ? pickers[open] : null;

  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
        style={styles.scroller}
      >
        {PERIODS.map(({ value, label }) => (
          <Chip
            key={value}
            label={label}
            selected={period === value}
            // A second tap on the active period goes back to every date.
            onPress={() => onPeriod(period === value ? undefined : value)}
          />
        ))}
        {(['placeId', 'areaId', 'userId'] as Picker[]).map((key) => (
          <Chip
            key={key}
            label={chipLabel(key)}
            dropdown
            selected={Boolean(filters[key])}
            onPress={() => setOpen(key)}
            accessibilityLabel={`Filtrar por ${pickers[key].title.toLowerCase()}`}
          />
        ))}
      </ScrollView>

      {open && current && (
        // No slide animation, so it also suits reduce motion.
        <Modal visible transparent animationType="none" onRequestClose={() => setOpen(null)}>
          <Pressable style={styles.backdrop} onPress={() => setOpen(null)} accessibilityLabel="Cerrar">
            <Pressable style={styles.sheet} onPress={() => {}}>
              <Text style={styles.sheetTitle}>{current.title}</Text>
              <ScrollView style={styles.options}>
                {[{ value: undefined, label: current.allLabel }, ...current.options].map((option) => {
                  const active = (filters[open] ?? undefined) === option.value;
                  return (
                    <TouchableOpacity
                      key={String(option.value ?? 'all')}
                      onPress={() => choose(open, option.value)}
                      accessibilityRole="button"
                      accessibilityLabel={option.label}
                      accessibilityState={{ selected: active }}
                      style={styles.option}
                    >
                      <Text style={[styles.optionText, active && styles.optionActive]}>{option.label}</Text>
                      {active && <Check size={18} color={colors.primary} />}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </Pressable>
          </Pressable>
        </Modal>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  scroller: {
    flexGrow: 0,
    marginBottom: spacing.lg,
  },
  row: {
    gap: spacing.sm,
  },
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlayLight,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingTop: spacing.xl,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxl,
    maxHeight: '70%',
    width: '100%',
    maxWidth: 640,
    marginHorizontal: 'auto',
    ...shadows.lg,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  options: {
    flexGrow: 0,
  },
  option: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
  },
  optionText: {
    fontSize: 15,
    color: colors.text,
  },
  optionActive: {
    fontWeight: '700',
    color: colors.primaryDark,
  },
});

export default FilterBar;
