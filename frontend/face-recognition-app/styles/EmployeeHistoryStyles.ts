import { StyleSheet } from 'react-native';
import { colors } from '@/constants/theme';
import { backButton, card, header, input, screen, stat } from './common';

export const styles = StyleSheet.create({
  container: screen,
  header: {
    ...header.bar,
    ...header.border,
  },
  headerContent: header.content,
  backButton: {
    ...backButton.button,
    marginBottom: 12,
  },
  backButtonText: backButton.text,
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.gray900,
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: colors.gray600,
  },
  scrollContent: {
    paddingVertical: 32,
    paddingHorizontal: 16,
  },
  statsContainer: {
    gap: 16,
    marginBottom: 24,
  },
  statCard: stat.card,
  statCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statInfo: {
    flex: 1,
  },
  statLabel: stat.label,
  statValue: stat.value,
  statValueSmall: {
    fontSize: 16,
  },
  statIcon: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterSection: {
    ...card,
    paddingHorizontal: 24,
    paddingVertical: 24,
    marginBottom: 24,
  },
  filterTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.gray900,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  filterTitleText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.gray900,
  },
  filterButtonsContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  filterButton: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: colors.gray100,
    borderRadius: 8,
    alignItems: 'center',
  },
  filterButtonActive: {
    backgroundColor: colors.blue600,
  },
  filterButtonText: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.gray700,
  },
  filterButtonTextActive: {
    color: colors.white,
  },
  dateInputsContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  dateInputGroup: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.gray700,
    marginBottom: 6,
  },
  dateInput: {
    ...input,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  tableContainer: {
    ...card,
    overflow: 'hidden',
  },
  tableRow: {
    borderBottomColor: colors.gray200,
    borderBottomWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  tableRowLast: {
    borderBottomWidth: 0,
  },
  tableCell: {
    marginBottom: 8,
  },
  cellIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  timesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  cellLabel: {
    fontSize: 11,
    color: colors.gray600,
    fontWeight: '500',
    marginBottom: 2,
  },
  cellValue: {
    fontSize: 13,
    color: colors.gray900,
    fontWeight: '500',
  },
  hoursWorkedBadge: {
    backgroundColor: colors.green100,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  hoursWorkedText: {
    color: colors.green800,
    fontSize: 12,
    fontWeight: '600',
  },
  inProgressBadge: {
    backgroundColor: colors.amber100,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  inProgressText: {
    color: colors.amber800,
    fontSize: 12,
    fontWeight: '600',
  },
  emptyState: {
    paddingVertical: 48,
    alignItems: 'center',
  },
  emptyStateText: {
    color: colors.neutral400,
    fontSize: 14,
  },
});
