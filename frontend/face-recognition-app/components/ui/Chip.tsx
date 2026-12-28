import React from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { ChevronDown } from 'lucide-react-native';
import { colors, radius } from '@/constants/theme';

interface ChipProps {
  label: string;
  onPress: () => void;
  // Dark filled chip, e.g. the active period.
  selected?: boolean;
  // Adds a down arrow: the chip opens a list of options.
  dropdown?: boolean;
  // Defaults to the label.
  accessibilityLabel?: string;
}

// Pill-shaped filter chip of style A.
const Chip: React.FC<ChipProps> = ({ label, onPress, selected = false, dropdown = false, accessibilityLabel }) => (
  <TouchableOpacity
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel={accessibilityLabel ?? label}
    accessibilityState={{ selected }}
    style={[styles.chip, selected ? styles.selected : styles.idle]}
  >
    <Text style={[styles.text, selected && styles.selectedText]} numberOfLines={1}>
      {label}
    </Text>
    {dropdown && <ChevronDown size={14} color={selected ? colors.white : colors.textMuted} />}
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  chip: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
  },
  idle: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  },
  selected: {
    backgroundColor: colors.gray900,
    borderColor: colors.gray900,
  },
  text: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
    maxWidth: 140,
  },
  selectedText: {
    color: colors.white,
  },
});

export default Chip;
