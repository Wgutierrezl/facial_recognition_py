export interface Page<T> {
  items: T[];
  // 1-based, clamped to the existing pages.
  page: number;
  pageCount: number;
  // 1-based positions of the first and last item shown; 0 when the list is empty.
  from: number;
  to: number;
  total: number;
}

// Slice of `items` shown on `page`. An empty list still has one (empty) page.
export function paginate<T>(items: T[], page: number, pageSize: number): Page<T> {
  const total = items.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(Math.max(1, Math.floor(page) || 1), pageCount);
  const start = (current - 1) * pageSize;
  const pageItems = items.slice(start, start + pageSize);

  return {
    items: pageItems,
    page: current,
    pageCount,
    from: pageItems.length ? start + 1 : 0,
    to: start + pageItems.length,
    total,
  };
}
