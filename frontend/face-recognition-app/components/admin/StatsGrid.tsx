import React from 'react';
import { View } from 'react-native';
import { Building2, Calendar, Clock, TrendingUp, Users } from 'lucide-react-native';
import { colors } from '@/constants/theme';
import { styles } from '@/styles/AdminDashboardStyles';
import { AttendanceStats } from '@/utils/attendance';
import StatCard from '../ui/StatCard';

interface StatsGridProps {
  employeeCount: number;
  stats: AttendanceStats;
}

// Headline figures of the admin panel, computed on the filtered attendances.
const StatsGrid: React.FC<StatsGridProps> = ({ employeeCount, stats }) => (
  <View style={styles.statsContainer}>
    <StatCard
      layout="stacked"
      label="Empleados"
      value={employeeCount}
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
);

export default StatsGrid;
