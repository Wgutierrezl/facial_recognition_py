import React from 'react';
import { render, screen } from '@testing-library/react-native';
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

it('shows the place where each attendance was marked', () => {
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

  render(<EmployeeHistory user={user} onBack={jest.fn()} />);

  expect(screen.getByText('Branch North')).toBeTruthy();
  expect(screen.getByText('08:00:00')).toBeTruthy();
});
