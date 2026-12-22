import { StyleSheet } from 'react-native';
import { colors, radius } from '@/constants/theme';
import { formLabel, input } from './common';

// Sheet overlap over the hero, in px.
const SHEET_OVERLAP = 28;
// Widest the content gets on tablets and the web.
const CONTENT_MAX_WIDTH = 440;

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },

  // Hero
  hero: {
    overflow: 'hidden',
    paddingTop: 72,
    paddingHorizontal: 24,
    paddingBottom: 32 + SHEET_OVERLAP,
    justifyContent: 'flex-end',
  },
  heroContent: {
    width: '100%',
    maxWidth: CONTENT_MAX_WIDTH,
    alignSelf: 'center',
  },
  circle: {
    position: 'absolute',
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  circleLarge: {
    width: 320,
    height: 320,
    top: -120,
    right: -110,
  },
  circleMedium: {
    width: 200,
    height: 200,
    bottom: -40,
    left: -80,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  circleSmall: {
    width: 90,
    height: 90,
    top: 110,
    left: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  brandTile: {
    width: 72,
    height: 72,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.onPrimaryMuted,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    marginBottom: 20,
  },
  appName: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.white,
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: 15,
    lineHeight: 21,
    color: colors.primaryTint,
    marginTop: 6,
    marginBottom: 28,
  },
  faceButton: {
    height: 60,
    borderRadius: 18,
    backgroundColor: colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    elevation: 8,
    shadowColor: colors.gray900,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 20,
  },
  faceButtonPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  faceButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  faceHint: {
    fontSize: 13,
    color: colors.primaryTint,
    textAlign: 'center',
    marginTop: 12,
  },

  // Bottom sheet
  sheet: {
    flexGrow: 1,
    marginTop: -SHEET_OVERLAP,
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 32,
  },
  sheetContent: {
    width: '100%',
    maxWidth: CONTENT_MAX_WIDTH,
    alignSelf: 'center',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    fontSize: 13,
    color: colors.textMuted,
  },

  // Fields
  field: {
    marginBottom: 16,
  },
  fieldLabel: formLabel,
  fieldBox: {
    ...input,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 54,
    paddingHorizontal: 14,
    backgroundColor: colors.gray50,
  },
  fieldBoxFocused: {
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
  fieldInput: {
    flex: 1,
    fontSize: 16,
    color: colors.text,
    paddingVertical: 14,
  },
  eyeButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
  },
  submitButton: {
    marginTop: 8,
  },

  // Footer
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 28,
  },
  footerText: {
    fontSize: 14,
    color: colors.textMuted,
  },
  footerLink: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
});
