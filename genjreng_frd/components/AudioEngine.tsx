"use client";

import { useEffect, useRef } from "react";
import { api } from "@/lib/api";
import { BassBeatDetector, getBassEnergy } from "@/lib/bassBeatDetector";
import {
  advanceListeningQualification,
  startListeningQualification,
  switchListeningIdentity,
} from "@/lib/listeningQualification";
import { useAuthStore } from "@/store/authStore";
import { usePlayerStore } from "@/store/playerStore";

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext;
    __beatEnergy?: number;
  }
}

interface PlayCountResponse {
  song_id: number;
  play_count: number;
}

function recordQualifiedPlay(songId: number, ownerToken: string | null) {
  api<PlayCountResponse>(`/songs/${songId}/play`, {
    method: "POST",
    noAuth: true,
  })
    .then(({ play_count }) => {
      usePlayerStore.getState()._setPlayCount(songId, play_count);
    })
    .catch(() => {
      /* Playback must continue even if analytics fail. */
    });

  if (ownerToken) {
    api("/history", {
      method: "POST",
      body: { song_id: songId },
      authToken: ownerToken,
    }).catch(() => {
      /* History failure must not interrupt playback. */
    });
  }
}

/**
 * Invisible audio engine mounted once in the root layout.
 * Synchronises dual HTML5 <audio> elements with the Zustand playerStore
 * to provide a seamless 7-second crossfade transition between songs.
 */
