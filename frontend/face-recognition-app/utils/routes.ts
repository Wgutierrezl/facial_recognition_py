// Where each role lands after login. Any role other than employee gets the admin
// dashboard, as before the move to file-based routes.
export type HomeRoute = '/employee' | '/admin';

export const homeRoute = (role: string | null | undefined): HomeRoute =>
  role === 'employee' ? '/employee' : '/admin';
