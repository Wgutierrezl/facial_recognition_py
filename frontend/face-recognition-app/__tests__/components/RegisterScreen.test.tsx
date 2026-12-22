import React from 'react';
import { Text, TouchableOpacity } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import RegisterScreen from '@/components/RegisterScreen';
import { useAuthContext } from '@/components/context/AuthContext';

jest.mock('@/components/context/AuthContext');
// The camera cannot run in tests: capturing returns a fixed photo at once.
jest.mock('@/components/FacialVerification', () => {
  const { Text, TouchableOpacity } = require('react-native');
  return ({ onSuccess }: any) => (
    <TouchableOpacity onPress={() => onSuccess({ image: { uri: 'file:///face.jpg' } })}>
      <Text>fake capture</Text>
    </TouchableOpacity>
  );
});

const registerUser = jest.fn();

function renderRegister() {
  (useAuthContext as jest.Mock).mockReturnValue({
    registerUser,
    loading: false,
    areas: [{ id: 2, name: 'IT' }],
    places: [{ id: 1, name: 'HQ' }],
  });
  const onRegisterSuccess = jest.fn();
  render(<RegisterScreen onBack={jest.fn()} onRegisterSuccess={onRegisterSuccess} />);
  return onRegisterSuccess;
}

function fillForm() {
  fireEvent.changeText(screen.getByPlaceholderText('Juan Pérez'), 'Ana');
  fireEvent.changeText(screen.getByPlaceholderText('tu@email.com'), 'ana@example.com');
  fireEvent.changeText(screen.getByPlaceholderText('••••••'), 'secret123');
  fireEvent.press(screen.getByText('Selecciona un área'));
  fireEvent.press(screen.getByText('IT'));
  fireEvent.press(screen.getByText('Selecciona una sede'));
  fireEvent.press(screen.getByText('HQ'));
  fireEvent.press(screen.getByText('Capturar Rostro'));
  fireEvent.press(screen.getByText('fake capture'));
}

beforeEach(() => jest.clearAllMocks());

it('asks for every field before sending', () => {
  renderRegister();
  fireEvent.press(screen.getByText('Registrarse'));
  expect(screen.getByText('Todos los campos son obligatorios')).toBeTruthy();
  expect(registerUser).not.toHaveBeenCalled();
});

it('sends the form with the captured face and leaves after success', async () => {
  registerUser.mockResolvedValue({ user_id: 'u1' });
  const onRegisterSuccess = renderRegister();

  fillForm();
  fireEvent.press(screen.getByText('Registrarse'));

  await waitFor(() => expect(onRegisterSuccess).toHaveBeenCalled());
  expect(registerUser).toHaveBeenCalledWith({
    name: 'Ana',
    email: 'ana@example.com',
    password: 'secret123',
    area_id: 2,
    place_id: 1,
    file: { uri: 'file:///face.jpg' },
  });
});

it('stays on the form when the registration fails', async () => {
  registerUser.mockResolvedValue(null);
  const onRegisterSuccess = renderRegister();

  fillForm();
  fireEvent.press(screen.getByText('Registrarse'));

  await waitFor(() => expect(registerUser).toHaveBeenCalled());
  await waitFor(() => expect(screen.getByText('Registrarse')).toBeTruthy());
  expect(onRegisterSuccess).not.toHaveBeenCalled();
});
