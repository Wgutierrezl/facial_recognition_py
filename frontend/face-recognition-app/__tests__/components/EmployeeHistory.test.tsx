import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import EmployeeHistory from '@/components/EmployeeHistory';
import { useAttendanceContext } from '@/components/context/AttendanceContext';

jest.mock('@/components/context/AttendanceContext');

const user = {
  user_id: 'u1',
  name: 'Ana',
  role: { id: 1, name: 'employee' },
  area: { id: 2, name: 'IT' },
  place: { id: 1, name: 'Home Office' },
} as any;

function renderHistory(onBack = jest.fn()) {
  (useAttendanceContext as jest.Mock).mockReturnValue({
    attendances: [
      {
        id: 1,
        user,
        place: { id: 9, name: 'Branch North' },
        work_date: '2026-12-21',
        entry_time: '08:00:00',
        exit_time: '17:00:00',
        total_hours: 9,
        face_verified: 'yes',
      },
    ],
  });
  render(<EmployeeHistory user={user} onBack={onBack} />);
  return onBack;
}

it('shows the place where each attendance was marked', () => {
  renderHistory();

  expect(screen.getByText('Branch North')).toBeTruthy();
  expect(screen.getByText('08:00 – 17:00')).toBeTruthy();
});

it('shows each record with its date tile and hours badge', () => {
  renderHistory();

  expect(screen.getByText('21')).toBeTruthy();
  expect(screen.getByText('DIC')).toBeTruthy();
  expect(screen.getByText('9,0 h')).toBeTruthy();
});

it('goes back from the header button', () => {
  const onBack = renderHistory();

  fireEvent.press(screen.getByLabelText('Volver al inicio'));
  expect(onBack).toHaveBeenCalledTimes(1);
});
