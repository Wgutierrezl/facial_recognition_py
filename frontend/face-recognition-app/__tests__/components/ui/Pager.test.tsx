import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import Pager from '@/components/ui/Pager';

const page = { page: 1, pageCount: 3, from: 1, to: 10, total: 25 };

it('shows the page and the range, and disables "Anterior" on the first page', () => {
  const onPrevious = jest.fn();
  const onNext = jest.fn();
  render(<Pager {...page} onPrevious={onPrevious} onNext={onNext} />);

  expect(screen.getByText('Página 1 de 3')).toBeTruthy();
  expect(screen.getByText('Mostrando 1–10 de 25')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Página anterior' })).toBeDisabled();

  fireEvent.press(screen.getByRole('button', { name: 'Página anterior' }));
  fireEvent.press(screen.getByRole('button', { name: 'Página siguiente' }));
  expect(onPrevious).not.toHaveBeenCalled();
  expect(onNext).toHaveBeenCalledTimes(1);
});

it('disables "Siguiente" on the last page', () => {
  render(<Pager {...page} page={3} from={21} to={25} onPrevious={jest.fn()} onNext={jest.fn()} />);

  expect(screen.getByRole('button', { name: 'Página siguiente' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Página anterior' })).toBeEnabled();
});

it('renders nothing when everything fits on one page', () => {
  render(<Pager page={1} pageCount={1} from={1} to={4} total={4} onPrevious={jest.fn()} onNext={jest.fn()} />);

  expect(screen.queryByText(/Página/)).toBeNull();
});
