import { StyleSheet } from 'react-native';
import { colors } from '@/constants/theme';
import { errorBox, formLabel, input, panel, shadows } from './common';

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.sky50,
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
    backgroundColor: colors.white,
    borderRadius: 50,
    marginBottom: 16,
    ...shadows.md,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '700',
    color: colors.gray900,
    marginBottom: 8,
  },
  headerSubtitle: {
    color: colors.gray600,
    fontSize: 14,
  },
  loginCard: {
    ...panel,
    marginBottom: 24,
  },
  errorBox: errorBox.box,
  errorText: errorBox.text,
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
    paddingVertical: 12,
    fontSize: 14,
  },
  loginButton: {
    width: '100%',
    paddingVertical: 12,
    backgroundColor: colors.blue600,
    borderRadius: 8,
    ...shadows.button,
    marginTop: 16,
  },
  loginButtonText: {
    color: colors.white,
    textAlign: 'center',
    fontWeight: '500',
    fontSize: 14,
  },
  dividerContainer: {
    marginVertical: 24,
    alignItems: 'center',
  },
  dividerLine: {
    width: '100%',
    borderTopColor: colors.gray300,
    borderTopWidth: 1,
  },
  dividerText: {
    fontSize: 12,
    color: colors.gray500,
    backgroundColor: colors.white,
    paddingHorizontal: 16,
    marginTop: -12,
  },
  facialButton: {
    width: '100%',
    paddingVertical: 12,
    borderColor: colors.blue600,
    borderWidth: 2,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  facialButtonText: {
    color: colors.blue600,
    fontWeight: '500',
    fontSize: 14,
  },
  registrationPrompt: {
    marginTop: 24,
    alignItems: 'center',
  },
  promptText: {
    fontSize: 12,
    color: colors.gray600,
  },
  promptLink: {
    color: colors.blue600,
    fontWeight: '500',
  },
});
