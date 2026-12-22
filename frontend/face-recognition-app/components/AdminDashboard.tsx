import React from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { LogOut } from 'lucide-react-native';
import { useAdminContext } from './context/AdminContext';
import { useAuthContext } from './context/AuthContext';
import { UserResponse } from '@/functions/models/user';
import { colors, spacing } from '@/constants/theme';
import { useAdminAttendance } from '@/hooks/useAdminAttendance';
import AdminHeader, { headerButton } from './admin/AdminHeader';
import AttendanceList from './admin/AttendanceList';
import CatalogRow from './admin/CatalogRow';
import FilterBar from './admin/FilterBar';
import KpiGrid from './admin/KpiGrid';
import SettingsButton from './admin/SettingsButton';

interface AdminDashboardProps {
  user: UserResponse;
  onLogout: () => void;
  // Opens the list of registered employees.
  onOpenEmployees: () => void;
}

// Admin panel (style A): greeting header, today KPIs, the places and areas card
// (right below the KPIs, so adding one needs no scrolling), filter chips, and the
// paginated attendance list (today by default) with the Excel export.
const AdminDashboard: React.FC<AdminDashboardProps> = ({ user, onLogout, onOpenEmployees }) => {
  const { addPlace, addArea } = useAdminContext();
  const { places, areas, refreshCatalog } = useAuthContext();
  const { employees, filters, setFilter, period, setPeriod, attendances, todayStats, exportReport } =
    useAdminAttendance();

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <AdminHeader
          eyebrow="Panel de administración"
          title={`Hola, ${user.name}`}
          overlap
          trailing={
            <View style={styles.headerActions}>
              <SettingsButton />
              <TouchableOpacity
                onPress={onLogout}
                accessibilityRole="button"
                accessibilityLabel="Cerrar sesión"
                style={headerButton}
              >
                <LogOut size={20} color={colors.white} />
              </TouchableOpacity>
            </View>
          }
        />

        <View style={styles.content}>
          {/* Not wrapped: the grid overlaps the header with a negative margin, and on
              Android a wrapper would clip the touches of that overlapping part. */}
          <KpiGrid employeeCount={employees.length} today={todayStats} onOpenEmployees={onOpenEmployees} />

          <View testID="dashboard-catalog" style={styles.section}>
            <CatalogRow
              places={{
                items: places,
                noun: ['sede', 'sedes'],
                buttonLabel: '+ Sede',
                addLabel: 'Agregar sede',
                placeholder: 'Nombre de la sede',
                onAdd: (name) => addPlace({ name, latitude: '', longitude: '', radius_meters: 80 }),
              }}
              areas={{
                items: areas,
                noun: ['área', 'áreas'],
                buttonLabel: '+ Área',
                addLabel: 'Agregar área',
                placeholder: 'Nombre del área',
                onAdd: (name) => addArea({ name }),
              }}
              onAdded={refreshCatalog}
            />
          </View>

          <View testID="dashboard-filters">
            <FilterBar
              places={places}
              areas={areas}
              employees={employees}
              filters={filters}
              period={period}
              onPeriod={setPeriod}
              onChange={setFilter}
            />
          </View>

          <View testID="dashboard-attendances">
            <AttendanceList attendances={attendances} period={period} onExport={exportReport} />
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    paddingBottom: spacing.xxl,
  },
  headerActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  section: {
    marginBottom: spacing.lg,
  },
  content: {
    paddingHorizontal: 20,
    width: '100%',
    maxWidth: 1280,
    marginHorizontal: 'auto',
  },
});

export default AdminDashboard;
