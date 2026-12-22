import React from 'react';
import { StyleProp, StyleSheet, Text, TextStyle, View } from 'react-native';
import { stat } from '@/styles/common';

interface StatCardProps {
  label: string;
  value: React.ReactNode;
  icon: React.ReactNode;
  iconBackground: string;
  // 'stacked': icon on top, then label and value. 'inline': label and value left, icon right.
  layout: 'stacked' | 'inline';
  // Extra icon at the top right of a stacked card.
  trailing?: React.ReactNode;
  valueStyle?: StyleProp<TextStyle>;
}

// White card with one figure, used by the admin panel and the employee history.
const StatCard: React.FC<StatCardProps> = ({ label, value, icon, iconBackground, layout, trailing, valueStyle }) => {
  const labelAndValue = (
    <>
      <Text style={stat.label}>{label}</Text>
      <Text style={[stat.value, valueStyle]}>{value}</Text>
    </>
  );

  if (layout === 'inline') {
    return (
      <View style={stat.card}>
        <View style={styles.inlineContent}>
          <View style={styles.inlineInfo}>{labelAndValue}</View>
          <View style={[styles.inlineIcon, { backgroundColor: iconBackground }]}>{icon}</View>
        </View>
      </View>
    );
  }

  return (
    <View style={stat.card}>
      <View style={styles.stackedHeader}>
        <View style={[styles.stackedIcon, { backgroundColor: iconBackground }]}>{icon}</View>
        {trailing}
      </View>
      {labelAndValue}
    </View>
  );
};

const styles = StyleSheet.create({
  stackedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  stackedIcon: {
    width: 40,
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inlineInfo: {
    flex: 1,
  },
  inlineIcon: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default StatCard;
