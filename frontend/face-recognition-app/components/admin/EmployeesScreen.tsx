import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { ArrowLeft, Search } from 'lucide-react-native';
import { colors, radius, spacing } from '@/constants/theme';
import { shadows } from '@/styles/common';
import { UserResponse } from '@/functions/models/user';
import Badge from '../ui/Badge';
import Pager, { usePagedList } from '../ui/Pager';
import UserAvatar from '../ui/UserAvatar';
import AdminHeader, { headerButton } from './AdminHeader';

const PAGE_SIZE = 10;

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

// Lowercase without accents, so "gomez" finds "Gómez".
const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

// Registered employees with their stored photo, opened from the "Empleados" KPI:
// a search by name or email and 10 employees per page.
const EmployeesScreen: React.FC<EmployeesScreenProps> = ({ employees, onBack }) => {
  const [query, setQuery] = useState('');

  const matches = useMemo(() => {
    const needle = normalize(query.trim());
    if (!needle) return employees;
    return employees.filter(
      (employee) => normalize(employee.name ?? '').includes(needle) || normalize(employee.email ?? '').includes(needle)
    );
  }, [employees, query]);

  const paged = usePagedList(matches, PAGE_SIZE);

  return (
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

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {employees.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No hay empleados registrados</Text>
          </View>
        ) : (
          <>
            <View style={styles.search}>
              <Search size={18} color={colors.textMuted} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Buscar por nombre o correo"
                placeholderTextColor={colors.gray400}
                accessibilityLabel="Buscar empleados"
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="search"
                style={styles.searchInput}
              />
            </View>

            {matches.length === 0 ? (
              <View style={styles.empty}>
                <Text style={styles.emptyText}>Sin resultados</Text>
              </View>
            ) : (
              paged.items.map((employee) => <EmployeeRow key={employee.user_id} employee={employee} />)
            )}

            <Pager {...paged} />
          </>
        )}
      </ScrollView>
    </View>
  );
};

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
  search: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    fontSize: 15,
    color: colors.text,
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
