import { fireEvent, render, screen } from '@testing-library/react-native';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';

it('calls onPress when tapped', () => {
  const onPress = jest.fn();
  render(<Button label="Marcar entrada" onPress={onPress} />);

  fireEvent.press(screen.getByRole('button', { name: 'Marcar entrada' }));

  expect(onPress).toHaveBeenCalledTimes(1);
});

it('ignores taps while loading and hides the label', () => {
  const onPress = jest.fn();
  render(<Button label="Marcar entrada" onPress={onPress} loading />);

  fireEvent.press(screen.getByRole('button', { name: 'Marcar entrada' }));

  expect(onPress).not.toHaveBeenCalled();
  expect(screen.queryByText('Marcar entrada')).toBeNull();
});

it('ignores taps when disabled', () => {
  const onPress = jest.fn();
  render(<Button label="Marcar salida" onPress={onPress} disabled />);

  fireEvent.press(screen.getByRole('button', { name: 'Marcar salida' }));

  expect(onPress).not.toHaveBeenCalled();
});

it('badge shows its label', () => {
  render(<Badge label="En turno" tone="warning" />);

  expect(screen.getByText('En turno')).toBeTruthy();
});
