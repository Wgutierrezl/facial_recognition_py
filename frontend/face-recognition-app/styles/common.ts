import type { TextStyle, ViewStyle } from 'react-native';
import { colors } from '@/constants/theme';

// Style blocks repeated across screens. They are plain objects so each screen
// can spread them into its own StyleSheet and add what is specific to it.

export const shadows = {
  sm: {
    elevation: 2,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 1,
  },
  md: {
    elevation: 4,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  lg: {
    elevation: 5,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  button: {
    elevation: 4,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
} satisfies Record<string, ViewStyle>;

// White card used for stats, filters and lists.
export const card: ViewStyle = {
  backgroundColor: colors.white,
  borderRadius: 12,
  ...shadows.md,
};

// Larger white card that holds a whole form or the clock.
export const panel: ViewStyle = {
  backgroundColor: colors.white,
  borderRadius: 16,
  ...shadows.lg,
  paddingHorizontal: 32,
  paddingVertical: 32,
};

// Screen background behind the employee and auth screens.
export const screen: ViewStyle = {
  flex: 1,
  backgroundColor: colors.sky50,
};

// Top bar with the user's avatar and the logout button.
export const header = {
  bar: {
    backgroundColor: colors.white,
    ...shadows.sm,
  },
  border: {
    borderBottomWidth: 1,
    borderBottomColor: colors.gray200,
  },
  content: {
    maxWidth: 1280,
    marginHorizontal: 'auto',
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  user: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: colors.white,
    fontWeight: '700',
    fontSize: 16,
  },
  userInfo: {
    marginRight: 16,
  },
  userName: {
    fontWeight: '600',
    color: colors.gray900,
    fontSize: 14,
  },
  userSubtitle: {
    fontSize: 12,
    color: colors.gray600,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
} satisfies Record<string, ViewStyle | TextStyle>;

// Red box that shows a form error.
export const errorBox = {
  box: {
    backgroundColor: colors.red100,
    borderColor: colors.red300,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 16,
  },
  text: {
    color: colors.red700,
    fontSize: 14,
  },
} satisfies Record<string, ViewStyle | TextStyle>;

// "Volver" link with an arrow.
export const backButton = {
  button: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  text: {
    color: colors.gray600,
    marginLeft: 8,
    fontSize: 14,
  },
} satisfies Record<string, ViewStyle | TextStyle>;

// Label above a form field.
export const formLabel: TextStyle = {
  fontSize: 12,
  fontWeight: '500',
  color: colors.gray700,
  marginBottom: 8,
};

// Bordered text field.
export const input: TextStyle = {
  borderColor: colors.gray300,
  borderWidth: 1,
  borderRadius: 8,
  backgroundColor: colors.white,
};

// Label and figure inside a stat card.
export const stat = {
  card: {
    ...card,
    paddingHorizontal: 24,
    paddingVertical: 24,
  },
  label: {
    fontSize: 12,
    color: colors.gray600,
    marginBottom: 4,
  },
  value: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.gray900,
  },
} satisfies Record<string, ViewStyle | TextStyle>;

// Round tinted box that holds a screen's header icon.
export const iconCircle: ViewStyle = {
  paddingHorizontal: 12,
  paddingVertical: 12,
  backgroundColor: colors.blue100,
  borderRadius: 50,
  marginBottom: 16,
};
