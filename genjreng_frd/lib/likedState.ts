/** Roll back only one optimistic membership without erasing other requests. */
export function rollbackLikedMembership(
  current: ReadonlySet<number>,
  songId: number,
  wasLiked: boolean,
): Set<number> {
  const next = new Set(current);
  if (wasLiked) next.add(songId);
  else next.delete(songId);
  return next;
}

/** Hide membership until it belongs to the fully hydrated active identity. */
export function isLikedVisible(
  liked: boolean,
  hydrated: boolean,
  identityToken: string | null,
  activeToken: string | null,
): boolean {
  return Boolean(
    liked
    && hydrated
    && activeToken
    && identityToken === activeToken,
  );
}
