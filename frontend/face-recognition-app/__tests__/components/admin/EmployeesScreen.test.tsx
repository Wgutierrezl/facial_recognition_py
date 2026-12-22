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

const many = (count: number) =>
  Array.from({ length: count }, (_, index) =>
    employee(`u${index + 1}`, `Persona ${index + 1}`, `persona${index + 1}@example.com`)
  );

it('shows 10 employees per page with a pager', () => {
  render(<EmployeesScreen employees={many(25)} onBack={jest.fn()} />);

  expect(screen.getByText('Persona 10')).toBeTruthy();
  expect(screen.queryByText('Persona 11')).toBeNull();
  expect(screen.getByText('Página 1 de 3')).toBeTruthy();

  fireEvent.press(screen.getByRole('button', { name: 'Página siguiente' }));
  expect(screen.getByText('Persona 11')).toBeTruthy();
  expect(screen.queryByText('Persona 10')).toBeNull();
});

it('searches by name or email and goes back to the first page', () => {
  render(<EmployeesScreen employees={many(25)} onBack={jest.fn()} />);
  fireEvent.press(screen.getByRole('button', { name: 'Página siguiente' }));

  fireEvent.changeText(screen.getByPlaceholderText('Buscar por nombre o correo'), 'persona2');

  // persona2, persona20..persona25 by email.
  expect(screen.getByText('Persona 2')).toBeTruthy();
  expect(screen.getByText('Persona 25')).toBeTruthy();
  expect(screen.queryByText('Persona 3')).toBeNull();
  expect(screen.queryByText(/^Página/)).toBeNull();

  fireEvent.changeText(screen.getByPlaceholderText('Buscar por nombre o correo'), 'persona 1');
  expect(screen.getByText('Persona 1')).toBeTruthy();
  expect(screen.getByText('Página 1 de 2')).toBeTruthy();
});

it('says "Sin resultados" when the search matches nobody', () => {
  render(<EmployeesScreen employees={many(3)} onBack={jest.fn()} />);

  fireEvent.changeText(screen.getByPlaceholderText('Buscar por nombre o correo'), 'zzz');

  expect(screen.getByText('Sin resultados')).toBeTruthy();
  expect(screen.queryByText('Persona 1')).toBeNull();
});
