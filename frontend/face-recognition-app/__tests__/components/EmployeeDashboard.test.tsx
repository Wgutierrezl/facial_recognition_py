import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import EmployeeDashboard from '@/components/EmployeeDashboard';
import { useAttendanceContext } from '@/components/context/AttendanceContext';
import { SettingsContext } from '@/components/context/SettingsContext';

jest.mock('@/components/context/AttendanceContext');

const user = {
  user_id: 'u1',
  name: 'Ana María López',
  email: 'ana@example.com',
  role: { id: 1, name: 'employee' },
  area: { id: 2, name: 'IT' },
  place: { id: 1, name: 'HQ' },
} as any;

const refreshMyAttendances = jest.fn().mockResolvedValue(undefined);

function attendance(overrides: Record<string, unknown>) {
  return {
    id: 1,
    user,
    place: { id: 9, name: 'Branch North' },
    work_date: '2026-12-19',
    entry_time: '08:01:00',
    exit_time: '17:05:00',
    total_hours: 9.07,
    face_verified: 'yes',
    ...overrides,
  };
}

function renderDashboard(context: Record<string, unknown> = {}, timeFormat: '12h' | '24h' = '24h') {
  (useAttendanceContext as jest.Mock).mockReturnValue({
    attendances: [],
    canMarkEntry: true,
    canMarkExit: false,
    finishedToday: false,
    refreshMyAttendances,
    ...context,
  });
  const props = {
    onLogout: jest.fn(),
    onNavigateToHistory: jest.fn(),
    onSelectSiteForEntry: jest.fn(),
    onMarkExit: jest.fn(),
  };
  const settings = { timeFormat, setTimeFormat: jest.fn(), refreshSettings: jest.fn() };
  render(
    <SettingsContext.Provider value={settings}>
      <EmployeeDashboard user={user} {...props} />
    </SettingsContext.Provider>
  );
  return props;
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
  (useAttendanceContext as jest.Mock).mockReturnValue({
    attendances: [],
    canMarkEntry: true,
    canMarkExit: false,
    finishedToday: false,
    refreshMyAttendances,
  });
  const { unmount } = render(
    <EmployeeDashboard
      user={user}
      onLogout={jest.fn()}
      onNavigateToHistory={jest.fn()}
      onSelectSiteForEntry={jest.fn()}
      onMarkExit={jest.fn()}
    />
  );
  const clock = start.mock.results.find((_, i) => start.mock.calls[i][1] === 1000)?.value;
  expect(clock).toBeDefined();

  unmount();

  expect(clear).toHaveBeenCalledWith(clock);
});

it('greets the user by first name and shows the place pill', () => {
  renderDashboard();
  expect(screen.getByText('Hola, Ana')).toBeTruthy();
  expect(screen.getByText('HQ')).toBeTruthy();
  expect(screen.getByText('AM')).toBeTruthy();
});

it('logs out from the header button', () => {
  const props = renderDashboard();
  fireEvent.press(screen.getByLabelText('Cerrar sesión'));
  expect(props.onLogout).toHaveBeenCalledTimes(1);
});

it('enables only the entry button when there is no open attendance', () => {
  const props = renderDashboard();

  expect(screen.getByText('Sin marcar entrada')).toBeTruthy();
  expect(screen.getByText('Pendiente')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Marcar salida' })).toBeDisabled();

  fireEvent.press(screen.getByRole('button', { name: 'Marcar entrada' }));
  fireEvent.press(screen.getByRole('button', { name: 'Marcar salida' }));
  expect(props.onSelectSiteForEntry).toHaveBeenCalledTimes(1);
  expect(props.onMarkExit).not.toHaveBeenCalled();
});

it('enables only the exit button while a shift is open', () => {
  const props = renderDashboard({
    canMarkEntry: false,
    canMarkExit: true,
    attendances: [attendance({ exit_time: null, total_hours: null, entry_time: '08:02:00' })],
  });

  expect(screen.getByText('En turno desde 08:02')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Marcar entrada' })).toBeDisabled();

  fireEvent.press(screen.getByRole('button', { name: 'Marcar salida' }));
  expect(props.onMarkExit).toHaveBeenCalledTimes(1);
});

it('shows a completed day', () => {
  renderDashboard({ canMarkEntry: false, finishedToday: true });
  expect(screen.getByText('Jornada completada')).toBeTruthy();
  expect(screen.getByText('Completado')).toBeTruthy();
});

it('opens the history from "Ver historial"', () => {
  const props = renderDashboard();
  fireEvent.press(screen.getByText('Ver historial'));
  expect(props.onNavigateToHistory).toHaveBeenCalledTimes(1);
});

it('lists the last three records with date tile and hours badge', () => {
  renderDashboard({
    attendances: [
      attendance({ id: 1, work_date: '2026-12-15' }),
      attendance({ id: 2, work_date: '2026-12-19' }),
      attendance({ id: 3, work_date: '2026-12-18', total_hours: 8.5 }),
      attendance({ id: 4, work_date: '2026-12-21', exit_time: null, total_hours: null }),
    ],
  });

  expect(screen.getByText('19')).toBeTruthy();
  expect(screen.getAllByText('DIC')).toHaveLength(3);
  expect(screen.getByText('9,1 h')).toBeTruthy();
  expect(screen.getByText('8,5 h')).toBeTruthy();
  expect(screen.getByText('En curso')).toBeTruthy();
  expect(screen.getAllByText('08:01 – 17:05')).toHaveLength(2);
  expect(screen.queryByText('15')).toBeNull();
});

it('shows an empty state without records', () => {
  renderDashboard();
  expect(screen.getByText('Aún no tienes registros')).toBeTruthy();
});

it('shows the shift start and the records in the 12-hour format the admin chose', () => {
  renderDashboard(
    {
      canMarkEntry: false,
      canMarkExit: true,
      attendances: [
        attendance({ id: 1, exit_time: null, total_hours: null, entry_time: '08:05:00' }),
        attendance({ id: 2, work_date: '2026-12-18', entry_time: '08:05:00', exit_time: '17:30:00' }),
      ],
    },
    '12h'
  );

  expect(screen.getByText('En turno desde 8:05 a. m.')).toBeTruthy();
  expect(screen.getByText('8:05 a. m. – 5:30 p. m.')).toBeTruthy();
});
