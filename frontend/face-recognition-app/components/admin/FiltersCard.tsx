import React from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Download, Filter } from 'lucide-react-native';
import { colors, radius, spacing } from '@/constants/theme';
import { card, formLabel, input } from '@/styles/common';
import { AreaResponse } from '@/functions/models/area';
import { PlaceResponse } from '@/functions/models/place';
import { UserResponse } from '@/functions/models/user';
import { AdminAttendanceFilters } from '@/utils/attendance';
import Button from '../ui/Button';
import Dropdown from '../ui/Dropdown';

interface FiltersCardProps {
  places: PlaceResponse[];
  areas: AreaResponse[];
  employees: UserResponse[];
  filters: AdminAttendanceFilters;
  onChange: <K extends keyof AdminAttendanceFilters>(key: K, value: AdminAttendanceFilters[K]) => void;
  onExport: () => void;
}

// Place, area, employee and date filters of the attendance list, plus the export button.
const FiltersCard: React.FC<FiltersCardProps> = ({ places, areas, employees, filters, onChange, onExport }) => (
  <View style={styles.card}>
    <View style={styles.header}>
      <View style={styles.iconTile}>
        <Filter size={18} color={colors.primaryDark} />
      </View>
      <Text style={styles.title}>Filtros Avanzados</Text>
    </View>

    <View style={styles.fields}>
      {/* Sede */}
      <View>
        <Text style={styles.label}>Sede</Text>
        <Dropdown
          size="compact"
          options={places.map((place) => ({ value: place.id, label: place.name }))}
          value={filters.placeId}
          placeholder="Todas las sedes"
          allLabel="Todas las sedes"
          onSelect={(value) => onChange('placeId', value)}
        />
      </View>

      {/* Área */}
      <View>
        <Text style={styles.label}>Área</Text>
        <Dropdown
          size="compact"
          options={areas.map((area) => ({ value: area.id, label: area.name }))}
          value={filters.areaId}
          placeholder="Todas las áreas"
          allLabel="Todas las áreas"
          onSelect={(value) => onChange('areaId', value)}
        />
      </View>

      {/* Empleado */}
      <View>
        <Text style={styles.label}>Empleado</Text>
        <Dropdown
          size="compact"
          options={employees.map((emp) => ({ value: emp.user_id, label: emp.name }))}
          value={filters.userId}
          placeholder="Todos los empleados"
          allLabel="Todos los empleados"
          onSelect={(value) => onChange('userId', value)}
        />
      </View>

      {/* Fechas: start and end side by side */}
      <View style={styles.dateRow}>
        <View style={styles.dateField}>
          <Text style={styles.label}>Fecha Inicio</Text>
          <TextInput
            value={filters.startDate}
            onChangeText={(value) => onChange('startDate', value)}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={colors.gray400}
            style={styles.dateInput}
          />
        </View>

        <View style={styles.dateField}>
          <Text style={styles.label}>Fecha Fin</Text>
          <TextInput
            value={filters.endDate}
            onChangeText={(value) => onChange('endDate', value)}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={colors.gray400}
            style={styles.dateInput}
          />
        </View>
      </View>

      {/* Downloads the Excel report of the filtered attendances. */}
      <Button
        label="Exportar"
        onPress={onExport}
        icon={<Download size={20} color={colors.white} />}
        style={styles.exportButton}
      />
    </View>
  </View>
);

const styles = StyleSheet.create({
  card: {
    ...card,
    padding: spacing.lg,
    marginBottom: spacing.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  iconTile: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
  },
  fields: {
    gap: spacing.md,
  },
  label: formLabel,
  dateRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  dateField: {
    flex: 1,
  },
  dateInput: {
    ...input,
    minHeight: 44,
    paddingHorizontal: spacing.md,
    fontSize: 14,
    color: colors.text,
  },
  exportButton: {
    marginTop: spacing.xs,
  },
});

export default FiltersCard;
