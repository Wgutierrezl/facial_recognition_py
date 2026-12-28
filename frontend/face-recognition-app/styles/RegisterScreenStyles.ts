import { StyleSheet } from 'react-native';
import { colors } from '@/constants/theme';
import { backButton, formLabel, iconCircle, input, panel, screen, shadows } from './common';

export const styles = StyleSheet.create({
  container: screen,
  scrollContent: {
    paddingVertical: 32,
  },
  card: {
    ...panel,
    maxWidth: 400,
    width: '100%',
    marginHorizontal: 'auto',
    marginTop: 32,
  },
  backButton: {
    ...backButton.button,
    marginBottom: 24,
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: 32,
  },
  headerIcon: iconCircle,
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.text,
  },
  headerSubtitle: {
    color: colors.textMuted,
    marginTop: 8,
    textAlign: 'center',
    fontSize: 13,
  },
  loadingBox: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    color: colors.gray500,
    fontSize: 14,
  },
  formContainer: {
    gap: 16,
    marginBottom: 24,
  },
  formGroup: {
    marginTop: 16,
  },
  label: formLabel,
  input: {
    ...input,
    width: '100%',
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
  },
  facialContainer: {
    marginTop: 16,
    borderColor: colors.border,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: 14,
    paddingHorizontal: 24,
    paddingVertical: 24,
    alignItems: 'center',
  },
  facialIconBox: {
    marginBottom: 12,
  },
  facialTitle: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.text,
    marginBottom: 8,
    textAlign: 'center',
  },
  facialSubtitle: {
    fontSize: 12,
    color: colors.textMuted,
    marginBottom: 16,
    textAlign: 'center',
  },
  captureButton: {
    paddingHorizontal: 24,
    paddingVertical: 8,
    backgroundColor: colors.primary,
    borderRadius: 14,
  },
  captureButtonText: {
    color: colors.surface,
    fontWeight: '500',
    fontSize: 13,
  },
  capturedContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  capturedIconBox: {
    width: 64,
    height: 64,
    backgroundColor: colors.green100,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  capturedText: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.green600,
    marginLeft: 8,
  },
  submitButton: {
    width: '100%',
    paddingVertical: 12,
    backgroundColor: colors.primary,
    borderRadius: 14,
    marginTop: 24,
    ...shadows.button,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: colors.surface,
    textAlign: 'center',
    fontWeight: '500',
    fontSize: 15,
  },
});
