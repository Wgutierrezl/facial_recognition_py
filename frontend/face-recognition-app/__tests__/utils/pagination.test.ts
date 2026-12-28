import { paginate } from '@/utils/pagination';

const numbers = (count: number) => Array.from({ length: count }, (_, index) => index + 1);

it('returns an empty first page for an empty list', () => {
  expect(paginate([], 1, 10)).toEqual({ items: [], page: 1, pageCount: 1, from: 0, to: 0, total: 0 });
});

it('slices a full page', () => {
  expect(paginate(numbers(25), 2, 10)).toEqual({
    items: numbers(20).slice(10),
    page: 2,
    pageCount: 3,
    from: 11,
    to: 20,
    total: 25,
  });
});

it('returns the remaining items on the last partial page', () => {
  const result = paginate(numbers(25), 3, 10);

  expect(result.items).toEqual([21, 22, 23, 24, 25]);
  expect(result).toMatchObject({ page: 3, pageCount: 3, from: 21, to: 25 });
});

it.each([
  [0, 1],
  [-4, 1],
  [9, 3],
])('clamps page %d to %d', (requested, expected) => {
  const result = paginate(numbers(25), requested, 10);

  expect(result.page).toBe(expected);
  expect(result.items[0]).toBe((expected - 1) * 10 + 1);
});
