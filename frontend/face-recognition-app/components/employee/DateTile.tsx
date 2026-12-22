import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '@/constants/theme';

// 40x40 indigo tile with the day number over the short month, e.g. "19" / "DIC".
const DateTile: React.FC<{ day: string; month: string }> = ({ day, month }) => (
  <View style={styles.tile}>
    <Text style={styles.day}>{day}</Text>
    <Text style={styles.month}>{month}</Text>
  </View>
);

const styles = StyleSheet.create({
  tile: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  day: {
    fontSize: 15,
    lineHeight: 17,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  month: {
    fontSize: 9,
    lineHeight: 11,
    fontWeight: '700',
    color: colors.primaryDark,
  },
});

export default DateTile;
