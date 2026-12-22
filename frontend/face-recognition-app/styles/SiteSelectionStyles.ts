import { StyleSheet } from 'react-native';
import { colors } from '@/constants/theme';
import { iconCircle, panel } from './common';

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.sky50,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  card: {
    ...panel,
    maxWidth: 400,
    width: '100%',
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: 32,
  },
  headerIcon: iconCircle,
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.gray900,
    marginBottom: 8,
  },
  headerSubtitle: {
    fontSize: 13,
    color: colors.gray600,
    textAlign: 'center',
  },
  scrollView: {
    marginBottom: 24,
  },
  placesContainer: {
    gap: 12,
  },
  placeButton: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 2,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  placeButtonSelected: {
    borderColor: colors.blue600,
    backgroundColor: colors.blue50,
  },
  placeButtonUnselected: {
    borderColor: colors.gray200,
    backgroundColor: colors.white,
  },
  placeContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  radioButton: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioButtonSelected: {
    borderColor: colors.blue600,
    backgroundColor: colors.blue600,
  },
  radioButtonUnselected: {
    borderColor: colors.gray300,
  },
  placeName: {
    fontWeight: '500',
    color: colors.gray900,
    fontSize: 14,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderColor: colors.gray300,
    borderWidth: 2,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: colors.gray700,
    fontWeight: '500',
    fontSize: 13,
  },
  continueButton: {
    flex: 1,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  continueButtonEnabled: {
    backgroundColor: colors.blue600,
  },
  continueButtonDisabled: {
    backgroundColor: colors.gray300,
  },
  continueButtonText: {
    fontWeight: '500',
    fontSize: 13,
  },
  continueButtonTextEnabled: {
    color: colors.white,
  },
  continueButtonTextDisabled: {
    color: colors.gray500,
  },
});
