import React, { useState, useMemo, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, TextInput, Alert } from 'react-native';
import { useAdminContext } from './context/AdminContext';
import { useAuthContext } from './context/AuthContext';
import { useAttendanceContext } from './context/AttendanceContext';
import { AreaCreate } from '@/functions/models/area';
import { PlaceCreate } from '@/functions/models/place';
import { UserResponse } from '@/functions/models/user';
import {
  Users,
  Clock,
  Calendar,
  Building2,
  Briefcase,
  Download,
  Filter,
  Plus,
  TrendingUp,
} from 'lucide-react-native';
import { styles } from '@/styles/AdminDashboardStyles';
import { colors } from '@/constants/theme';
import { AttendanceFilter, AttendanceResponse } from '@/functions/models/attendance';
import AppHeader from './ui/AppHeader';
import Dropdown from './ui/Dropdown';
import HoursBadge from './ui/HoursBadge';
import StatCard from './ui/StatCard';
import { formatDate } from '@/utils/date';
import { attendanceStats, filterAttendances } from '@/utils/attendance';

interface AdminDashboardProps {
  user: UserResponse;
  onLogout: () => void;
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({ user, onLogout }) => {
  const { getAllAttendances, addPlace, addArea } = useAdminContext();
  const {downloadReport} = useAttendanceContext();
  const { getUsers } = useAuthContext();
  const [allAttendances, setAllAttendances] = useState<AttendanceResponse[]>([])
  const { users, places, areas, refreshCatalog } = useAuthContext();
  const [filterPlace, setFilterPlace] = useState<number | undefined>();
  const [filterArea, setFilterArea] = useState<number | undefined>();
  const [filterEmployee, setFilterEmployee] = useState<string | undefined>();
  const [filterDateStart, setFilterDateStart] = useState<string>();
  const [filterDateEnd, setFilterDateEnd] = useState<string>();
  const [showAddPlace, setShowAddPlace] = useState(false);
  const [showAddArea, setShowAddArea] = useState(false);
  const [newPlaceName, setNewPlaceName] = useState('');
  const [newAreaName, setNewAreaName] = useState('');

  useEffect(()=> {
    const loadData=async() =>{
      try {
        const response=await getAllAttendances()
        setAllAttendances(response);
        await getUsers();
      } catch {
        Alert.alert('Error', 'No se pudieron cargar las asistencias');
      }
    }
    loadData()
  },[])

  const employees = useMemo(() => {
    const emps = users.filter((u) => u.role.name === 'employee');
    return emps;
  }, [users]);

  const filteredAttendances = useMemo(
    () =>
      filterAttendances(allAttendances, {
        placeId: filterPlace,
        areaId: filterArea,
        userId: filterEmployee,
        startDate: filterDateStart,
        endDate: filterDateEnd,
      }),
    [allAttendances, filterPlace, filterArea, filterEmployee, filterDateStart, filterDateEnd]
  );

  const stats = useMemo(() => attendanceStats(filteredAttendances), [filteredAttendances]);

  // On failure addPlace/addArea already alerted; the form stays open to retry.
  const handleAddPlace = async () => {
    if (!newPlaceName.trim()) return;
    const data: PlaceCreate = { name: newPlaceName, latitude: '', longitude: '', radius_meters: 80 };
    if (await addPlace(data)) {
      setNewPlaceName('');
      setShowAddPlace(false);
      await refreshCatalog();
    }
  };

  const handleAddArea = async () => {
    if (!newAreaName.trim()) return;
    const data: AreaCreate = { name: newAreaName };
    if (await addArea(data)) {
      setNewAreaName('');
      setShowAddArea(false);
      await refreshCatalog();
    }
  };

  const handleExport = async () => {
    const filters:AttendanceFilter={
      user_id: filterEmployee ?? undefined,
      place_id: filterPlace ?? undefined,
      area_id: filterArea ?? undefined,
      start_date: filterDateStart ? new Date(filterDateStart) : undefined,
      end_date: filterDateEnd ? new Date(filterDateEnd) : undefined
    }

    await downloadReport(filters)
    
    Alert.alert('Exportar', 'Exportando registros filtrados a Excel/CSV...');
  };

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

        {/* Stats Cards */}
        <View style={styles.statsContainer}>
          <StatCard
            layout="stacked"
            label="Empleados"
            value={employees.length}
            icon={<Users size={24} color={colors.blue600} />}
            iconBackground={colors.blue100}
            trailing={<TrendingUp size={20} color={colors.emerald500} />}
          />
          <StatCard
            layout="stacked"
            label="Horas Esta Semana"
            value={`${stats.thisWeekHours}h`}
            icon={<Clock size={24} color={colors.green600} />}
            iconBackground={colors.green100}
          />
          <StatCard
            layout="stacked"
            label="Horas Este Mes"
            value={`${stats.thisMonthHours}h`}
            icon={<Calendar size={24} color={colors.purple600} />}
            iconBackground={colors.purple100}
          />
          <StatCard
            layout="stacked"
            label="Total Registros"
            value={stats.totalRecords}
            icon={<Building2 size={24} color={colors.orange600} />}
            iconBackground={colors.orange200}
          />
        </View>

        {/* Gestión de Sedes */}
        <View style={styles.managementCard}>
          <View style={styles.managementCardHeader}>
            <View style={styles.managementCardTitleContainer}>
              <Building2 size={20} color={colors.gray600} />
              <Text style={styles.managementCardTitle}>Sedes</Text>
            </View>
            <TouchableOpacity
              onPress={() => setShowAddPlace(true)}
              accessibilityLabel="Agregar sede"
              style={styles.addIconButton}
            >
              <Plus size={20} color={colors.blue600} />
            </TouchableOpacity>
          </View>
          <View style={styles.itemsContainer}>
            {places.map((place, index) => (
              <View key={place.id || `place-${index}`} style={styles.placeItem}>
                <Text style={styles.placeItemText}>{place.name}</Text>
              </View>
            ))}
          </View>
          {showAddPlace && (
            <View style={styles.addFormContainer}>
              <TextInput
                value={newPlaceName}
                onChangeText={setNewPlaceName}
                placeholder="Nombre de la sede"
                placeholderTextColor={colors.gray400}
                style={styles.formInput}
              />
              <View style={styles.formButtonsRow}>
                <TouchableOpacity
                  onPress={handleAddPlace}
                  style={styles.formSubmitButton}
                >
                  <Text style={styles.formSubmitButtonText}>Agregar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    setShowAddPlace(false);
                    setNewPlaceName('');
                  }}
                  style={styles.formCancelButton}
                >
                  <Text style={styles.formCancelButtonText}>Cancelar</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>

        {/* Gestión de Áreas */}
        <View style={styles.managementCard}>
          <View style={styles.managementCardHeader}>
            <View style={styles.managementCardTitleContainer}>
              <Briefcase size={20} color={colors.gray600} />
              <Text style={styles.managementCardTitle}>Áreas</Text>
            </View>
            <TouchableOpacity
              onPress={() => setShowAddArea(true)}
              accessibilityLabel="Agregar área"
              style={styles.addIconButton}
            >
              <Plus size={20} color={colors.blue600} />
            </TouchableOpacity>
          </View>
          <View style={styles.itemsContainer}>
            {areas.map((area, index) => (
              <View key={area.id || `area-${index}`} style={styles.areaItem}>
                <Text style={styles.areaItemText}>{area.name}</Text>
              </View>
            ))}
          </View>
          {showAddArea && (
            <View style={styles.addFormContainer}>
              <TextInput
                value={newAreaName}
                onChangeText={setNewAreaName}
                placeholder="Nombre del área"
                placeholderTextColor={colors.gray400}
                style={styles.formInput}
              />
              <View style={styles.formButtonsRow}>
                <TouchableOpacity
                  onPress={handleAddArea}
                  style={styles.formSubmitButton}
                >
                  <Text style={styles.formSubmitButtonText}>Agregar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    setShowAddArea(false);
                    setNewAreaName('');
                  }}
                  style={styles.formCancelButton}
                >
                  <Text style={styles.formCancelButtonText}>Cancelar</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>

        {/* Filtros */}
        <View style={styles.filterCard}>
          <View style={styles.filterHeader}>
            <Filter size={20} color={colors.gray600} />
            <Text style={styles.filterTitle}>Filtros Avanzados</Text>
          </View>

          <View style={styles.filterFields}>
            {/* Sede */}
            <View style={styles.filterField}>
              <Text style={styles.filterFieldLabel}>Sede</Text>
              <Dropdown
                size="compact"
                options={places.map((place) => ({ value: place.id, label: place.name }))}
                value={filterPlace}
                placeholder="Todas las sedes"
                allLabel="Todas las sedes"
                onSelect={setFilterPlace}
              />
            </View>

            {/* Área */}
            <View style={styles.filterField}>
              <Text style={styles.filterFieldLabel}>Área</Text>
              <Dropdown
                size="compact"
                options={areas.map((area) => ({ value: area.id, label: area.name }))}
                value={filterArea}
                placeholder="Todas las áreas"
                allLabel="Todas las áreas"
                onSelect={setFilterArea}
              />
            </View>

            {/* Empleado */}
            <View style={styles.filterField}>
              <Text style={styles.filterFieldLabel}>Empleado</Text>
              <Dropdown
                size="compact"
                options={employees.map((emp) => ({ value: emp.user_id, label: emp.name }))}
                value={filterEmployee}
                placeholder="Todos los empleados"
                allLabel="Todos los empleados"
                onSelect={setFilterEmployee}
              />
            </View>

            {/* Fechas */}
            <View style={styles.filterField}>
              <Text style={styles.filterFieldLabel}>Fecha Inicio</Text>
              <TextInput
                value={filterDateStart}
                onChangeText={setFilterDateStart}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.gray400}
                style={styles.filterDateInput}
              />
            </View>

