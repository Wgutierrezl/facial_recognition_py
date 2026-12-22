import type { TextStyle, ViewStyle } from 'react-native';
import { colors, radius } from '@/constants/theme';

// Style blocks repeated across screens. They are plain objects so each screen
// can spread them into its own StyleSheet and add what is specific to it.

export const shadows = {
  sm: {
    elevation: 1,
    shadowColor: colors.text,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
  },
  md: {
    elevation: 3,
    shadowColor: colors.text,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.07,
    shadowRadius: 16,
  },
  lg: {
    elevation: 6,
    shadowColor: colors.text,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.09,
    shadowRadius: 24,
  },
  button: {
    elevation: 3,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
  },
} satisfies Record<string, ViewStyle>;

// White card used for stats, filters and lists.
export const card: ViewStyle = {
  backgroundColor: colors.surface,
  borderRadius: radius.lg,
  ...shadows.md,
};

// Larger white card that holds a whole form or the clock.
export const panel: ViewStyle = {
  backgroundColor: colors.surface,
  borderRadius: radius.xl,
  ...shadows.lg,
  paddingHorizontal: 28,
  paddingVertical: 28,
};

// Screen background behind the employee and auth screens.
export const screen: ViewStyle = {
  flex: 1,
  backgroundColor: colors.background,
};

// Top bar with the user's avatar and the logout button.
export const header = {
  bar: {
    backgroundColor: colors.primary,
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
  },
  border: {},
  content: {
    maxWidth: 1280,
    marginHorizontal: 'auto',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 24,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  user: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexShrink: 1,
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
    fontWeight: '700',
    fontSize: 16,
  },
  userInfo: {
    flexShrink: 1,
  },
  userName: {
    fontWeight: '700',
    color: colors.white,
    fontSize: 18,
  },
  userSubtitle: {
    fontSize: 13,
    color: colors.primaryTint,
  },
  logoutButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    backgroundColor: colors.onPrimaryMuted,
  },
} satisfies Record<string, ViewStyle | TextStyle>;

// Red box that shows a form error.
export const errorBox = {
  box: {
    backgroundColor: colors.dangerSoft,
    borderColor: colors.red300,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 16,
  },
  text: {
    color: colors.danger,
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
  fontSize: 13,
  fontWeight: '600',
  color: colors.text,
  marginBottom: 8,
};

// Bordered text field. Only view properties, so it fits a TextInput and the dropdown's TouchableOpacity.
export const input = {
  borderColor: colors.border,
  borderWidth: 1.5,
  borderRadius: radius.md,
  backgroundColor: colors.surface,
} satisfies ViewStyle;

// Label and figure inside a stat card.
export const stat = {
  card: {
    ...card,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  label: {
    fontSize: 13,
    color: colors.textMuted,
    marginBottom: 4,
  },
  value: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.text,
  },
} satisfies Record<string, ViewStyle | TextStyle>;

// Round tinted box that holds a screen's header icon.
export const iconCircle: ViewStyle = {
  paddingHorizontal: 12,
  paddingVertical: 12,
  backgroundColor: colors.primarySoft,
  borderRadius: 50,
  marginBottom: 16,
};
