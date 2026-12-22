import { StyleSheet } from 'react-native';
import { colors } from '@/constants/theme';
import { formLabel, input, panel, shadows } from './common';

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  scrollContent: {
    width: '100%',
    maxWidth: 400,
    paddingVertical: 32,
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: 32,
  },
  iconContainer: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: colors.onPrimaryMuted,
    borderRadius: 50,
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 30,
    fontWeight: '800',
    color: colors.white,
    marginBottom: 8,
  },
  headerSubtitle: {
    color: colors.primaryTint,
    fontSize: 14,
  },
  loginCard: {
    ...panel,
    marginBottom: 24,
  },
  formContainer: {
    marginBottom: 24,
  },
  inputContainer: {
    marginBottom: 16,
  },
  inputLabel: formLabel,
  input: {
    ...input,
    width: '100%',
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
  },
  loginButton: {
    width: '100%',
    minHeight: 56,
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: 14,
    ...shadows.button,
    marginTop: 16,
  },
  loginButtonText: {
    color: colors.surface,
    textAlign: 'center',
    fontWeight: '600',
    fontSize: 16,
  },
  dividerContainer: {
    marginVertical: 24,
    alignItems: 'center',
  },
  dividerLine: {
    width: '100%',
    borderTopColor: colors.border,
    borderTopWidth: 1,
  },
  dividerText: {
    fontSize: 12,
    color: colors.gray500,
    backgroundColor: colors.surface,
    paddingHorizontal: 16,
    marginTop: -12,
  },
  facialButton: {
    width: '100%',
    minHeight: 56,
    backgroundColor: colors.primarySoft,
    borderColor: colors.primaryTint,
    borderWidth: 1.5,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  facialButtonText: {
    color: colors.primaryDark,
    fontWeight: '600',
    fontSize: 16,
  },
  registrationPrompt: {
    marginTop: 24,
    alignItems: 'center',
  },
  promptText: {
    fontSize: 14,
    color: colors.textMuted,
  },
  promptLink: {
    color: colors.primary,
    fontWeight: '700',
  },
});
