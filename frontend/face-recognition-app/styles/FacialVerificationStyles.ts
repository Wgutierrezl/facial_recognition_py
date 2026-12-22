import { StyleSheet } from 'react-native';
import { colors } from '@/constants/theme';

// Large round icon shown above each result card.
const resultIconBox = {
  paddingHorizontal: 40,
  paddingVertical: 40,
  borderRadius: 64,
  marginBottom: 24,
};

// Dark card that holds the message of each result.
const resultCard = {
  backgroundColor: colors.darkCard,
  borderRadius: 16,
  paddingHorizontal: 32,
  paddingVertical: 24,
  width: '100%',
  borderWidth: 1,
} as const;

export const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  container: {
    maxWidth: 450,
    width: '100%',
    alignItems: 'center',
  },
  statusText: {
    color: colors.white,
    marginTop: 10,
  },
  permissionText: {
    color: colors.white,
    marginBottom: 20,
    textAlign: 'center',
    fontSize: 16,
  },
  scanningContainer: {
    alignItems: 'center',
    width: '100%',
    position: 'relative',
  },
  scanningTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.white,
    marginBottom: 8,
    textAlign: 'center',
  },
  scanningSubtitle: {
    fontSize: 15,
    color: colors.blue300,
    marginBottom: 32,
    textAlign: 'center',
  },

  // 🎯 NUEVO: Contenedor para centrar la cámara
  cameraWrapper: {
    position: 'absolute',
    top: 100,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    zIndex: 1,
  },

  // Keeps the camera mounted but out of sight while a result is shown.
  cameraHidden: {
    position: 'absolute',
    opacity: 0,
    pointerEvents: 'none',
  },

  // 🎯 NUEVO: Marco ovalado mejorado y más grande
  scanFrame: {
    width: 280,
    height: 340,
    borderColor: colors.blue400,
    borderWidth: 4,
    borderRadius: 170, // Hace el óvalo más pronunciado
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: colors.black,
    // Sombra para dar profundidad
    shadowColor: colors.blue400,
    shadowOffset: {
      width: 0,
      height: 0,
    },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
  },

  // 🎯 NUEVO: Cámara que llena todo el espacio
  camera: {
    width: '100%',
    height: '100%',
  },

  // 🎯 NUEVO: Overlay de carga sobre la cámara
  loadingOverlay: {
    position: 'absolute',
    width: 280,
    height: 340,
    backgroundColor: colors.overlayLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 170,
  },

  // Empty space the absolutely positioned camera is drawn over.
  cameraSpacer: {
    height: 340,
    marginBottom: 32,
  },

  // 🎯 NUEVO: Botón de captura mejorado
  captureButton: {
    paddingVertical: 16,
    paddingHorizontal: 48,
    backgroundColor: colors.blue600,
    borderRadius: 30,
    marginBottom: 16,
    // Sombra
    shadowColor: colors.blue600,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
  captureButtonText: {
    color: colors.white,
    fontWeight: '700',
    fontSize: 16,
    textAlign: 'center',
  },

  // 🎯 NUEVO: Contenedor de preparación
  preparingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 16,
    paddingVertical: 12,
  },
  preparingText: {
    color: colors.amber300,
    fontSize: 14,
    fontWeight: '500',
  },

  // Botón cancelar inferior
  bottomCancelButton: {
    marginTop: 8,
    width: '100%',
    paddingVertical: 14,
    paddingHorizontal: 24,
    backgroundColor: colors.darkButton,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.darkButtonBorder,
  },
  bottomCancelButtonText: {
    color: colors.gray300,
    textAlign: 'center',
    fontWeight: '600',
    fontSize: 14,
  },

  // 🎯 NUEVO: Estado de carga
  loadingContainer: {
    alignItems: 'center',
  },
  loadingIconBox: {
    ...resultIconBox,
    backgroundColor: colors.blue600,
  },
  loadingCard: {
    ...resultCard,
    borderColor: colors.blueBorder,
  },
  loadingTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.blue300,
    marginBottom: 8,
    textAlign: 'center',
  },
  loadingSubtitle: {
    fontSize: 15,
    color: colors.gray400,
    textAlign: 'center',
  },

  // Estados de éxito
  successContainer: {
    alignItems: 'center',
  },
  successIconBox: {
    ...resultIconBox,
    backgroundColor: colors.emerald500,
  },
  successCard: {
    ...resultCard,
    borderColor: colors.greenBorder,
  },
  successTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.green400,
    marginBottom: 8,
    textAlign: 'center',
  },
  successDescription: {
    fontSize: 14,
    color: colors.gray400,
    textAlign: 'center',
  },

  // Estados de error
  errorContainer: {
    alignItems: 'center',
  },
  errorIconBox: {
    ...resultIconBox,
    backgroundColor: colors.red500,
  },
  errorCard: {
    ...resultCard,
    marginBottom: 16,
    borderColor: colors.redBorder,
  },
  errorTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.red400,
    marginBottom: 8,
    textAlign: 'center',
  },
  errorSubtitle: {
    fontSize: 16,
    color: colors.white,
    marginBottom: 24,
    textAlign: 'center',
  },

  // Botones
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 20,
    backgroundColor: colors.gray700,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.gray600,
  },
  permissionCancelButton: {
    marginTop: 12,
  },
  cancelButtonText: {
    color: colors.gray200,
    textAlign: 'center',
    fontWeight: '600',
    fontSize: 14,
  },
  retryButton: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 20,
    backgroundColor: colors.blue600,
    borderRadius: 10,
  },
  retryButtonText: {
    color: colors.white,
    textAlign: 'center',
    fontWeight: '600',
    fontSize: 14,
  },
});
