import React from 'react';
import { render, screen } from '@testing-library/react-native';
import EmployeeDashboard from '@/components/EmployeeDashboard';
import { useAttendanceContext } from '@/components/context/AttendanceContext';

jest.mock('@/components/context/AttendanceContext');

const user = {
  user_id: 'u1',
  name: 'Ana',
  email: 'ana@example.com',
  role: { id: 1, name: 'employee' },
  area: { id: 2, name: 'IT' },
  place: { id: 1, name: 'HQ' },
} as any;

const refreshMyAttendances = jest.fn().mockResolvedValue(undefined);

function renderDashboard() {
  (useAttendanceContext as jest.Mock).mockReturnValue({
    attendances: [],
    canMarkEntry: true,
    canMarkExit: false,
    finishedToday: false,
    refreshMyAttendances,
  });
  return render(
    <EmployeeDashboard
      user={user}
      onLogout={jest.fn()}
      onNavigateToHistory={jest.fn()}
      onSelectSiteForEntry={jest.fn()}
      onMarkExit={jest.fn()}
    />
  );
}

beforeEach(() => jest.clearAllMocks());

it("loads today's attendance once", () => {
  renderDashboard();
  expect(refreshMyAttendances).toHaveBeenCalledTimes(1);
  expect(screen.getByText('HQ')).toBeTruthy();
});

it('stops the clock when the screen closes', () => {
  const start = jest.spyOn(global, 'setInterval');
  const clear = jest.spyOn(global, 'clearInterval');
  const { unmount } = renderDashboard();
  const clock = start.mock.results.find((_, i) => start.mock.calls[i][1] === 1000)?.value;
  expect(clock).toBeDefined();

  unmount();

  expect(clear).toHaveBeenCalledWith(clock);
});
