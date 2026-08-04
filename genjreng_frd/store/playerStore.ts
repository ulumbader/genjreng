import { create } from "zustand";

/* ------------------------------------------------------------------ */
/*  Types — based on API.md Song shape                                */
/* ------------------------------------------------------------------ */

export interface PlayerSong {
  id: number;
  title: string;
  duration: number;
  track_number: number;
  play_count: number;
  stream_url: string;
  artist?: { id: number; name: string };
  album?: { id: number; title: string; cover_image?: string | null };
  genre?: { id: number; name: string };
  cover_image?: string | null;
}

interface PlayerState {
  /* State */
  currentSong: PlayerSong | null;
  queue: PlayerSong[];
  queueIndex: number;
  /** Bearer token owning a personalized queue; null for public queues. */
  queueOwnerToken: string | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isShuffleEnabled: boolean;
  shuffleHistory: number[];

  /* Actions */
  playSong: (song: PlayerSong, queue?: PlayerSong[], queueOwnerToken?: string | null) => void;
  /** Collapse a personalized queue when its owning auth identity changes. */
  releasePrivateQueue: (activeToken: string | null) => void;
  togglePlay: () => void;
  next: () => void;
  previous: () => void;
  seek: (time: number) => void;
  seekBy: (seconds: number) => void;
  setVolume: (v: number) => void;
  toggleShuffle: () => void;

  /* Internal — used by AudioEngine */
  _setCurrentTime: (t: number) => void;
  _setDuration: (d: number) => void;
  _setIsPlaying: (v: boolean) => void;
  _setPlayCount: (songId: number, playCount: number) => void;

  /* Beat Visualizer */
  isBeatVisualizerEnabled: boolean;
  toggleBeatVisualizer: () => void;
}

export const usePlayerStore = create<PlayerState>()((set, get) => ({
  currentSong: null,
  queue: [],
  queueIndex: -1,
  queueOwnerToken: null,
  isPlaying: false,
  currentTime: 0,
  duration: 0,
  volume: 0.75,
  isShuffleEnabled: false,
  shuffleHistory: [],
  isBeatVisualizerEnabled: false,

  playSong: (song, queue, queueOwnerToken = null) => {
    const newQueue = queue ?? [song];
    const idx = newQueue.findIndex((s) => s.id === song.id);
    set({
      currentSong: song,
      queue: newQueue,
      queueIndex: idx >= 0 ? idx : 0,
      queueOwnerToken,
      isPlaying: true,
      currentTime: 0,
      duration: song.duration,
      shuffleHistory: [],
    });
  },

  releasePrivateQueue: (activeToken) => {
    const { currentSong, queueOwnerToken } = get();
    if (!queueOwnerToken || queueOwnerToken === activeToken) return;

    set({
      queue: currentSong ? [currentSong] : [],
      queueIndex: currentSong ? 0 : -1,
      queueOwnerToken: null,
      shuffleHistory: [],
    });
  },

  togglePlay: () => {
    const { currentSong, isPlaying } = get();
    if (!currentSong) return;
    set({ isPlaying: !isPlaying });
  },

  next: () => {
    const { queue, queueIndex, isShuffleEnabled, shuffleHistory } = get();
    if (queue.length === 0) return;
    const nextIdx = isShuffleEnabled && queue.length > 1
      ? (queueIndex + 1 + Math.floor(Math.random() * (queue.length - 1))) % queue.length
      : (queueIndex + 1) % queue.length;
    const nextSong = queue[nextIdx];
    set({
      currentSong: nextSong,
      queueIndex: nextIdx,
      isPlaying: true,
      currentTime: 0,
      duration: nextSong.duration,
      shuffleHistory: isShuffleEnabled
        ? [...shuffleHistory, queueIndex].slice(-queue.length)
        : [],
    });
  },

  previous: () => {
    const { queue, queueIndex, currentTime, isShuffleEnabled, shuffleHistory } = get();
    if (queue.length === 0) return;
    // If more than 3s into the song, restart it
    if (currentTime > 3) {
      set({ currentTime: 0 });
      return;
    }
    const hasShuffleHistory = isShuffleEnabled && shuffleHistory.length > 0;
    const prevIdx = hasShuffleHistory
      ? shuffleHistory[shuffleHistory.length - 1]
      : (queueIndex - 1 + queue.length) % queue.length;
    const prevSong = queue[prevIdx];
    set({
      currentSong: prevSong,
      queueIndex: prevIdx,
      isPlaying: true,
      currentTime: 0,
      duration: prevSong.duration,
      shuffleHistory: hasShuffleHistory ? shuffleHistory.slice(0, -1) : [],
    });
  },

  seek: (time) => {
    const { duration } = get();
    set({ currentTime: Math.max(0, Math.min(duration, time)) });
  },
  seekBy: (seconds) => {
    const { currentTime, duration } = get();
    set({ currentTime: Math.max(0, Math.min(duration, currentTime + seconds)) });
  },
  setVolume: (v) => set({ volume: Math.max(0, Math.min(1, v)) }),
  toggleShuffle: () => set((state) => ({
    isShuffleEnabled: !state.isShuffleEnabled,
    shuffleHistory: [],
  })),
  toggleBeatVisualizer: () => set((state) => ({
    isBeatVisualizerEnabled: !state.isBeatVisualizerEnabled,
  })),

  _setCurrentTime: (t) => set({ currentTime: t }),
  _setDuration: (d) => set({ duration: d }),
  _setIsPlaying: (v) => set({ isPlaying: v }),
  _setPlayCount: (songId, playCount) => set((state) => ({
    currentSong: state.currentSong?.id === songId
      ? { ...state.currentSong, play_count: playCount }
      : state.currentSong,
    queue: state.queue.map((song) => (
      song.id === songId ? { ...song, play_count: playCount } : song
    )),
  })),
}));
