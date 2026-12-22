import React from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { useAttendanceContext } from './context/AttendanceContext';
import { UserResponse } from '@/functions/models/user';
import {
  LogOut,
  Clock,
  History,
  MapPin,
  CheckCircle,
  XCircle,
  Briefcase,
  LogIn as LogInIcon,
  AlertTriangle
} from 'lucide-react-native';
import { styles } from '@/styles/EmployeeDashboardStyles';
import { colors } from '@/constants/theme';

interface EmployeeDashboardProps {
  user: UserResponse;
  onLogout: () => void;
  onNavigateToHistory: () => void;
  onSelectSiteForEntry: () => void;
  onMarkExit: () => void;
}

const EmployeeDashboard: React.FC<EmployeeDashboardProps> = ({
  user,
  onLogout,
  onNavigateToHistory,
  onSelectSiteForEntry,
  onMarkExit,
}) => {
  const [currentTime, setCurrentTime] = React.useState(new Date());

  const {
    canMarkEntry,
    canMarkExit,
    finishedToday,
    refreshMyAttendances
  } = useAttendanceContext();

  React.useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  React.useEffect(() => {
    refreshMyAttendances();
  }, [refreshMyAttendances]);

  const formattedTime = currentTime.toLocaleTimeString('es-ES', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const formattedDate = currentTime.toLocaleDateString('es-ES', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View style={styles.headerLeft}>
            <View style={styles.userAvatar}>
              <Text style={styles.userAvatarText}>
                {user.name.charAt(0)}
              </Text>
            </View>
            <View style={styles.userInfo}>
              <Text style={styles.userName}>{user.name}</Text>
              <Text style={styles.userArea}>{user.area.name}</Text>
            </View>
          </View>
          <TouchableOpacity onPress={onLogout} style={styles.logoutButton}>
            <LogOut size={20} color={colors.gray700} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Reloj y Estado */}
        <View style={styles.clockCard}>
          <View style={styles.clockSection}>
            <View style={styles.clockIcon}>
              <Clock size={32} color={colors.blue600} />
            </View>
            <Text style={styles.clockTime}>{formattedTime}</Text>
            <Text style={styles.clockDate}>{formattedDate}</Text>
          </View>

          {/* Estado */}
          <View style={styles.statusSection}>
            <View
              style={[
                styles.statusBadge,
                canMarkExit ? styles.statusBadgeInside : styles.statusBadgeOutside,
              ]}
            >
              {canMarkExit ? (
                <>
                  <CheckCircle size={20} color={colors.green700} />
                  <Text style={styles.statusTextInside}>
                    Dentro - Trabajando
                  </Text>
                </>
              ) : (
                <>
                  <XCircle size={20} color={colors.red800} />
                  <Text style={styles.statusTextOutside}>
                    Fuera - Sin Registro
                  </Text>
                </>
              )}
            </View>
          </View>

          {/* Info */}
          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <MapPin size={20} color={colors.gray600} />
              <View>
                <Text style={styles.infoLabel}>Sede Actual</Text>
                <Text style={styles.infoValue}>{user.place.name}</Text>
              </View>
            </View>
            <View style={styles.infoRow}>
              <Briefcase size={20} color={colors.gray600} />
              <View>
                <Text style={styles.infoLabel}>Área</Text>
                <Text style={styles.infoValue}>{user.area.name}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Botones */}
        <View style={styles.actionButtons}>
          {canMarkEntry && (
            <TouchableOpacity
              onPress={onSelectSiteForEntry}
              style={styles.actionButtonEntry}
            >
              <View style={styles.actionButtonContent}>
                <View style={styles.actionButtonIcon}>
                  <LogInIcon size={32} color={colors.white} />
                </View>
                <Text style={[styles.actionButtonText, styles.actionButtonTextWhite]}>
                  Marcar Entrada
                </Text>
                <Text style={[styles.actionButtonSubtext, styles.actionButtonSubtextLight]}>
                  Presiona para registrar tu llegada
                </Text>
              </View>
            </TouchableOpacity>
          )}

          {canMarkExit && (
            <TouchableOpacity
              onPress={onMarkExit}
              style={styles.actionButtonExit}
            >
              <View style={styles.actionButtonContent}>
                <View style={styles.actionButtonIcon}>
                  <LogOut size={32} color={colors.white} />
                </View>
                <Text style={[styles.actionButtonText, styles.actionButtonTextWhite]}>
                  Marcar Salida
                </Text>
                <Text style={[styles.actionButtonSubtext, styles.actionButtonSubtextLight]}>
                  Presiona para registrar tu salida
                </Text>
              </View>
            </TouchableOpacity>
          )}

          {finishedToday && (
            <View style={styles.actionButtonExit}>
              <View style={styles.actionButtonContent}>
                <Text style={[styles.actionButtonText, styles.actionButtonTextWhite]}>
                  Jornada finalizada
                </Text>
                <Text style={[styles.actionButtonSubtext, styles.actionButtonSubtextLight]}>
                  Vuelve mañana para registrar tu entrada
                </Text>
              </View>
            </View>
          )}

          <TouchableOpacity
            onPress={onNavigateToHistory}
            style={styles.actionButtonHistory}
          >
            <View style={styles.actionButtonContent}>
              <View style={[styles.actionButtonIcon, styles.actionButtonIconLight]}>
                <History size={32} color={colors.blue600} />
              </View>
              <Text style={[styles.actionButtonText, styles.actionButtonTextGray]}>
                Mi Historial
              </Text>
              <Text style={[styles.actionButtonSubtext, styles.actionButtonTextGray]}>
                Ver registro de asistencias
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Advertencia */}
        <View style={styles.warningCard}>
          <View style={styles.warningContent}>
            <AlertTriangle size={24} color={colors.yellow600} />
            <View style={styles.warningBody}>
              <Text style={styles.warningTitle}>
                ⚠️ Verificación Facial Obligatoria
              </Text>
              <Text style={styles.warningText}>
                Todas las acciones de entrada y salida requieren verificación facial.
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

export default EmployeeDashboard;
