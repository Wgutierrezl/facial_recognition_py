import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { Briefcase, Building2 } from 'lucide-react-native';
import { useAdminContext } from './context/AdminContext';
import { useAuthContext } from './context/AuthContext';
import { UserResponse } from '@/functions/models/user';
import { styles } from '@/styles/AdminDashboardStyles';
import { colors } from '@/constants/theme';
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
          icon={<Building2 size={20} color={colors.gray600} />}
          items={places}
          addLabel="Agregar sede"
          placeholder="Nombre de la sede"
          onAdd={(name) => addPlace({ name, latitude: '', longitude: '', radius_meters: 80 })}
          onAdded={refreshCatalog}
        />

        {/* Gestión de Áreas */}
        <CatalogCard
          title="Áreas"
          icon={<Briefcase size={20} color={colors.gray600} />}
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

export default AdminDashboard;
