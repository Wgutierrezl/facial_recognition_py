import { StyleSheet } from 'react-native';
import { colors } from '@/constants/theme';
import { header, iconCircle, panel, screen, shadows } from './common';

const actionButton = {
  borderRadius: 16,
  ...shadows.lg,
  paddingHorizontal: 32,
  paddingVertical: 32,
};

export const styles = StyleSheet.create({
  container: screen,
  header: header.bar,
  headerContent: {
    ...header.content,
    ...header.row,
  },
  headerLeft: header.user,
  userAvatar: {
    ...header.avatar,
    backgroundColor: colors.blue600,
  },
  userAvatarText: header.avatarText,
  userInfo: header.userInfo,
  userName: header.userName,
  userArea: header.userSubtitle,
  logoutButton: header.logoutButton,
  scrollContent: {
    paddingVertical: 32,
    paddingHorizontal: 16,
  },
  clockCard: {
    ...panel,
    marginBottom: 24,
  },
  clockSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  clockIcon: iconCircle,
  clockTime: {
    fontSize: 56,
    fontWeight: '700',
    color: colors.gray900,
    marginBottom: 8,
  },
  clockDate: {
    color: colors.gray600,
    fontSize: 14,
    textTransform: 'capitalize',
  },
  statusSection: {
    alignItems: 'center',
    marginBottom: 32,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 50,
  },
  statusBadgeInside: {
    backgroundColor: colors.green100,
  },
  statusBadgeOutside: {
    backgroundColor: colors.red100,
  },
  statusTextInside: {
    fontWeight: '500',
    color: colors.green700,
    fontSize: 13,
  },
  statusTextOutside: {
    fontWeight: '500',
    color: colors.red800,
    fontSize: 13,
  },
  infoCard: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: colors.gray50,
    borderRadius: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  infoLabel: {
    fontSize: 12,
    color: colors.gray600,
    marginBottom: 4,
  },
  infoValue: {
    fontWeight: '500',
    color: colors.gray900,
    fontSize: 13,
  },
  actionButtons: {
    gap: 16,
    marginBottom: 24,
  },
  actionButtonEntry: {
    ...actionButton,
    backgroundColor: colors.green600,
  },
  actionButtonExit: {
    ...actionButton,
    backgroundColor: colors.red600,
  },
  actionButtonHistory: {
    ...actionButton,
    backgroundColor: colors.white,
    borderColor: colors.gray200,
    borderWidth: 2,
  },
  actionButtonContent: {
    alignItems: 'center',
  },
  actionButtonIcon: {
    width: 64,
    height: 64,
    backgroundColor: colors.whiteTranslucent,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  actionButtonIconLight: {
    backgroundColor: colors.blue100,
  },
  actionButtonText: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
  },
  actionButtonSubtext: {
    fontSize: 13,
  },
  actionButtonTextWhite: {
    color: colors.white,
  },
  actionButtonTextGray: {
    color: colors.gray600,
  },
  actionButtonSubtextLight: {
    color: colors.whiteMuted,
  },
  warningCard: {
    backgroundColor: colors.amber100,
    borderColor: colors.amber300,
    borderWidth: 2,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  warningContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  warningBody: {
    flex: 1,
  },
  warningTitle: {
    fontWeight: '600',
    color: colors.amber700,
    marginBottom: 4,
    fontSize: 13,
  },
  warningText: {
    fontSize: 12,
    color: colors.amber800,
    flex: 1,
  },
});
