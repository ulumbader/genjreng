export interface SequentialPage<Item> {
  data: readonly Item[];
  currentPage: number;
  lastPage: number;
}

/** Load paginated data with at most one request in flight. */
export async function collectSequentialPages<Item>(
  first: SequentialPage<Item>,
  loadPage: (page: number) => Promise<SequentialPage<Item>>,
  isCurrent: () => boolean,
): Promise<Item[] | null> {
  if (!isCurrent()) return null;

  const entries = [...first.data];
  const lastPage = Math.max(first.currentPage, first.lastPage);
  for (let page = first.currentPage + 1; page <= lastPage; page += 1) {
    if (!isCurrent()) return null;
    const response = await loadPage(page);
    if (!isCurrent()) return null;
    entries.push(...response.data);
  }

  return entries;
}
