// Design tokens shared by every screen. Values follow the Tailwind palette the
// screens were designed with, so a token name says which shade it is.
export const colors = {
  white: '#ffffff',
  black: '#000',

  gray50: '#f9fafb',
  gray100: '#f3f4f6',
  gray200: '#e5e7eb',
  gray300: '#d1d5db',
  gray400: '#9ca3af',
  gray500: '#6b7280',
  gray600: '#4b5563',
  gray700: '#374151',
  gray900: '#111827',
  neutral400: '#a3a3a3',

  sky50: '#f0f9ff',
  blue50: '#f0f7ff',
  blue100: '#dbeafe',
  blue300: '#93c5fd',
  blue400: '#60a5fa',
  blue600: '#2563eb',

  green100: '#dcfce7',
  green400: '#4ade80',
  green600: '#16a34a',
  green700: '#15803d',
  green800: '#166534',
  emerald500: '#10b981',

  red100: '#fee2e2',
  red300: '#fca5a5',
  red400: '#f87171',
  red500: '#ef4444',
  red600: '#dc2626',
  red700: '#b91c1c',
  red800: '#991b1b',

  amber100: '#fef3c7',
  amber300: '#fcd34d',
  amber700: '#b45309',
  amber800: '#92400e',
  yellow600: '#ca8a04',

  purple100: '#f3e8ff',
  purple600: '#9333ea',

  orange200: '#fed7aa',
  orange600: '#ea580c',

  // Translucent layers used by the camera modal and the dashboard buttons.
  overlay: 'rgba(0, 0, 0, 0.95)',
  overlayLight: 'rgba(0, 0, 0, 0.3)',
  darkCard: 'rgba(17, 24, 39, 0.8)',
  darkButton: 'rgba(55, 65, 81, 0.6)',
  darkButtonBorder: 'rgba(156, 163, 175, 0.3)',
  blueBorder: 'rgba(96, 165, 250, 0.3)',
  greenBorder: 'rgba(74, 222, 128, 0.3)',
  redBorder: 'rgba(248, 113, 113, 0.3)',
  whiteTranslucent: 'rgba(255, 255, 255, 0.2)',
  whiteMuted: 'rgba(255, 255, 255, 0.8)',
} as const;
