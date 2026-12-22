import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { colors } from '@/constants/theme';
import api from '@/functions/api_function';
import StorageService from '@/functions/storage';

interface UserAvatarProps {
  userId: string;
  name: string;
  // Diameter in px.
  size?: number;
}

// Up to two initials of a name, e.g. "Ana María Gómez" -> "AM".
export const initials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');

// Round avatar with the user's stored photo (admin only endpoint). Shows the
// initials while the photo loads and when the user has none (404) or it fails.
const UserAvatar: React.FC<UserAvatarProps> = ({ userId, name, size = 40 }) => {
  const [token, setToken] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    const loadToken = async () => {
      try {
        const value = await StorageService.getToken();
        if (active) setToken(value ?? null);
      } catch {
        if (active) setFailed(true);
      }
    };
    loadToken();
    return () => {
      active = false;
    };
  }, []);

  // A different user (recycled row) starts over.
  useEffect(() => {
    setLoaded(false);
    setFailed(false);
  }, [userId]);

  const circle = { width: size, height: size, borderRadius: size / 2 };

  return (
    <View style={[styles.avatar, circle]}>
      {!loaded && <Text style={[styles.initials, { fontSize: Math.round(size * 0.36) }]}>{initials(name)}</Text>}
      {token && !failed && (
        <Image
          source={{
            uri: `${api.defaults.baseURL}/users/${userId}/photo`,
            headers: { Authorization: `Bearer ${token}` },
          }}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          style={[StyleSheet.absoluteFill, circle]}
          accessibilityIgnoresInvertColors
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  avatar: {
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  initials: {
    color: colors.primaryDark,
    fontWeight: '700',
  },
});

export default UserAvatar;
