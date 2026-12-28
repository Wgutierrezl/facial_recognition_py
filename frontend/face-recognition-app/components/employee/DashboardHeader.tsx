import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LogOut, MapPin } from 'lucide-react-native';
import { colors, radius } from '@/constants/theme';
import { longDate } from '@/utils/date';
import { useTimeFormatter } from '@/hooks/useTimeFormatter';

interface DashboardHeaderProps {
  name: string;
  placeName: string;
  now: Date;
  onLogout: () => void;
}

// Up to two initials of a full name, e.g. "Ana María López" -> "AM".
export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');
}

// Indigo header of the employee dashboard: avatar, date, greeting, logout, clock and place pill.
const DashboardHeader: React.FC<DashboardHeaderProps> = ({ name, placeName, now, onLogout }) => {
  const firstName = name.trim().split(/\s+/)[0];
  // "17:30", or "5:30" with a smaller "p. m." in the 12-hour format.
  const [clock, ...period] = useTimeFormatter()(now).split(' ');
  const suffix = period.join(' ');

  return (
    <View style={styles.header}>
      <View style={styles.topRow}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials(name)}</Text>
        </View>
        <View style={styles.greeting}>
          <Text style={styles.date}>{longDate(now)}</Text>
          <Text style={styles.hello} numberOfLines={1}>{`Hola, ${firstName}`}</Text>
        </View>
        <Pressable
          onPress={onLogout}
          accessibilityRole="button"
          accessibilityLabel="Cerrar sesión"
          style={({ pressed }) => [styles.logout, pressed && styles.pressed]}
        >
          <LogOut size={20} color={colors.white} />
        </Pressable>
      </View>

      <View style={styles.bottomRow}>
        <Text style={styles.clock}>
          {clock}
          {suffix ? <Text style={styles.clockSuffix}>{` ${suffix}`}</Text> : null}
        </Text>
        <View style={styles.placePill}>
          <MapPin size={14} color={colors.white} />
          <Text style={styles.placeText} numberOfLines={1}>{placeName}</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    backgroundColor: colors.primary,
    paddingTop: 28,
    paddingHorizontal: 24,
    paddingBottom: 64,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    gap: 18,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.onPrimaryMuted,
  },
  avatarText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '700',
  },
  greeting: {
    flex: 1,
  },
  date: {
    fontSize: 13,
    color: colors.primaryTint,
  },
  hello: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.white,
  },
  logout: {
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
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
  },
  clock: {
    fontSize: 52,
    fontWeight: '800',
    letterSpacing: -1.5,
    color: colors.white,
    fontVariant: ['tabular-nums'],
  },
  clockSuffix: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: 0,
  },
  placePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
    marginBottom: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.onPrimaryMuted,
  },
  placeText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.white,
    flexShrink: 1,
  },
});

export default DashboardHeader;
