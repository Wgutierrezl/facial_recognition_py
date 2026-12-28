import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius } from '@/constants/theme';

interface AdminHeaderProps {
  // Small line above the title, e.g. "Panel de administración".
  eyebrow?: string;
  title: string;
  // Square button drawn on the left, e.g. "Volver".
  leading?: React.ReactNode;
  // Square button drawn on the right, e.g. "Cerrar sesión".
  trailing?: React.ReactNode;
  // Extra bottom space so the content below can overlap the header.
  overlap?: boolean;
}

// Indigo header of the admin screens (style A), rounded at the bottom.
const AdminHeader: React.FC<AdminHeaderProps> = ({ eyebrow, title, leading, trailing, overlap = false }) => (
  <View style={[styles.bar, overlap && styles.overlap]}>
    <View style={styles.row}>
      {leading}
      <View style={styles.titles}>
        {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
      </View>
      {trailing}
    </View>
  </View>
);

// 44x44 translucent button that sits on the header.
export const headerButton = {
  width: 44,
  height: 44,
  borderRadius: radius.md,
  backgroundColor: 'rgba(255, 255, 255, 0.15)',
  alignItems: 'center',
  justifyContent: 'center',
} as const;

const styles = StyleSheet.create({
  bar: {
    backgroundColor: colors.primary,
    paddingTop: 28,
    paddingHorizontal: 24,
    paddingBottom: 28,
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
  },
  overlap: {
    paddingBottom: 56,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    width: '100%',
    maxWidth: 1280,
    marginHorizontal: 'auto',
  },
  titles: {
    flex: 1,
  },
  eyebrow: {
    fontSize: 13,
    color: colors.primaryTint,
    marginBottom: 2,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.white,
  },
});

export default AdminHeader;
