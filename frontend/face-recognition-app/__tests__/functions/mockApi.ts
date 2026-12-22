// Replaces the axios instance while keeping the real error and multipart helpers.
export function mockApiModule() {
  const actual = jest.requireActual('@/functions/api_function');
  return {
    __esModule: true,
    ...actual,
    default: { get: jest.fn(), post: jest.fn() },
  };
}

export const httpError = (status: number, detail?: unknown) => ({
  response: { status, data: { detail } },
  request: {},
  message: `Request failed with status code ${status}`,
});

// Node's FormData stringifies React Native file parts, so tests read the appended parts instead.
export function captureFormParts(): () => Record<string, unknown> {
  const append = jest.spyOn(FormData.prototype, 'append');
  return () => Object.fromEntries(append.mock.calls.map(([key, value]) => [key, value]));
}
