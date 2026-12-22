import { StyleSheet } from 'react-native';
import { colors } from '@/constants/theme';
import { backButton, errorBox, formLabel, iconCircle, input, panel, screen, shadows } from './common';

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
  errorBox: errorBox.box,
  errorText: errorBox.text,
  backButton: {
    ...backButton.button,
    marginBottom: 24,
  },
  backButtonText: backButton.text,
  headerSection: {
    alignItems: 'center',
    marginBottom: 32,
  },
  headerIcon: iconCircle,
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.gray900,
  },
  headerSubtitle: {
    color: colors.gray600,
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
  pickerButton: {
    ...input,
    width: '100%',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  pickerButtonText: {
    fontSize: 14,
    color: colors.gray900,
  },
  pickerButtonPlaceholder: {
    color: colors.gray400,
  },
  dropdownContainer: {
    borderColor: colors.gray300,
    borderWidth: 1,
    borderRadius: 8,
    marginTop: 8,
    backgroundColor: colors.white,
  },
  dropdownItem: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomColor: colors.gray200,
    borderBottomWidth: 1,
  },
  dropdownItemText: {
    fontSize: 14,
    color: colors.gray900,
  },
  dropdownItemTextMuted: {
    color: colors.gray400,
  },
  facialContainer: {
    marginTop: 16,
    borderColor: colors.gray300,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: 8,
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
    color: colors.gray900,
    marginBottom: 8,
    textAlign: 'center',
  },
  facialSubtitle: {
    fontSize: 12,
    color: colors.gray600,
    marginBottom: 16,
    textAlign: 'center',
  },
  captureButton: {
    paddingHorizontal: 24,
    paddingVertical: 8,
    backgroundColor: colors.blue600,
    borderRadius: 8,
  },
  captureButtonText: {
    color: colors.white,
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
    backgroundColor: colors.blue600,
    borderRadius: 8,
    marginTop: 24,
    ...shadows.button,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: colors.white,
    textAlign: 'center',
    fontWeight: '500',
    fontSize: 15,
  },
});
