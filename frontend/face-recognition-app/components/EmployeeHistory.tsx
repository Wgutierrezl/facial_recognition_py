import React, { useState, useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, FlatList, TextInput } from 'react-native';
import { useAttendanceContext } from './context/AttendanceContext';
import { Calendar, Clock, MapPin, Filter } from 'lucide-react-native';
import { styles } from '@/styles/EmployeeHistoryStyles';
import { colors } from '@/constants/theme';
import BackButton from './ui/BackButton';
import HoursBadge from './ui/HoursBadge';
import StatCard from './ui/StatCard';
import { formatDate } from '@/utils/date';
import { filterHistory, HistoryRange, sumHours } from '@/utils/attendance';
import { UserResponse } from '@/functions/models/user';

interface EmployeeHistoryProps {
  user: UserResponse;
  onBack: () => void;
}

const EmployeeHistory: React.FC<EmployeeHistoryProps> = ({ user, onBack }) => {
  const {attendances} = useAttendanceContext()
  const [filterType, setFilterType] = useState<HistoryRange>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  

  const filteredAttendances = useMemo(
    () => filterHistory(attendances, filterType, startDate, endDate),
    [attendances, filterType, startDate, endDate]
  );

  const totalHours = useMemo(() => sumHours(filteredAttendances), [filteredAttendances]);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <BackButton label="Volver al Dashboard" onPress={onBack} style={styles.backButton} />
          <Text style={styles.headerTitle}>Mi Historial de Asistencia</Text>
          <Text style={styles.headerSubtitle}>Consulta tus registros de entrada y salida</Text>
        </View>
      </View>

      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Estadísticas */}
        <View style={styles.statsContainer}>
          <StatCard
            layout="inline"
            label="Total Registros"
            value={filteredAttendances.length}
            icon={<Calendar size={24} color={colors.blue600} />}
            iconBackground={colors.blue100}
          />
          <StatCard
            layout="inline"
            label="Horas Trabajadas"
            value={`${totalHours.toFixed(1)}h`}
            icon={<Clock size={24} color={colors.green600} />}
            iconBackground={colors.green100}
          />
          <StatCard
            layout="inline"
            label="Sede Principal"
            value={user.place.name}
            valueStyle={styles.statValueSmall}
            icon={<MapPin size={24} color={colors.purple600} />}
            iconBackground={colors.purple100}
          />
        </View>

        {/* Filtros */}
        <View style={styles.filterSection}>
          <View style={styles.filterTitle}>
            <Filter size={20} color={colors.gray600} />
            <Text style={styles.filterTitleText}>Filtros</Text>
          </View>

          <View style={styles.filterButtonsContainer}>
            <TouchableOpacity
              onPress={() => setFilterType('all')}
              style={[
                styles.filterButton,
                filterType === 'all' && styles.filterButtonActive,
              ]}
            >
              <Text
                style={[
                  styles.filterButtonText,
                  filterType === 'all' && styles.filterButtonTextActive,
                ]}
              >
                Todos
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setFilterType('thisWeek')}
              style={[
                styles.filterButton,
                filterType === 'thisWeek' && styles.filterButtonActive,
              ]}
            >
              <Text
                style={[
                  styles.filterButtonText,
                  filterType === 'thisWeek' && styles.filterButtonTextActive,
                ]}
              >
                Esta Semana
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setFilterType('custom')}
              style={[
                styles.filterButton,
                filterType === 'custom' && styles.filterButtonActive,
              ]}
            >
              <Text
                style={[
                  styles.filterButtonText,
                  filterType === 'custom' && styles.filterButtonTextActive,
                ]}
              >
                Personalizado
              </Text>
            </TouchableOpacity>
          </View>

          {filterType === 'custom' && (
            <View style={styles.dateInputsContainer}>
              <View style={styles.dateInputGroup}>
                <Text style={styles.inputLabel}>Fecha Inicio</Text>
                <TextInput
                  value={startDate}
                  onChangeText={setStartDate}
                  style={styles.dateInput}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={colors.gray400}
                />
              </View>
              <View style={styles.dateInputGroup}>
                <Text style={styles.inputLabel}>Fecha Fin</Text>
                <TextInput
                  value={endDate}
                  onChangeText={setEndDate}
                  style={styles.dateInput}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={colors.gray400}
                />
              </View>
            </View>
          )}
        </View>

        {/* Lista de Asistencias */}
        <View style={styles.tableContainer}>
          {filteredAttendances.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>No hay registros para mostrar</Text>
            </View>
          ) : (
            <FlatList
              data={filteredAttendances}
              renderItem={({ item, index }) => (
                <View
                  style={[
                    styles.tableRow,
                    index === filteredAttendances.length - 1 && styles.tableRowLast,
                  ]}
                >
                  {/* Fecha */}
                  <View style={styles.tableCell}>
                    <View style={styles.cellIconRow}>
                      <Calendar size={16} color={colors.gray400} />
                      <Text style={styles.cellValue}>
                        {formatDate(item.work_date)}
                      </Text>
                    </View>
                  </View>

                  {/* Sede */}
                  <View style={styles.tableCell}>
                    <View style={styles.cellIconRow}>
                      <MapPin size={16} color={colors.gray400} />
                      <Text style={styles.cellValue}>{item.place.name}</Text>
                    </View>
                  </View>

                  {/* Horarios */}
                  <View style={styles.timesRow}>
                    <View>
                      <Text style={styles.cellLabel}>Entrada</Text>
                      <Text style={styles.cellValue}>{item.entry_time}</Text>
                    </View>
                    <View>
                      <Text style={styles.cellLabel}>Salida</Text>
                      <Text style={styles.cellValue}>{item.exit_time || '-'}</Text>
                    </View>
                  </View>

                  {/* Horas */}
                  <HoursBadge totalHours={item.total_hours} variant="tag" />
                </View>
              )}
              keyExtractor={(item) => item.id.toString()}
              scrollEnabled={false}
            />
          )}
        </View>
      </ScrollView>
    </View>
  );
};

export default EmployeeHistory;