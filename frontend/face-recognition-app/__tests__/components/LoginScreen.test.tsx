import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import LoginScreen from '@/components/LoginScreen';
import { useAuthContext } from '@/components/context/AuthContext';

jest.mock('@/components/context/AuthContext');
// The camera cannot run in tests: the stub shows the scanner title and a cancel control.
jest.mock('@/components/FaceScanner', () => {
  const { Text, TouchableOpacity, View } = require('react-native');
  return ({ onCancel }: any) => (
    <View>
      <Text>Escaneando rostro</Text>
      <TouchableOpacity onPress={onCancel}>
        <Text>Cancelar escaneo</Text>
      </TouchableOpacity>
    </View>
  );
});

const loginUser = jest.fn();
const loginWithFacial = jest.fn();
const user = { user_id: 'u1', name: 'Ana', role: { id: 2, name: 'employee' } };

function renderLogin() {
  (useAuthContext as jest.Mock).mockReturnValue({ loginUser, loginWithFacial });
  const onLogin = jest.fn();
  const onNavigateToRegister = jest.fn();
  render(<LoginScreen onLogin={onLogin} onNavigateToRegister={onNavigateToRegister} />);
  return { onLogin, onNavigateToRegister };
}

function fillCredentials() {
  fireEvent.changeText(screen.getByPlaceholderText('tu@email.com'), 'ana@example.com');
  fireEvent.changeText(screen.getByPlaceholderText('••••••'), 'secret');
}

const loginButton = () => screen.getByRole('button', { name: 'Iniciar sesión' });

beforeEach(() => jest.clearAllMocks());

it('keeps "Iniciar sesión" disabled until email and password are filled', () => {
  renderLogin();
  expect(loginButton()).toBeDisabled();

  fireEvent.changeText(screen.getByPlaceholderText('tu@email.com'), 'ana@example.com');
  expect(loginButton()).toBeDisabled();

  fireEvent.changeText(screen.getByPlaceholderText('••••••'), 'secret');
  expect(loginButton()).toBeEnabled();
});

it('a successful password login hands the user to onLogin', async () => {
  loginUser.mockResolvedValue(user);
  const { onLogin } = renderLogin();

  fillCredentials();
  await act(async () => {
    fireEvent.press(loginButton());
  });

  expect(loginUser).toHaveBeenCalledWith({ email: 'ana@example.com', password: 'secret' });
  expect(onLogin).toHaveBeenCalledWith(user);
  expect(screen.queryByText('Credenciales incorrectas')).toBeNull();
});

it('a failed login shows "Credenciales incorrectas"', async () => {
  loginUser.mockResolvedValue(undefined);
  const { onLogin } = renderLogin();

  fillCredentials();
  await act(async () => {
    fireEvent.press(loginButton());
  });

  await waitFor(() => expect(screen.getByText('Credenciales incorrectas')).toBeTruthy());
  expect(onLogin).not.toHaveBeenCalled();
  expect(loginButton()).toBeEnabled();
});

it('"Entrar con mi rostro" opens the face scanner and cancel closes it', () => {
  renderLogin();
  expect(screen.queryByText('Escaneando rostro')).toBeNull();

  fireEvent.press(screen.getByRole('button', { name: 'Entrar con mi rostro' }));
  expect(screen.getByText('Escaneando rostro')).toBeTruthy();

  fireEvent.press(screen.getByText('Cancelar escaneo'));
  expect(screen.queryByText('Escaneando rostro')).toBeNull();
});

it('the eye toggle shows and hides the password', () => {
  renderLogin();
  const password = screen.getByPlaceholderText('••••••');
  expect(password.props.secureTextEntry).toBe(true);

  fireEvent.press(screen.getByRole('button', { name: 'Mostrar contraseña' }));
  expect(screen.getByPlaceholderText('••••••').props.secureTextEntry).toBe(false);

  fireEvent.press(screen.getByRole('button', { name: 'Ocultar contraseña' }));
  expect(screen.getByPlaceholderText('••••••').props.secureTextEntry).toBe(true);
});

it('"Regístrate" opens the registration', () => {
  const { onNavigateToRegister } = renderLogin();
  fireEvent.press(screen.getByRole('link', { name: 'Regístrate' }));
  expect(onNavigateToRegister).toHaveBeenCalled();
});
