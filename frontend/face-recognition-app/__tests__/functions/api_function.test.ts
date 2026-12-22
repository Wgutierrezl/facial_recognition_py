import { getErrorMessage, imagePart, toApiError } from '@/functions/api_function';

describe('getErrorMessage', () => {
  it('returns the backend detail string', () => {
    const error = { response: { data: { detail: 'Face not recognized' } } };
    expect(getErrorMessage(error, 'fallback')).toBe('Face not recognized');
  });

  it('joins FastAPI validation errors', () => {
    const error = { response: { data: { detail: [{ msg: 'field required' }, { msg: 'bad date' }] } } };
    expect(getErrorMessage(error, 'fallback')).toBe('field required, bad date');
  });

  it('falls back to the error message, then to the fallback', () => {
    expect(getErrorMessage({ message: 'Network Error' }, 'fallback')).toBe('Network Error');
    expect(getErrorMessage({}, 'fallback')).toBe('fallback');
  });
});

describe('toApiError', () => {
  it('explains that the server did not answer', () => {
    expect(toApiError({ request: {} }, 'fallback').message).toBe(
      'No se pudo conectar con el servidor. Verifica tu conexión.'
    );
  });

  it('uses the backend detail when the server answered', () => {
    const error = { request: {}, response: { data: { detail: 'There is no open check-in for today' } } };
    expect(toApiError(error, 'fallback').message).toBe('There is no open check-in for today');
  });
});

describe('imagePart', () => {
  it('fills in the type and name React Native needs', () => {
    expect(imagePart({ uri: 'file:///face.jpg' })).toEqual({
      uri: 'file:///face.jpg',
      type: 'image/jpeg',
      name: 'face.jpg',
    });
  });

  it('keeps the given type and name', () => {
    expect(imagePart({ uri: 'u', type: 'image/png', name: 'me.png' }, 'other.jpg')).toEqual({
      uri: 'u',
      type: 'image/png',
      name: 'me.png',
    });
  });
});
