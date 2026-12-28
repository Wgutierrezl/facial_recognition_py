import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '@/constants/theme';
import { shadows } from '@/styles/common';

interface ActionButtonProps {
  label: string;
  // Receives the icon color, so the icon follows the enabled or disabled look.
  renderIcon: (color: string) => React.ReactNode;
  onPress: () => void;
  disabled: boolean;
}

const DISABLED_TEXT = '#9CA3AF';

// Half-width entry/exit button: indigo when it applies, flat white with a border when it does not.
const ActionButton: React.FC<ActionButtonProps> = ({ label, renderIcon, onPress, disabled }) => {
  const textColor = disabled ? DISABLED_TEXT : colors.white;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.base,
        disabled ? styles.disabled : [styles.enabled, shadows.button],
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.content}>
        {renderIcon(textColor)}
        <Text style={[styles.label, { color: textColor }]} numberOfLines={1}>
          {label}
        </Text>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    flex: 1,
    height: 56,
    borderRadius: 16,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  enabled: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  disabled: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  },
  pressed: {
    opacity: 0.85,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
  },
});

export default ActionButton;