            <View style={styles.filterField}>
              <Text style={styles.filterFieldLabel}>Fecha Fin</Text>
              <TextInput
                value={filterDateEnd}
                onChangeText={setFilterDateEnd}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.gray400}
                style={styles.filterDateInput}
              />
            </View>

            <TouchableOpacity
              onPress={handleExport}
              style={styles.filterExportButton}
            >
              <Download size={20} color={colors.white} />
              <Text style={styles.filterExportButtonText}>Exportar</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Lista de Asistencias */}
        <View style={styles.attendanceList}>
          <View style={styles.attendanceListHeaderSection}>
            <Text style={styles.attendanceListHeaderTitle}>
              Registros de Asistencia ({filteredAttendances.length})
            </Text>
          </View>

          {filteredAttendances.length === 0 ? (
            <View style={styles.attendanceEmptyState}>
              <Text style={styles.attendanceEmptyStateText}>No hay registros para mostrar</Text>
            </View>
          ) : (
            <View style={styles.attendanceItemsContainer}>
              {filteredAttendances.map((attendance, index) => (
                <View
                  key={attendance.id || `attendance-${index}`}
                  style={index !== filteredAttendances.length - 1 ? styles.attendanceItemContainerWithBorder : styles.attendanceItemContainer}
                >
                  <View style={styles.attendanceItemUser}>
                    <Text style={styles.attendanceItemUserName}>{attendance.user.name}</Text>
                    <Text style={styles.attendanceItemUserArea}>{attendance.user.area.name}</Text>
                  </View>
                  
                  <View style={styles.attendanceItemInfo}>
                    <Text style={styles.attendanceItemPlace}>{attendance.place.name}</Text>
                    <Text style={styles.attendanceItemDate}>{formatDate(attendance.work_date)}</Text>
                  </View>

                  <View style={styles.attendanceItemTimes}>
                    <View style={styles.attendanceItemTimeBlock}>
                      <Text style={styles.attendanceItemTimeLabel}>Entrada</Text>
                      <Text style={styles.attendanceItemTimeValue}>{attendance.entry_time}</Text>
                    </View>
                    <View style={styles.attendanceItemTimeBlock}>
                      <Text style={styles.attendanceItemTimeLabel}>Salida</Text>
                      <Text style={styles.attendanceItemTimeValue}>{attendance.exit_time || '-'}</Text>
                    </View>
                  </View>

                  <HoursBadge totalHours={attendance.total_hours} variant="pill" />
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
};

export default AdminDashboard;