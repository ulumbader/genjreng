import assert from "node:assert/strict";
import test from "node:test";
import { AsyncKeyLock } from "./asyncKeyLock.ts";
import {
  advanceListeningQualification,
  startListeningQualification,
  switchListeningIdentity,
} from "./listeningQualification.ts";
import { collectSequentialPages } from "./sequentialPagination.ts";
import {
  dedupeSongs,
  hasSameSongOrder,
  isRecommendationIdentityCurrent,
  normalizeRecommendationSections,
  parseHomeRecommendation,
  recommendationItemsToQueue,
  recommendationSongToPlayerSong,
  selectRecommendationSource,
} from "./recommendations.ts";
import {
  RECOMMENDATION_STRATEGIES,
  type RecommendationItem,
  type RecommendationSection,
  type RecommendationSong,
} from "../types/recommendation.ts";
import { isLikedVisible, rollbackLikedMembership } from "./likedState.ts";
import { usePlayerStore } from "../store/playerStore.ts";

const song: RecommendationSong = {
  id: 12,
  title: "Contoh Lagu",
  duration: 240,
  track_number: 1,
  play_count: 14,
  stream_url: "http://localhost:8001/api/v1/songs/12/stream",
  cover_image: "song-covers/contoh.webp",
  artist: { id: 3, name: "Contoh Artist" },
  album: null,
  genre: null,
};

const item: RecommendationItem = {
  song,
  reason: {
    code: "genre_affinity",
    label: "Karena kamu sering mendengarkan Indie.",
  },
};

function payload(strategy: string = "personalized"): unknown {
  return {
    request_id: "8c40e8bc-0cf8-4ed3-a624-7859b765e6ee",
    strategy,
    algorithm_version: "hybrid-content-v1",
    generated_at: "2026-08-04T08:00:00.000000Z",
    sections: [{
      key: "for_you",
      title: "Dibuat Untukmu",
      subtitle: "Pilihan berdasarkan musik yang kamu dengarkan.",
      items: [item],
    }],
  };
}

test("parser menerima seluruh strategy rekomendasi", () => {
  for (const strategy of RECOMMENDATION_STRATEGIES) {
    assert.equal(parseHomeRecommendation(payload(strategy))?.strategy, strategy);
  }
});

test("parser menolak strategy dan nested shape yang rusak", () => {
  assert.equal(parseHomeRecommendation(payload("random")), null);

  const broken = payload() as {
    sections: Array<{ items: Array<{ reason: { label?: string } }> }>;
  };
  delete broken.sections[0].items[0].reason.label;
  assert.equal(parseHomeRecommendation(broken), null);
  assert.equal(parseHomeRecommendation({ success: true }), null);
});

test("dedupe lagu stabil dan tidak memutasi input", () => {
  const duplicate = { ...song };
  const second = { ...song, id: 13, title: "Lagu Kedua" };
  const source = [song, duplicate, second];

  assert.deepEqual(dedupeSongs(source).map((entry) => entry.id), [12, 13]);
  assert.equal(source.length, 3);
});

test("normalisasi membuang duplikat lintas section dan container kosong", () => {
  const sections: RecommendationSection[] = [
    {
      key: "first",
      title: "Pertama",
      subtitle: null,
      items: [item],
    },
    {
      key: "second",
      title: "Kedua",
      subtitle: null,
      items: [item],
    },
  ];

  const normalized = normalizeRecommendationSections(sections);
  assert.deepEqual(normalized.map((section) => section.key), ["first"]);
  assert.equal(sections[1].items.length, 1);
});

test("mapping PlayerSong aman untuk album, genre, dan cover nullable", () => {
  const mapped = recommendationSongToPlayerSong(
    { ...song, cover_image: null, album: null, genre: null },
    (path) => path ? `/storage/${path}` : undefined,
  );

  assert.equal(mapped.cover_image, undefined);
  assert.equal(mapped.album, undefined);
  assert.equal(mapped.genre, undefined);
  assert.deepEqual(mapped.artist, song.artist);
  assert.equal(mapped.duration, 240);
});

test("queue recommendation dideduplikasi dan mempertahankan urutan rail", () => {
  const secondItem: RecommendationItem = {
    ...item,
    song: {
      ...song,
      id: 13,
      title: "Lagu Kedua",
      cover_image: "song-covers/kedua.webp",
      album: {
        id: 8,
        title: "Album Kedua",
        cover_image: "albums/kedua.webp",
      },
      genre: { id: 4, name: "Jazz" },
    },
  };

  const queue = recommendationItemsToQueue(
    [item, item, secondItem],
    (path) => path ? `/storage/${path}` : undefined,
  );

  assert.deepEqual(queue.map((entry) => entry.id), [12, 13]);
  assert.equal(queue[1].cover_image, "/storage/song-covers/kedua.webp");
  assert.deepEqual(queue[1].album, {
    id: 8,
    title: "Album Kedua",
    cover_image: "/storage/albums/kedua.webp",
  });
  assert.deepEqual(queue[1].genre, { id: 4, name: "Jazz" });
  assert.equal(hasSameSongOrder(queue, [{ id: 12 }, { id: 13 }]), true);
  assert.equal(hasSameSongOrder(queue, [{ id: 13 }, { id: 12 }]), false);
});

test("popular fallback dipilih untuk guest, response kosong, dan error", () => {
  assert.equal(selectRecommendationSource({
    hasHydrated: true,
    isAuthenticated: false,
    requestStatus: "loading",
    sectionCount: 0,
  }), "popular");
  assert.equal(selectRecommendationSource({
    hasHydrated: true,
    isAuthenticated: true,
    requestStatus: "success",
    sectionCount: 0,
  }), "popular");
  assert.equal(selectRecommendationSource({
    hasHydrated: true,
    isAuthenticated: true,
    requestStatus: "error",
    sectionCount: 2,
  }), "popular");
  assert.equal(selectRecommendationSource({
    hasHydrated: false,
    isAuthenticated: false,
    requestStatus: "loading",
    sectionCount: 0,
  }), "loading");
});

