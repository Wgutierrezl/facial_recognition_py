import React, { useState, useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, FlatList, TextInput, StyleSheet } from 'react-native';
import { useAttendanceContext } from './context/AttendanceContext';
import { Calendar, Clock, MapPin, Filter } from 'lucide-react-native';
import { colors, radius, spacing } from '@/constants/theme';
import { card, formLabel, input, screen } from '@/styles/common';
import BackButton from './ui/BackButton';
import HoursBadge from './ui/HoursBadge';
import StatCard from './ui/StatCard';
import { formatDate } from '@/utils/date';
import { filterHistory, HistoryRange, sumHours } from '@/utils/attendance';
import { UserResponse } from '@/functions/models/user';

// Day number and short month of a `YYYY-MM-DD` date, for the tile at the left of each row.
// Built from its parts so it stays on the same day in every time zone, like formatDate.
function dateTile(dateStr: string): { day: string; month: string } {
  const [year, month, day] = dateStr.split('T')[0].split('-');
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  return {
    day,
    month: date.toLocaleDateString('es-ES', { month: 'short' }).replace('.', ''),
  };
}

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

  const filterOptions: { range: HistoryRange; label: string }[] = [
    { range: 'all', label: 'Todos' },
    { range: 'thisWeek', label: 'Esta Semana' },
    { range: 'custom', label: 'Personalizado' },
  ];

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
        {/* Stats */}
        <View style={styles.statsContainer}>
          <StatCard
            layout="inline"
            label="Total Registros"
            value={filteredAttendances.length}
            icon={<Calendar size={22} color={colors.primary} />}
            iconBackground={colors.primarySoft}
          />
          <StatCard
            layout="inline"
            label="Horas Trabajadas"
            value={`${totalHours.toFixed(1)}h`}
            icon={<Clock size={22} color={colors.success} />}
            iconBackground={colors.successSoft}
          />
          <StatCard
            layout="inline"
            label="Sede Principal"
            value={user.place.name}
            valueStyle={styles.statValueSmall}
            icon={<MapPin size={22} color={colors.warning} />}
            iconBackground={colors.warningSoft}
          />
        </View>

        {/* Filters */}
        <View style={styles.filterSection}>
          <View style={styles.filterTitle}>
            <Filter size={18} color={colors.textMuted} />
            <Text style={styles.filterTitleText}>Filtros</Text>
          </View>

          <View style={styles.filterButtonsContainer}>
            {filterOptions.map(({ range, label }) => (
              <TouchableOpacity
                key={range}
                onPress={() => setFilterType(range)}
                style={[styles.filterButton, filterType === range && styles.filterButtonActive]}
              >
                <Text
                  style={[styles.filterButtonText, filterType === range && styles.filterButtonTextActive]}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            ))}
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

        {/* Attendance list */}
        {filteredAttendances.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No hay registros para mostrar</Text>
          </View>
        ) : (
          <FlatList
            data={filteredAttendances}
            renderItem={({ item }) => {
              const tile = dateTile(item.work_date);
              return (
                <View style={styles.row}>
                  {/* Date tile */}
                  <View style={styles.dateTile}>
                    <Text style={styles.dateTileDay}>{tile.day}</Text>
                    <Text style={styles.dateTileMonth}>{tile.month}</Text>
                  </View>

                  <View style={styles.rowBody}>
                    <Text style={styles.rowDate}>{formatDate(item.work_date)}</Text>
                    <View style={styles.rowPlace}>
                      <MapPin size={14} color={colors.textMuted} />
                      <Text style={styles.rowPlaceText}>{item.place.name}</Text>
                    </View>

                    {/* Times */}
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
                  </View>

                  {/* Hours */}
                  <HoursBadge totalHours={item.total_hours} variant="pill" />
                </View>
              );
            }}
            keyExtractor={(item) => item.id.toString()}
            ItemSeparatorComponent={RowGap}
            scrollEnabled={false}
          />
        )}
      </ScrollView>
    </View>
  );
};

const RowGap = () => <View style={styles.rowGap} />;

const styles = StyleSheet.create({
  container: {
    ...screen,
  },
  header: {
    backgroundColor: colors.primary,
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
  },
  headerContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: spacing.xl,
  },
  backButton: {
    alignSelf: 'flex-start',
    minHeight: 44,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.white,
  },
  headerSubtitle: {
    marginTop: spacing.xs,
    fontSize: 14,
    color: colors.primaryTint,
  },
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  statsContainer: {
    gap: spacing.md,
  },
  statValueSmall: {
    fontSize: 16,
    fontWeight: '700',
  },
  filterSection: {
    ...card,
    padding: spacing.lg,
  },
  filterTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  filterTitleText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  filterButtonsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  filterButton: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textMuted,
  },
  filterButtonTextActive: {
    color: colors.white,
  },
  dateInputsContainer: {
    marginTop: spacing.lg,
    gap: spacing.md,
  },
  dateInputGroup: {
    gap: spacing.xs,
  },
  inputLabel: {
    ...formLabel,
    marginBottom: 0,
  },
  dateInput: {
    ...input,
    minHeight: 48,
    paddingHorizontal: spacing.md,
    fontSize: 15,
    color: colors.text,
  },
  emptyState: {
    ...card,
    alignItems: 'center',
    paddingVertical: spacing.xxl,
  },
  emptyStateText: {
    fontSize: 15,
    color: colors.textMuted,
  },
  row: {
    ...card,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    padding: spacing.lg,
  },
  rowGap: {
    height: spacing.md,
  },
  dateTile: {
    width: 52,
    height: 56,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  dateTileDay: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  dateTileMonth: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primaryDark,
    textTransform: 'uppercase',
  },
  rowBody: {
    flex: 1,
    gap: spacing.xs,
  },
  rowDate: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    textTransform: 'capitalize',
  },
  rowPlace: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  rowPlaceText: {
    fontSize: 13,
    color: colors.textMuted,
  },
  timesRow: {
    flexDirection: 'row',
    gap: spacing.xl,
    marginTop: spacing.xs,
  },
  cellLabel: {
    fontSize: 12,
    color: colors.textMuted,
  },
  cellValue: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
});

export default EmployeeHistory;