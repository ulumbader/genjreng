"use client";

import { useEffect } from "react";
import Sidebar from "@/components/Sidebar";
import BottomTabBar from "@/components/BottomTabBar";
import PlayerBar from "@/components/PlayerBar";
import AudioEngine from "@/components/AudioEngine";
import { useAuthStore } from "@/store/authStore";
import { useLikedStore } from "@/store/likedStore";
import { usePlayerStore } from "@/store/playerStore";
import type { ReactNode } from "react";

/**
 * Client-side layout shell that orchestrates the responsive structure:
 *
 * Desktop (≥1024px):
 *   Sidebar (fixed left 240px, stops above player) + Content (scrollable, padded) + PlayerBar (fixed bottom, height 80px)
 *
 * Mobile/Tablet (<1024px):
 *   Content (full width) + MiniPlayer (fixed bottom 56px) + BottomTabBar (fixed bottom 64px)
 *
 * AudioEngine is mounted once here for global audio playback.
 *
 * Liked songs are hydrated once here whenever a token is present, and
 * reset on logout, so every LikeButton reads from a single source of truth.
 *
 * Ref: AGENTS.md §5.4
 */
export default function AppShell({ children }: { children: ReactNode }) {
  const token = useAuthStore((s) => s.token);
  const hydrate = useLikedStore((s) => s.hydrate);
  const reset = useLikedStore((s) => s.reset);
  const releasePrivateQueue = usePlayerStore((s) => s.releasePrivateQueue);

  useEffect(() => {
    reset();
    if (token) void hydrate(token);
    return () => reset();
  }, [token, hydrate, reset]);

  useEffect(() => {
    releasePrivateQueue(token);
  }, [releasePrivateQueue, token]);

  return (
    <>
      <AudioEngine />
      <Sidebar />
      <BottomTabBar />
      <PlayerBar />

      {/* Main content area */}
      <main
        className="flex-1
                   lg:ml-60
                   pb-32 lg:pb-24
                   px-4 md:px-6 lg:px-8
                   pt-4 md:pt-6"
      >
        {children}
      </main>
    </>
  );
}
