import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors } from '@/constants/theme';
import { input } from '@/styles/common';

export interface DropdownOption<T> {
  value: T;
  label: string;
}

interface DropdownProps<T> {
  options: DropdownOption<T>[];
  value: T | null | undefined;
  // Shown on the button while nothing is selected.
  placeholder: string;
  onSelect: (value: T | undefined) => void;
  // Adds a first option that clears the selection, e.g. "Todas las sedes".
  allLabel?: string;
  // Shown as a disabled row when there are no options.
  emptyLabel?: string;
  // 'compact' for the admin filters, 'regular' for form fields.
  size?: 'compact' | 'regular';
}

// Button that opens an inline list of options and closes it after a choice.
function Dropdown<T extends string | number>({
  options,
  value,
  placeholder,
  onSelect,
  allLabel,
  emptyLabel,
  size = 'regular',
}: DropdownProps<T>) {
  const [open, setOpen] = useState(false);
  const sized = size === 'compact' ? styles.compact : styles.regular;
  const selectedLabel = value ? options.find((option) => option.value === value)?.label || placeholder : placeholder;

  const choose = (next: T | undefined) => {
    onSelect(next);
    setOpen(false);
  };

  return (
    <>
      <TouchableOpacity onPress={() => setOpen(!open)} style={[styles.button, sized, size === 'regular' && styles.fullWidth]}>
        <Text style={[styles.text, !value && styles.placeholder]}>{selectedLabel}</Text>
      </TouchableOpacity>
      {open && (
        <View style={styles.list}>
          {allLabel !== undefined && (
            <TouchableOpacity onPress={() => choose(undefined)} style={[styles.item, sized]}>
              <Text style={styles.text}>{allLabel}</Text>
            </TouchableOpacity>
          )}
          {options.map((option) => (
            <TouchableOpacity key={String(option.value)} onPress={() => choose(option.value)} style={[styles.item, sized]}>
              <Text style={styles.text}>{option.label}</Text>
            </TouchableOpacity>
          ))}
          {options.length === 0 && emptyLabel !== undefined && (
            <View style={[styles.item, sized]}>
              <Text style={[styles.text, styles.placeholder]}>{emptyLabel}</Text>
            </View>
          )}
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  button: input,
  compact: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  regular: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  fullWidth: {
    width: '100%',
  },
  text: {
    fontSize: 14,
    color: colors.gray900,
  },
  placeholder: {
    color: colors.gray400,
  },
  list: {
    borderColor: colors.gray300,
    borderWidth: 1,
    borderRadius: 8,
    marginTop: 8,
    backgroundColor: colors.white,
  },
  item: {
    borderBottomColor: colors.gray200,
    borderBottomWidth: 1,
  },
});

export default Dropdown;