test("response lama hanya dapat commit untuk identity yang sama", () => {
  const started = { userId: 1, token: "token-a" };
  assert.equal(isRecommendationIdentityCurrent(started, { userId: 1, token: "token-a" }), true);
  assert.equal(isRecommendationIdentityCurrent(started, { userId: 2, token: "token-b" }), false);
  assert.equal(isRecommendationIdentityCurrent(started, { userId: 1, token: "token-b" }), false);
  assert.equal(isRecommendationIdentityCurrent(started, null), false);
});

test("rollback like hanya mengubah lagu terkait", () => {
  const afterAnotherRequestSucceeded = new Set([13, 14]);
  assert.deepEqual(
    [...rollbackLikedMembership(afterAnotherRequestSucceeded, 12, true)].sort(),
    [12, 13, 14],
  );
  assert.deepEqual(
    [...rollbackLikedMembership(afterAnotherRequestSucceeded, 13, false)].sort(),
    [14],
  );
});

test("membership like hanya terlihat untuk identity aktif yang terhidrasi", () => {
  assert.equal(isLikedVisible(true, true, "token-a", "token-a"), true);
  assert.equal(isLikedVisible(true, true, "token-a", "token-b"), false);
  assert.equal(isLikedVisible(true, false, "token-a", "token-a"), false);
  assert.equal(isLikedVisible(false, true, "token-a", "token-a"), false);
});

test("pagination likes banyak halaman tetap sequential dan berhenti saat stale", async () => {
  let activeRequests = 0;
  let maximumActiveRequests = 0;
  const loadedPages: number[] = [];
  const all = await collectSequentialPages(
    { data: [1], currentPage: 1, lastPage: 8 },
    async (page) => {
      activeRequests += 1;
      maximumActiveRequests = Math.max(maximumActiveRequests, activeRequests);
      loadedPages.push(page);
      await Promise.resolve();
      activeRequests -= 1;
      return { data: [page], currentPage: page, lastPage: 8 };
    },
    () => true,
  );
  assert.deepEqual(all, [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.equal(maximumActiveRequests, 1);

  let current = true;
  const requestedWhileCurrent: number[] = [];
  const stale = await collectSequentialPages(
    { data: [1], currentPage: 1, lastPage: 8 },
    async (page) => {
      requestedWhileCurrent.push(page);
      if (page === 2) current = false;
      return { data: [page], currentPage: page, lastPage: 8 };
    },
    () => current,
  );
  assert.equal(stale, null);
  assert.deepEqual(requestedWhileCurrent, [2]);
});

test("toggle like untuk lagu dan identity sama dikoaleskan sampai request selesai", async () => {
  const lock = new AsyncKeyLock<string, boolean>();
  let calls = 0;
  let finish!: (value: boolean) => void;
  const task = () => {
    calls += 1;
    return new Promise<boolean>((resolve) => {
      finish = resolve;
    });
  };

  const first = lock.run("token-a:12", task);
  const second = lock.run("token-a:12", task);
  assert.equal(first, second);
  await Promise.resolve();
  assert.equal(calls, 1);
  assert.equal(lock.has("token-a:12"), true);

  finish(true);
  assert.equal(await first, true);
  assert.equal(lock.has("token-a:12"), false);
  assert.equal(await lock.run("token-a:12", async () => {
    calls += 1;
    return false;
  }), false);
  assert.equal(calls, 2);
});

test("qualified play mereset durasi dan owner saat identity berubah", () => {
  let state = startListeningQualification(12, "token-a");
  for (let second = 0; second < 10; second += 1) {
    const advanced = advanceListeningQualification(state, 12, 10);
    state = advanced.state;
  }
  assert.equal(state.recorded, true);
  assert.equal(state.ownerToken, "token-a");

  state = switchListeningIdentity(state, "token-b");
  assert.deepEqual(state, {
    songId: 12,
    ownerToken: "token-b",
    listenedSeconds: 0,
    recorded: false,
  });
  const afterOneSecond = advanceListeningQualification(state, 12, 10);
  assert.equal(afterOneSecond.qualified, false);
  assert.equal(afterOneSecond.state.listenedSeconds, 1);
});

test("queue rekomendasi privat dipangkas tanpa menghentikan lagu aktif", () => {
  const first = recommendationSongToPlayerSong(song);
  const second = recommendationSongToPlayerSong({ ...song, id: 13, title: "Lagu Kedua" });
  const player = usePlayerStore.getState();

  try {
    player.playSong(first, [first, second], "token-a");
    usePlayerStore.getState().releasePrivateQueue("token-a");
    assert.deepEqual(usePlayerStore.getState().queue.map((entry) => entry.id), [12, 13]);

    usePlayerStore.getState().releasePrivateQueue("token-b");
    const released = usePlayerStore.getState();
    assert.deepEqual(released.queue.map((entry) => entry.id), [12]);
    assert.equal(released.currentSong?.id, 12);
    assert.equal(released.isPlaying, true);
    assert.equal(released.queueOwnerToken, null);
  } finally {
    usePlayerStore.setState({
      currentSong: null,
      queue: [],
      queueIndex: -1,
      queueOwnerToken: null,
      isPlaying: false,
      currentTime: 0,
      duration: 0,
      shuffleHistory: [],
    });
  }
});
