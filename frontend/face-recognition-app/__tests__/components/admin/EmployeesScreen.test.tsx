import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import EmployeesScreen from '@/components/admin/EmployeesScreen';

jest.mock('@/functions/storage');

const employee = (userId: string, name: string, email: string) =>
  ({
    user_id: userId,
    name,
    email,
    role: { id: 2, name: 'employee' },
    area: { id: 2, name: 'IT' },
    place: { id: 1, name: 'HQ' },
  }) as any;

it('lists each employee with email, area and place, showing initials while there is no photo', () => {
  const onBack = jest.fn();
  render(
    <EmployeesScreen
      employees={[employee('u1', 'Ana Gómez', 'ana@example.com'), employee('u2', 'Luis Pérez', 'luis@example.com')]}
      onBack={onBack}
    />
  );

  expect(screen.getByText('Empleados')).toBeTruthy();
  expect(screen.getByText('2 registrados')).toBeTruthy();
  expect(screen.getByText('Ana Gómez')).toBeTruthy();
  expect(screen.getByText('ana@example.com')).toBeTruthy();
  expect(screen.getAllByText('IT · HQ')).toHaveLength(2);
  expect(screen.getByText('AG')).toBeTruthy();
  expect(screen.getByText('LP')).toBeTruthy();

  fireEvent.press(screen.getByRole('button', { name: 'Volver' }));
  expect(onBack).toHaveBeenCalledTimes(1);
});

it('shows the empty state when nobody is registered', () => {
  render(<EmployeesScreen employees={[]} onBack={jest.fn()} />);

  expect(screen.getByText('No hay empleados registrados')).toBeTruthy();
});
