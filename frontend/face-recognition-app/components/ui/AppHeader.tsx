import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LogOut } from 'lucide-react-native';
import { colors } from '@/constants/theme';
import { header } from '@/styles/common';

interface AppHeaderProps {
  name: string;
  subtitle: string;
  // Kept for callers; style A draws every avatar on the translucent header tint.
  avatarColor?: string;
  onLogout: () => void;
  // Draws a bottom border under the bar.
  bordered?: boolean;
}

// Top bar of the dashboards: avatar with the user's initial, name, subtitle and logout.
const AppHeader: React.FC<AppHeaderProps> = ({ name, subtitle, onLogout, bordered = false }) => (
  <View style={[header.bar, bordered && header.border]}>
    <View style={styles.content}>
      <View style={header.user}>
        <View style={header.avatar}>
          <Text style={header.avatarText}>{name.charAt(0)}</Text>
        </View>
        <View style={header.userInfo}>
          <Text style={header.userName}>{name}</Text>
          <Text style={header.userSubtitle}>{subtitle}</Text>
        </View>
      </View>
      <TouchableOpacity onPress={onLogout} style={header.logoutButton} accessibilityLabel="Cerrar sesión">
        <LogOut size={20} color={colors.white} />
      </TouchableOpacity>
    </View>
  </View>
);

const styles = StyleSheet.create({
  content: {
    ...header.content,
    ...header.row,
  },
});

export default AppHeader;
