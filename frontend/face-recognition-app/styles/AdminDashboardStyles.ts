import { StyleSheet } from 'react-native';
import { colors } from '@/constants/theme';
import { card, formLabel, header, input, stat } from './common';

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.gray50,
  },
  header: {
    ...header.bar,
    ...header.border,
  },
  headerContent: {
    ...header.content,
    ...header.row,
  },
  headerLeft: header.user,
  userAvatar: {
    ...header.avatar,
    backgroundColor: colors.purple600,
  },
  userAvatarText: header.avatarText,
  userInfo: header.userInfo,
  userName: header.userName,
  userRole: header.userSubtitle,
  logoutButton: header.logoutButton,
  scrollContent: {
    paddingVertical: 32,
    paddingHorizontal: 16,
    maxWidth: 1280,
    marginHorizontal: 'auto',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.gray900,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: colors.gray600,
    marginBottom: 32,
  },
  statsContainer: {
    gap: 16,
    marginBottom: 32,
  },
  statCard: stat.card,
  statCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  statIconBox: {
    width: 40,
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statLabel: stat.label,
  statValue: stat.value,

  // ============================================
  // GESTIÓN DE SEDES Y ÁREAS
  // ============================================
  managementCard: {
    ...card,
    padding: 24,
    marginBottom: 24,
  },
  managementCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  managementCardTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  managementCardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.gray900,
  },
  addIconButton: {
    padding: 8,
    backgroundColor: colors.blue100,
    borderRadius: 8,
  },
  itemsContainer: {
    gap: 8,
  },
  placeItem: {
    padding: 12,
    backgroundColor: colors.gray50,
    borderRadius: 8,
    marginBottom: 8,
  },
  placeItemText: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.gray900,
  },
  areaItem: {
    padding: 12,
    backgroundColor: colors.gray50,
    borderRadius: 8,
    marginBottom: 8,
  },
  areaItemText: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.gray900,
  },
  addFormContainer: {
    marginTop: 16,
    gap: 8,
  },
  formInput: {
    ...input,
    paddingHorizontal: 12,
    paddingVertical: 8,
    color: colors.gray900,
  },
  formButtonsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  formSubmitButton: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: colors.blue600,
    borderRadius: 8,
  },
  formSubmitButtonText: {
    color: colors.white,
    textAlign: 'center',
    fontWeight: '500',
  },
  formCancelButton: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: colors.gray200,
    borderRadius: 8,
  },
  formCancelButtonText: {
    color: colors.gray700,
    textAlign: 'center',
    fontWeight: '500',
  },

  // ============================================
  // FILTROS AVANZADOS
  // ============================================
  filterCard: {
    ...card,
    padding: 24,
    marginBottom: 32,
  },
  filterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 24,
  },
  filterTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.gray900,
  },
  filterFields: {
    gap: 16,
    marginBottom: 16,
  },
  filterField: {
    marginBottom: 16,
  },
  filterFieldLabel: formLabel,
  filterPickerButton: {
    ...input,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  filterPickerButtonTextActive: {
    color: colors.gray900,
  },
  filterPickerButtonTextPlaceholder: {
    color: colors.gray400,
  },
  filterDropdown: {
    borderColor: colors.gray300,
    borderWidth: 1,
    borderRadius: 8,
    marginTop: 8,
    backgroundColor: colors.white,
  },
  filterDropdownItem: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomColor: colors.gray200,
    borderBottomWidth: 1,
  },
  filterDropdownItemText: {
    color: colors.gray900,
  },
  filterDateInput: {
    ...input,
    paddingHorizontal: 12,
    paddingVertical: 8,
    color: colors.gray900,
  },
  filterExportButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: colors.green600,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  filterExportButtonText: {
    color: colors.white,
    fontWeight: '500',
  },

  // ============================================
  // LISTA DE ASISTENCIAS
  // ============================================
  attendanceList: {
    ...card,
    overflow: 'hidden',
  },
  attendanceListHeaderSection: {
    padding: 24,
    borderBottomColor: colors.gray200,
    borderBottomWidth: 1,
  },
  attendanceListHeaderTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.gray900,
  },
  attendanceEmptyState: {
    paddingHorizontal: 24,
    paddingVertical: 48,
    alignItems: 'center',
  },
  attendanceEmptyStateText: {
    color: colors.gray500,
  },
  attendanceItemsContainer: {
    // contenedor para los items
  },
  attendanceItemContainer: {
    padding: 24,
  },
  attendanceItemContainerWithBorder: {
    padding: 24,
    borderBottomColor: colors.gray200,
    borderBottomWidth: 1,
  },
  attendanceItemUser: {
    marginBottom: 12,
  },
  attendanceItemUserName: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.gray900,
  },
  attendanceItemUserArea: {
    fontSize: 11,
    color: colors.gray600,
  },
  attendanceItemInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  attendanceItemPlace: {
    fontSize: 13,
    color: colors.gray600,
  },
  attendanceItemDate: {
    fontSize: 13,
    color: colors.gray600,
  },
  attendanceItemTimes: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  attendanceItemTimeBlock: {
    gap: 4,
  },
  attendanceItemTimeLabel: {
    fontSize: 11,
    color: colors.gray600,
  },
  attendanceItemTimeValue: {
    fontSize: 13,
    color: colors.gray900,
  },
  attendanceItemBadgeCompleted: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 9999,
    backgroundColor: colors.green100,
    alignSelf: 'flex-start',
  },
  attendanceItemBadgeCompletedText: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.green800,
  },
  attendanceItemBadgeInProgress: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 9999,
    backgroundColor: colors.amber100,
    alignSelf: 'flex-start',
  },
  attendanceItemBadgeInProgressText: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.amber800,
  },
});
