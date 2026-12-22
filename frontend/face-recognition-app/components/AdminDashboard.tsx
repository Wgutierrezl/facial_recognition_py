import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { Briefcase, Building2 } from 'lucide-react-native';
import { useAdminContext } from './context/AdminContext';
import { useAuthContext } from './context/AuthContext';
import { UserResponse } from '@/functions/models/user';
import { colors, spacing } from '@/constants/theme';
import { useAdminAttendance } from '@/hooks/useAdminAttendance';
import AppHeader from './ui/AppHeader';
import AttendanceList from './admin/AttendanceList';
import CatalogCard from './admin/CatalogCard';
import FiltersCard from './admin/FiltersCard';
import StatsGrid from './admin/StatsGrid';

interface AdminDashboardProps {
  user: UserResponse;
  onLogout: () => void;
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({ user, onLogout }) => {
  const { addPlace, addArea } = useAdminContext();
  const { places, areas, refreshCatalog } = useAuthContext();
  const { employees, filters, setFilter, attendances, stats, exportReport } = useAdminAttendance();

  return (
    <View style={styles.container}>
      <AppHeader
        name={user.name}
        subtitle="Administrador"
        avatarColor={colors.purple600}
        onLogout={onLogout}
        bordered
      />

      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Title */}
        <Text style={styles.title}>Panel de Administración</Text>
        <Text style={styles.subtitle}>
          Gestiona asistencias, sedes y áreas de la organización
        </Text>

        <StatsGrid employeeCount={employees.length} stats={stats} />

        {/* Gestión de Sedes */}
        <CatalogCard
          title="Sedes"
          icon={<Building2 size={18} color={colors.primaryDark} />}
          items={places}
          addLabel="Agregar sede"
          placeholder="Nombre de la sede"
          onAdd={(name) => addPlace({ name, latitude: '', longitude: '', radius_meters: 80 })}
          onAdded={refreshCatalog}
        />

        {/* Gestión de Áreas */}
        <CatalogCard
          title="Áreas"
          icon={<Briefcase size={18} color={colors.primaryDark} />}
          items={areas}
          addLabel="Agregar área"
          placeholder="Nombre del área"
          onAdd={(name) => addArea({ name })}
          onAdded={refreshCatalog}
        />

        <FiltersCard
          places={places}
          areas={areas}
          employees={employees}
          filters={filters}
          onChange={setFilter}
          onExport={exportReport}
        />

        <AttendanceList attendances={attendances} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingTop: spacing.xl,
    paddingBottom: spacing.xxl,
    paddingHorizontal: spacing.lg,
    width: '100%',
    maxWidth: 1280,
    marginHorizontal: 'auto',
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textMuted,
    marginBottom: spacing.xl,
  },
});

export default AdminDashboard;
