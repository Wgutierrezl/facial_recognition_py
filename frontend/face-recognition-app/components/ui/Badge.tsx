import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius } from '@/constants/theme';

export type BadgeTone = 'success' | 'warning' | 'danger' | 'primary' | 'neutral';

const tones: Record<BadgeTone, { background: string; text: string }> = {
  success: { background: colors.successSoft, text: colors.success },
  warning: { background: colors.warningSoft, text: colors.warning },
  danger: { background: colors.dangerSoft, text: colors.danger },
  primary: { background: colors.primarySoft, text: colors.primaryDark },
  neutral: { background: colors.gray100, text: colors.gray700 },
};

// Small rounded status chip, such as "En turno" or "Completo".
const Badge: React.FC<{ label: string; tone?: BadgeTone }> = ({ label, tone = 'neutral' }) => (
  <View style={[styles.chip, { backgroundColor: tones[tone].background }]}>
    <Text style={[styles.text, { color: tones[tone].text }]}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  chip: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  text: {
    fontSize: 12,
    fontWeight: '700',
  },
});

export default Badge;
