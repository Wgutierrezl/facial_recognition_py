import React from 'react';
import { renderHook } from '@testing-library/react-native';
import { AdminProvider, useAdminContext } from '@/components/context/AdminContext';

jest.mock('@/functions/attendance_functions');
jest.mock('@/functions/place_functions');
jest.mock('@/functions/area_functions');

const wrapper = ({ children }: { children: React.ReactNode }) => <AdminProvider>{children}</AdminProvider>;

it('keeps getAllAttendances stable across renders, so effects that use it run once', () => {
  const { result, rerender } = renderHook(() => useAdminContext(), { wrapper });
  const getAllAttendances = result.current.getAllAttendances;

  rerender({});

  expect(result.current.getAllAttendances).toBe(getAllAttendances);
});
