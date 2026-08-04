export interface ListeningQualification {
  songId: number | null;
  ownerToken: string | null;
  listenedSeconds: number;
  recorded: boolean;
}

export function startListeningQualification(
  songId: number | null,
  ownerToken: string | null,
): ListeningQualification {
  return {
    songId,
    ownerToken,
    listenedSeconds: 0,
    recorded: false,
  };
}

/** Never carry qualified seconds or completion state into another identity. */
export function switchListeningIdentity(
  current: ListeningQualification,
  ownerToken: string | null,
): ListeningQualification {
  if (current.ownerToken === ownerToken) return current;
  return startListeningQualification(current.songId, ownerToken);
}

export function advanceListeningQualification(
  current: ListeningQualification,
  songId: number,
  thresholdSeconds: number,
): { state: ListeningQualification; qualified: boolean } {
  const matching = current.songId === songId
    ? current
    : startListeningQualification(songId, current.ownerToken);
  if (matching.recorded) return { state: matching, qualified: false };

  const state = {
    ...matching,
    listenedSeconds: matching.listenedSeconds + 1,
  };
  const qualified = state.listenedSeconds >= thresholdSeconds;
  return {
    state: qualified ? { ...state, recorded: true } : state,
    qualified,
  };
}
