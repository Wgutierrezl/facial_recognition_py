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

interface AdminDashboardProps {
  user: UserResponse;
  onLogout: () => void;
  // Opens the list of registered employees.
  onOpenEmployees: () => void;
}

// Admin panel (style A): greeting header, today KPIs, filter chips, attendance list
// with the Excel export, and the places and areas catalog.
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
            <TouchableOpacity
              onPress={onLogout}
              accessibilityRole="button"
              accessibilityLabel="Cerrar sesión"
              style={headerButton}
            >
              <LogOut size={20} color={colors.white} />
            </TouchableOpacity>
          }
        />

        <View style={styles.content}>
          <KpiGrid employeeCount={employees.length} today={todayStats} onOpenEmployees={onOpenEmployees} />

          <FilterBar
            places={places}
            areas={areas}
            employees={employees}
            filters={filters}
            period={period}
            onPeriod={setPeriod}
            onChange={setFilter}
          />

          <AttendanceList attendances={attendances} onExport={exportReport} />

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
  content: {
    paddingHorizontal: 20,
    width: '100%',
    maxWidth: 1280,
    marginHorizontal: 'auto',
  },
});

export default AdminDashboard;
