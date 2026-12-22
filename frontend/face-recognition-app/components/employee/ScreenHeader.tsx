import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowLeft } from 'lucide-react-native';
import { colors } from '@/constants/theme';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  onBack: () => void;
  backLabel: string;
}

// Indigo header of the employee sub-screens: round back button, title and subtitle.
const ScreenHeader: React.FC<ScreenHeaderProps> = ({ title, subtitle, onBack, backLabel }) => (
  <View style={styles.header}>
    <Pressable
      onPress={onBack}
      accessibilityRole="button"
      accessibilityLabel={backLabel}
      style={({ pressed }) => [styles.back, pressed && styles.pressed]}
    >
      <ArrowLeft size={20} color={colors.white} />
    </Pressable>
    <View style={styles.titles}>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  </View>
);

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.primary,
    paddingTop: 28,
    paddingHorizontal: 24,
    paddingBottom: 28,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  back: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.onPrimaryMuted,
  },
  pressed: {
    opacity: 0.8,
  },
  titles: {
    flex: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.white,
  },
  subtitle: {
    marginTop: 2,
    fontSize: 13,
    color: colors.primaryTint,
  },
});

export default ScreenHeader;
