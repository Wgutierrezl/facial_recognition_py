import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import SiteSelection from '@/components/SiteSelection';
import { useAuthContext } from '@/components/context/AuthContext';

jest.mock('@/components/context/AuthContext');

beforeEach(() => {
  (useAuthContext as jest.Mock).mockReturnValue({
    places: [
      { id: 1, name: 'HQ' },
      { id: 9, name: 'Branch North' },
    ],
  });
});

it('continues only after a place is picked, with that place', () => {
  const onSelectSite = jest.fn();
  render(<SiteSelection onSelectSite={onSelectSite} onCancel={jest.fn()} />);

  fireEvent.press(screen.getByText('Continuar'));
  expect(onSelectSite).not.toHaveBeenCalled();

  fireEvent.press(screen.getByText('Branch North'));
  fireEvent.press(screen.getByText('Continuar'));
  expect(onSelectSite).toHaveBeenCalledWith(9);
});

it('cancels without picking a place', () => {
  const onCancel = jest.fn();
  render(<SiteSelection onSelectSite={jest.fn()} onCancel={onCancel} />);

  fireEvent.press(screen.getByText('Cancelar'));
  expect(onCancel).toHaveBeenCalledTimes(1);
});

it('goes back from the header button', () => {
  const onCancel = jest.fn();
  render(<SiteSelection onSelectSite={jest.fn()} onCancel={onCancel} />);

  expect(screen.getByText('Selecciona tu sede')).toBeTruthy();
  fireEvent.press(screen.getByLabelText('Volver'));
  expect(onCancel).toHaveBeenCalledTimes(1);
});
