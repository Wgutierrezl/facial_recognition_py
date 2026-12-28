import { act, renderHook, waitFor } from '@testing-library/react-native';
import { useAdminAttendance } from '@/hooks/useAdminAttendance';
import { useAdminContext } from '@/components/context/AdminContext';
import { useAuthContext } from '@/components/context/AuthContext';
import { useAttendanceContext } from '@/components/context/AttendanceContext';

jest.mock('@/components/context/AdminContext');
jest.mock('@/components/context/AuthContext');
jest.mock('@/components/context/AttendanceContext');

const ana = { user_id: 'u1', name: 'Ana', role: { id: 2, name: 'employee' }, area: { id: 2, name: 'IT' } };
const admin = { user_id: 'a1', name: 'Admin', role: { id: 1, name: 'admin' }, area: { id: 2, name: 'IT' } };
const attendances = [
  { id: 1, user: ana, place: { id: 1, name: 'HQ' }, work_date: '2026-12-02', total_hours: 8 },
  { id: 2, user: ana, place: { id: 3, name: 'North' }, work_date: '2026-12-10', total_hours: 4 },
];

const getAllAttendances = jest.fn();
const getUsers = jest.fn();
const downloadReport = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  getAllAttendances.mockResolvedValue(attendances);
  getUsers.mockResolvedValue([ana, admin]);
  (useAdminContext as jest.Mock).mockReturnValue({ getAllAttendances });
  (useAuthContext as jest.Mock).mockReturnValue({ getUsers, users: [ana, admin] });
  (useAttendanceContext as jest.Mock).mockReturnValue({ downloadReport });
});

// Renders the hook showing every date: it opens on today, and the fixtures are older.
function renderAllDates() {
  const rendered = renderHook(() => useAdminAttendance());
  act(() => rendered.result.current.setPeriod(undefined));
  return rendered;
}

it('opens on the "today" period', async () => {
  const { result } = renderHook(() => useAdminAttendance());
  await waitFor(() => expect(getUsers).toHaveBeenCalled());

  expect(result.current.period).toBe('today');
  expect(result.current.attendances).toEqual([]);
});

it('loads attendances and users once, even across re-renders', async () => {
  const { result, rerender } = renderAllDates();

  await waitFor(() => expect(result.current.attendances).toHaveLength(2));
  rerender({});
  rerender({});

  expect(getAllAttendances).toHaveBeenCalledTimes(1);
  expect(getUsers).toHaveBeenCalledTimes(1);
  expect(result.current.employees.map((u) => u.user_id)).toEqual(['u1']);
});

it('filters the list and recomputes the stats', async () => {
  const { result } = renderAllDates();
  await waitFor(() => expect(result.current.attendances).toHaveLength(2));

  act(() => result.current.setFilter('placeId', 3));

  expect(result.current.attendances.map((a) => a.id)).toEqual([2]);
  expect(result.current.stats.totalRecords).toBe(1);
  expect(result.current.stats.totalHours).toBe('4.0');
});

it('exports the report with the active filters', async () => {
  const { result } = renderAllDates();
  await waitFor(() => expect(result.current.attendances).toHaveLength(2));

  act(() => {
    result.current.setFilter('userId', 'u1');
    result.current.setFilter('startDate', '2026-12-01');
  });
  await act(() => result.current.exportReport());

  expect(downloadReport).toHaveBeenCalledWith({
    user_id: 'u1',
    place_id: undefined,
    area_id: undefined,
    start_date: new Date('2026-12-01'),
    end_date: undefined,
  });
});

it('a period sets both date filters and clearing it removes them', async () => {
  const { result } = renderAllDates();
  await waitFor(() => expect(result.current.attendances).toHaveLength(2));

  act(() => result.current.setPeriod('month'));
  expect(result.current.period).toBe('month');
  expect(result.current.filters.startDate).toMatch(/^\d{4}-\d{2}-01$/);
  expect(result.current.filters.endDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);

  act(() => result.current.setPeriod(undefined));
  expect(result.current.period).toBeUndefined();
  expect(result.current.filters.startDate).toBeUndefined();
  expect(result.current.filters.endDate).toBeUndefined();
});
