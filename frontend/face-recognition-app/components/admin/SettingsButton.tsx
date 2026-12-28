import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Settings } from 'lucide-react-native';
import { colors, radius, spacing } from '@/constants/theme';
import { shadows } from '@/styles/common';
import { useSettingsContext } from '../context/SettingsContext';
import { TimeFormat } from '@/functions/models/settings';
import { formatTime } from '@/utils/date';
import Button from '../ui/Button';
import { headerButton } from './AdminHeader';

const FORMATS: { value: TimeFormat; label: string }[] = [
  { value: '12h', label: '12 horas' },
  { value: '24h', label: '24 horas' },
];

// Fixed sample time of the preview line.
const SAMPLE = '17:30';

// Header button that opens the "Ajustes" dialog, where the admin picks the time
// format of the whole organization. The dialog is pinned to the top, like the
// "Nueva sede" one, so it reads the same on every screen size.
const SettingsButton: React.FC = () => {
  const [open, setOpen] = useState(false);
  const { timeFormat, setTimeFormat } = useSettingsContext();

  const choose = (format: TimeFormat) => {
    if (format !== timeFormat) setTimeFormat(format);
  };

  return (
    <>
      <TouchableOpacity
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel="Ajustes"
        style={headerButton}
      >
        <Settings size={20} color={colors.white} />
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} accessibilityLabel="Cerrar ajustes" />
          <View style={styles.dialog}>
            <Text style={styles.title} accessibilityRole="header">
              Ajustes
            </Text>
            <Text style={styles.label}>Formato de hora</Text>
            <View style={styles.segments} accessibilityRole="radiogroup">
              {FORMATS.map(({ value, label }) => {
                const selected = value === timeFormat;
                return (
                  <TouchableOpacity
                    key={value}
                    onPress={() => choose(value)}
                    accessibilityRole="radio"
                    accessibilityLabel={label}
                    accessibilityState={{ checked: selected }}
                    style={[styles.segment, selected && styles.segmentSelected]}
                  >
                    <Text style={[styles.segmentText, selected && styles.segmentTextSelected]}>{label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <Text style={styles.preview}>{`Ejemplo: ${formatTime(SAMPLE, timeFormat)}`}</Text>
            <Button label="Cerrar" variant="secondary" onPress={() => setOpen(false)} style={styles.close} />
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(17,24,39,0.45)',
    justifyContent: 'flex-start',
    paddingTop: 96,
    paddingHorizontal: spacing.lg,
  },
  dialog: {
    width: '100%',
    maxWidth: 480,
    marginHorizontal: 'auto',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.md,
    ...shadows.lg,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  segments: {
    flexDirection: 'row',
    padding: 4,
    gap: 4,
    borderRadius: radius.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  segment: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentSelected: {
    backgroundColor: colors.primary,
  },
  segmentText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textMuted,
  },
  segmentTextSelected: {
    color: colors.white,
  },
  preview: {
    fontSize: 13,
    color: colors.textMuted,
  },
  close: {
    minHeight: 48,
  },
});

export default SettingsButton;
