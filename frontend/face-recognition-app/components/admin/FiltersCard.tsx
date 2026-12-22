import React from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Download, Filter } from 'lucide-react-native';
import { colors } from '@/constants/theme';
import { styles } from '@/styles/AdminDashboardStyles';
import { AreaResponse } from '@/functions/models/area';
import { PlaceResponse } from '@/functions/models/place';
import { UserResponse } from '@/functions/models/user';
import { AdminAttendanceFilters } from '@/utils/attendance';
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
          value={filters.placeId}
          placeholder="Todas las sedes"
          allLabel="Todas las sedes"
          onSelect={(value) => onChange('placeId', value)}
        />
      </View>

      {/* Área */}
      <View style={styles.filterField}>
        <Text style={styles.filterFieldLabel}>Área</Text>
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
      <View style={styles.filterField}>
        <Text style={styles.filterFieldLabel}>Empleado</Text>
        <Dropdown
          size="compact"
          options={employees.map((emp) => ({ value: emp.user_id, label: emp.name }))}
          value={filters.userId}
          placeholder="Todos los empleados"
          allLabel="Todos los empleados"
          onSelect={(value) => onChange('userId', value)}
        />
      </View>

      {/* Fechas */}
      <View style={styles.filterField}>
        <Text style={styles.filterFieldLabel}>Fecha Inicio</Text>
        <TextInput
          value={filters.startDate}
          onChangeText={(value) => onChange('startDate', value)}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={colors.gray400}
          style={styles.filterDateInput}
        />
      </View>

      <View style={styles.filterField}>
        <Text style={styles.filterFieldLabel}>Fecha Fin</Text>
        <TextInput
          value={filters.endDate}
          onChangeText={(value) => onChange('endDate', value)}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={colors.gray400}
          style={styles.filterDateInput}
        />
      </View>

      <TouchableOpacity onPress={onExport} style={styles.filterExportButton}>
        <Download size={20} color={colors.white} />
        <Text style={styles.filterExportButtonText}>Exportar</Text>
      </TouchableOpacity>
    </View>
  </View>
);

export default FiltersCard;