export default function AudioEngine() {
  const audioARef = useRef<HTMLAudioElement | null>(null);
  const audioBRef = useRef<HTMLAudioElement | null>(null);
  const activePlayerRef = useRef<"A" | "B">("A");

  const prevSongIdRef = useRef<number | null>(null);
  const isSeekingRef = useRef(false);
  const qualificationRef = useRef(
    startListeningQualification(null, useAuthStore.getState().token),
  );
  const listeningTimerRef = useRef<number | null>(null);

  const crossfadeStateRef = useRef({
    active: false,
    oldAudio: null as HTMLAudioElement | null,
    newAudio: null as HTMLAudioElement | null,
    startTime: 0,
    duration: 0,
    reqId: 0,
  });

  const isNaturalTransitionRef = useRef(false);
  const hasTriggeredNextRef = useRef(false);

  // Web Audio API refs
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const gainARef = useRef<GainNode | null>(null);
  const gainBRef = useRef<GainNode | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);

  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const volume = usePlayerStore((s) => s.volume);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const next = usePlayerStore((s) => s.next);
  const _setCurrentTime = usePlayerStore((s) => s._setCurrentTime);
  const _setDuration = usePlayerStore((s) => s._setDuration);
  const _setIsPlaying = usePlayerStore((s) => s._setIsPlaying);

  // Reset the qualification window synchronously when auth identity changes.
  // Any eventual history request remains pinned to the identity that listened.
  useEffect(() => useAuthStore.subscribe((state, previous) => {
    if (state.token !== previous.token) {
      qualificationRef.current = switchListeningIdentity(
        qualificationRef.current,
        state.token,
      );
    }
  }), []);

  // 1. Initialize A/B Players & AudioContext
  useEffect(() => {
    const audioA = new Audio();
    const audioB = new Audio();
    audioA.preload = "auto";
    audioB.preload = "auto";
    audioA.crossOrigin = "anonymous";
    audioB.crossOrigin = "anonymous";
    // We strictly leave the HTML element volume at 1.0; we use Web Audio GainNodes instead.
    audioA.volume = 1.0;
    audioB.volume = 1.0;
    audioARef.current = audioA;
    audioBRef.current = audioB;

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      const ctx = new AudioContextClass();
      audioCtxRef.current = ctx;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.45;
      analyser.minDecibels = -85;
      analyser.maxDecibels = -20;
      analyserRef.current = analyser;

      const gainA = ctx.createGain();
      const gainB = ctx.createGain();
      const masterGain = ctx.createGain();
      gainARef.current = gainA;
      gainBRef.current = gainB;
      masterGainRef.current = masterGain;

      // Routing: audio -> crossfadeGain -> analyser -> masterGain -> destination
      // This ensures the visualizer sees the crossfade, but ignores the master volume slider.
      const srcA = ctx.createMediaElementSource(audioA);
      const srcB = ctx.createMediaElementSource(audioB);
      srcA.connect(gainA);
      srcB.connect(gainB);

      gainA.connect(analyser);
      gainB.connect(analyser);

      analyser.connect(masterGain);
      masterGain.connect(ctx.destination);

      // Initial gain values
      gainA.gain.value = 1.0;
      gainB.gain.value = 1.0;
      masterGain.gain.value = usePlayerStore.getState().volume;
    }

    let reqId: number;
    const dataArray = analyserRef.current
      ? new Uint8Array(analyserRef.current.frequencyBinCount)
      : new Uint8Array();
    const beatDetector = new BassBeatDetector();

    const analyzeLoop = () => {
      const playerState = usePlayerStore.getState();
      const shouldAnalyze = playerState.isBeatVisualizerEnabled
        && playerState.isPlaying
        && playerState.volume > 0.001;

      if (shouldAnalyze && analyserRef.current && audioCtxRef.current) {
        analyserRef.current.getByteFrequencyData(dataArray);
        const bassEnergy = getBassEnergy(
          dataArray,
          audioCtxRef.current.sampleRate,
          analyserRef.current.fftSize,
        );
        window.__beatEnergy = beatDetector.update(bassEnergy, performance.now());
      } else {
        beatDetector.reset();
        window.__beatEnergy = 0;
      }
      reqId = requestAnimationFrame(analyzeLoop);
    };
    reqId = requestAnimationFrame(analyzeLoop);

    const crossfadeState = crossfadeStateRef.current;

    return () => {
      cancelAnimationFrame(reqId);
      if (listeningTimerRef.current !== null) {
        window.clearInterval(listeningTimerRef.current);
      }
      if (crossfadeState.active) {
        cancelAnimationFrame(crossfadeState.reqId);
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close();
      }
      audioA.pause();
      audioA.src = "";
      audioB.pause();
      audioB.src = "";
    };
  }, []);

  // 2. Track Change & Crossfade Logic
  useEffect(() => {
    const audioA = audioARef.current;
    const audioB = audioBRef.current;
    if (!audioA || !audioB) return;

    if (!currentSong) {
      audioA.pause();
      audioA.src = "";
      audioB.pause();
      audioB.src = "";
      prevSongIdRef.current = null;
      return;
    }

    if (currentSong.id !== prevSongIdRef.current) {
      hasTriggeredNextRef.current = false;

      const newActive = activePlayerRef.current === "A" ? "B" : "A";
      const newAudio = newActive === "A" ? audioA : audioB;
      const oldAudio = newActive === "A" ? audioB : audioA;

      const newGain = newActive === "A" ? gainARef.current : gainBRef.current;
      const oldGain = newActive === "A" ? gainBRef.current : gainARef.current;

      activePlayerRef.current = newActive;
      prevSongIdRef.current = currentSong.id;

      newAudio.src = currentSong.stream_url;
      newAudio.load();

      // Reset Analytics
      if (listeningTimerRef.current !== null) {
        window.clearInterval(listeningTimerRef.current);
        listeningTimerRef.current = null;
      }
      qualificationRef.current = startListeningQualification(
        currentSong.id,
        useAuthStore.getState().token,
      );

      const cfState = crossfadeStateRef.current;
      if (cfState.active) {
        cancelAnimationFrame(cfState.reqId);
        cfState.active = false;
        // Instantly finish previous fade if we rapidly skip again
        if (cfState.oldAudio) {
          cfState.oldAudio.pause();
          cfState.oldAudio.src = "";
        }
      }

      const storeState = usePlayerStore.getState();
      const wasOldPlaying = !oldAudio.paused && oldAudio.src !== "";

      if (wasOldPlaying && storeState.isPlaying) {
        // Crossfade
        const duration = isNaturalTransitionRef.current ? 10000 : 500;
        isNaturalTransitionRef.current = false;

        cfState.active = true;
        cfState.oldAudio = oldAudio;
        cfState.newAudio = newAudio;
        cfState.startTime = performance.now();
        cfState.duration = duration;

        if (newGain) newGain.gain.value = 0;
        newAudio.play().catch(() => _setIsPlaying(false));

        const loop = (time: number) => {
          if (!cfState.active) return;
          const elapsed = time - cfState.startTime;
          let progress = elapsed / cfState.duration;

          if (progress >= 1) {
            progress = 1;
            cfState.active = false;
            oldAudio.pause();
            oldAudio.src = "";
            if (newGain) newGain.gain.value = 1.0;
          } else {
            // Equal Power Crossfade formula
            const gainOldVal = Math.cos(progress * 0.5 * Math.PI);
            const gainNewVal = Math.cos((1.0 - progress) * 0.5 * Math.PI);

            if (oldGain) oldGain.gain.value = Math.max(0, Math.min(1, gainOldVal));
            if (newGain) newGain.gain.value = Math.max(0, Math.min(1, gainNewVal));
            cfState.reqId = requestAnimationFrame(loop);
          }
        };
        cfState.reqId = requestAnimationFrame(loop);
      } else {
        // Direct switch
        oldAudio.pause();
        oldAudio.src = "";
        if (newGain) newGain.gain.value = 1.0;
        if (storeState.isPlaying) {
          newAudio.play().catch(() => _setIsPlaying(false));
        }
      }
    }
  }, [currentSong, _setIsPlaying]);

  // 3. Play / Pause Sync
  useEffect(() => {
    const activeAudio = activePlayerRef.current === "A" ? audioARef.current : audioBRef.current;
    if (!activeAudio || !currentSong) return;

    const cfState = crossfadeStateRef.current;

    if (isPlaying) {
      if (audioCtxRef.current && audioCtxRef.current.state === "suspended") {
        audioCtxRef.current.resume();
      }
      if (cfState.active && cfState.oldAudio) {
        cfState.oldAudio.play().catch(() => { });
      }
      activeAudio.play().catch(() => _setIsPlaying(false));
    } else {
      if (cfState.active && cfState.oldAudio) {
        cfState.oldAudio.pause();
      }
      activeAudio.pause();
    }
  }, [isPlaying, currentSong, _setIsPlaying]);

  // 4. Volume Sync (Master Volume Node)
  useEffect(() => {
    // We now use a dedicated Master GainNode to control the global volume.
    // This allows the AnalyserNode (and visualizer) to read the full volume audio data
    // BEFORE the master volume reduces it to silence, separating the two entirely!
    if (masterGainRef.current) {
      const ctx = audioCtxRef.current;
      if (ctx && ctx.state !== "closed") {
        // Smoothly ramp volume to avoid clicks when dragging slider fast
        masterGainRef.current.gain.setTargetAtTime(volume, ctx.currentTime, 0.05);
      } else {
        masterGainRef.current.gain.value = volume;
      }
    }
  }, [volume]);

  // 5. Seek Sync
  useEffect(() => {
    const activeAudio = activePlayerRef.current === "A" ? audioARef.current : audioBRef.current;
    if (!activeAudio || !currentSong) return;

    if (Math.abs(activeAudio.currentTime - currentTime) > 0.5) {
      isSeekingRef.current = true;

      // Cancel crossfade if user seeks to immediately focus on the new song
      if (crossfadeStateRef.current.active) {
        crossfadeStateRef.current.active = false;
        if (crossfadeStateRef.current.oldAudio) {
          crossfadeStateRef.current.oldAudio.pause();
          crossfadeStateRef.current.oldAudio.src = "";
        }
        const activeGain = activePlayerRef.current === "A" ? gainARef.current : gainBRef.current;
        if (activeGain) activeGain.gain.value = 1.0;
      }

      activeAudio.currentTime = currentTime;

      // Re-enable natural crossfade if user seeks backwards significantly
      if (activeAudio.duration && activeAudio.duration - currentTime > 10.0) {
        hasTriggeredNextRef.current = false;
      }

      setTimeout(() => {
        isSeekingRef.current = false;
      }, 100);
    }
  }, [currentTime, currentSong]);

  // 6. Audio Events & Analytics
  useEffect(() => {
    const onTimeUpdate = (e: Event) => {
      const audio = e.target as HTMLAudioElement;
      const activeAudio = activePlayerRef.current === "A" ? audioARef.current : audioBRef.current;

      if (audio !== activeAudio) return;

      if (!isSeekingRef.current) {
        _setCurrentTime(audio.currentTime);
      }

      // Trigger crossfade (default 10s based on user changes)
      if (audio.duration && audio.duration - audio.currentTime <= 10.0) {
        if (!hasTriggeredNextRef.current && !crossfadeStateRef.current.active) {
          hasTriggeredNextRef.current = true;
          isNaturalTransitionRef.current = true;
          next();
        }
      }
    };

    const onDurationChange = (e: Event) => {
      const audio = e.target as HTMLAudioElement;
      const activeAudio = activePlayerRef.current === "A" ? audioARef.current : audioBRef.current;
      if (audio !== activeAudio) return;
      if (audio.duration && isFinite(audio.duration)) {
        _setDuration(audio.duration);
      }
    };

    const onEnded = (e: Event) => {
      const audio = e.target as HTMLAudioElement;
      const activeAudio = activePlayerRef.current === "A" ? audioARef.current : audioBRef.current;
      if (audio !== activeAudio) return;

      if (!hasTriggeredNextRef.current) {
        hasTriggeredNextRef.current = true;
        isNaturalTransitionRef.current = false;
        next();
      }
    };

    const onPlay = (e: Event) => {
      const audio = e.target as HTMLAudioElement;
      const activeAudio = activePlayerRef.current === "A" ? audioARef.current : audioBRef.current;
      if (audio !== activeAudio) return;

      _setIsPlaying(true);
      if (listeningTimerRef.current !== null) return;
      listeningTimerRef.current = window.setInterval(() => {
        if (audio.paused || audio.ended) return;
        const song = usePlayerStore.getState().currentSong;
        if (!song) return;

        const duration = Number.isFinite(audio.duration) ? audio.duration : song.duration;
        const threshold = Math.max(1, Math.min(10, duration / 2));
        const advanced = advanceListeningQualification(
          qualificationRef.current,
          song.id,
          threshold,
        );
        qualificationRef.current = advanced.state;
        if (advanced.qualified) {
          recordQualifiedPlay(song.id, advanced.state.ownerToken);
        }
      }, 1000);
    };

    const onPause = (e: Event) => {
      const audio = e.target as HTMLAudioElement;
      const activeAudio = activePlayerRef.current === "A" ? audioARef.current : audioBRef.current;
      if (audio !== activeAudio) return;

      _setIsPlaying(false);
      if (listeningTimerRef.current !== null) {
        window.clearInterval(listeningTimerRef.current);
        listeningTimerRef.current = null;
      }
    };

    const audios = [audioARef.current, audioBRef.current];
    audios.forEach((audio) => {
      if (audio) {
        audio.addEventListener("timeupdate", onTimeUpdate);
        audio.addEventListener("durationchange", onDurationChange);
        audio.addEventListener("ended", onEnded);
        audio.addEventListener("play", onPlay);
        audio.addEventListener("pause", onPause);
      }
    });

    return () => {
      audios.forEach((audio) => {
        if (audio) {
          audio.removeEventListener("timeupdate", onTimeUpdate);
          audio.removeEventListener("durationchange", onDurationChange);
          audio.removeEventListener("ended", onEnded);
          audio.removeEventListener("play", onPlay);
          audio.removeEventListener("pause", onPause);
        }
      });
    };
  }, [next, _setCurrentTime, _setDuration, _setIsPlaying]);

  return null;
}
