import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '@/constants/theme';

interface HoursBadgeProps {
  totalHours: number | null;
  // 'pill' is the rounded admin badge, 'tag' the smaller one in the employee history.
  variant: 'pill' | 'tag';
}

// Worked hours of a finished attendance, or "En progreso" while it is open.
const HoursBadge: React.FC<HoursBadgeProps> = ({ totalHours, variant }) => {
  const shape = variant === 'pill' ? styles.pill : styles.tag;
  const weight = variant === 'pill' ? styles.pillText : styles.tagText;

  return totalHours ? (
    <View style={[shape, styles.done]}>
      <Text style={[styles.text, weight, styles.doneText]}>{totalHours.toFixed(2)}h</Text>
    </View>
  ) : (
    <View style={[shape, styles.inProgress]}>
      <Text style={[styles.text, weight, styles.inProgressText]}>En progreso</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 9999,
    alignSelf: 'flex-start',
  },
  tag: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  done: {
    backgroundColor: colors.green100,
  },
  inProgress: {
    backgroundColor: colors.amber100,
  },
  text: {
    fontSize: 12,
  },
  pillText: {
    fontWeight: '500',
  },
  tagText: {
    fontWeight: '600',
  },
  doneText: {
    color: colors.green800,
  },
  inProgressText: {
    color: colors.amber800,
  },
});

export default HoursBadge;
