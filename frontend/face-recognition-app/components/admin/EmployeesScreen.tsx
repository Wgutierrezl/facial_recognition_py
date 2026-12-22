import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ArrowLeft } from 'lucide-react-native';
import { colors, spacing } from '@/constants/theme';
import { shadows } from '@/styles/common';
import { UserResponse } from '@/functions/models/user';
import Badge from '../ui/Badge';
import UserAvatar from '../ui/UserAvatar';
import AdminHeader, { headerButton } from './AdminHeader';

interface EmployeesScreenProps {
  employees: UserResponse[];
  onBack: () => void;
}

// One employee: photo (or initials), name, email, area and place.
const EmployeeRow: React.FC<{ employee: UserResponse }> = ({ employee }) => (
  <View style={styles.row}>
    <UserAvatar userId={employee.user_id} name={employee.name} size={56} />
    <View style={styles.body}>
      <Text style={styles.name} numberOfLines={1}>
        {employee.name}
      </Text>
      <Text style={styles.muted} numberOfLines={1}>
        {employee.email}
      </Text>
      <Text style={styles.muted} numberOfLines={1}>
        {[employee.area?.name, employee.place?.name].filter(Boolean).join(' · ')}
      </Text>
    </View>
    <Badge label="Empleado" tone="primary" />
  </View>
);

// Registered employees with their stored photo, opened from the "Empleados" KPI.
const EmployeesScreen: React.FC<EmployeesScreenProps> = ({ employees, onBack }) => (
  <View style={styles.container}>
    <AdminHeader
      eyebrow={`${employees.length} registrados`}
      title="Empleados"
      leading={
        <TouchableOpacity onPress={onBack} accessibilityRole="button" accessibilityLabel="Volver" style={headerButton}>
          <ArrowLeft size={20} color={colors.white} />
        </TouchableOpacity>
      }
    />

    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {employees.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No hay empleados registrados</Text>
        </View>
      ) : (
        employees.map((employee) => <EmployeeRow key={employee.user_id} employee={employee} />)
      )}
    </ScrollView>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    gap: 10,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xxl,
    paddingHorizontal: 20,
    width: '100%',
    maxWidth: 1280,
    marginHorizontal: 'auto',
  },
  row: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    ...shadows.sm,
  },
  body: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  muted: {
    fontSize: 12,
    color: colors.textMuted,
  },
  empty: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    alignItems: 'center',
    paddingVertical: spacing.xxl,
    ...shadows.sm,
  },
  emptyText: {
    fontSize: 14,
    color: colors.textMuted,
  },
});

export default EmployeesScreen;
