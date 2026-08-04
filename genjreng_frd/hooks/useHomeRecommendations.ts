"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { api, ApiError } from "@/lib/api";
import {
  isRecommendationIdentityCurrent,
  normalizeRecommendationSections,
  parseHomeRecommendation,
} from "@/lib/recommendations";
import { useAuthStore } from "@/store/authStore";
import type {
  HomeRecommendationData,
  RecommendationFailureKind,
  RecommendationIdentity,
} from "@/types/recommendation";

type SettledRequest =
  | {
      identityKey: string;
      status: "success";
      data: HomeRecommendationData;
      failure: null;
    }
  | {
      identityKey: string;
      status: "error";
      data: null;
      failure: RecommendationFailureKind;
    };

const RECOMMENDATION_TIMEOUT_MS = 15_000;
const subscribeToClient = () => () => undefined;
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export type HomeRecommendationStatus =
  | "hydrating"
  | "guest"
  | "loading"
  | "success"
  | "error";

export interface UseHomeRecommendationsResult {
  status: HomeRecommendationStatus;
  data: HomeRecommendationData | null;
  failure: RecommendationFailureKind | null;
  isAuthenticated: boolean;
  retry: () => void;
}

function identityKey(identity: RecommendationIdentity): string {
  return `${identity.userId}\u0000${identity.token}`;
}

function currentAuthIdentity(): RecommendationIdentity | null {
  const { token, user } = useAuthStore.getState();
  return token && user ? { userId: user.id, token } : null;
}

function failureKind(error: unknown): RecommendationFailureKind {
  if (error instanceof ApiError) {
    if (error.status === 429) return "rate_limit";
    return "server";
  }

  return "network";
}

/**
 * Loads private recommendations only after the persisted auth identity is
 * known. Every request is pinned to the captured token, abortable, and guarded
 * again before its response can enter state.
 */
export function useHomeRecommendations(): UseHomeRecommendationsResult {
  const isClient = useSyncExternalStore(
    subscribeToClient,
    getClientSnapshot,
    getServerSnapshot,
  );
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const userId = user?.id;
  const hasHydrated = useAuthStore((state) => state.hasHydrated);
  const clearSession = useAuthStore((state) => state.clearSession);
  const [settled, setSettled] = useState<SettledRequest | null>(null);
  const [attempt, setAttempt] = useState(0);

  const identity = useMemo<RecommendationIdentity | null>(
    () => (token && userId ? { userId, token } : null),
    [token, userId],
  );
  const activeIdentityKey = identity ? identityKey(identity) : null;

  // A persisted token without its user cannot be identity-guarded safely.
  useEffect(() => {
    if (isClient && hasHydrated && token && !user) clearSession();
  }, [clearSession, hasHydrated, isClient, token, user]);

  // Remove the previous account payload from memory whenever identity changes.
  // Rendering already keys by identity, so it is hidden even before this task.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSettled((current) => (
        current?.identityKey === activeIdentityKey ? current : null
      ));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [activeIdentityKey]);

  useEffect(() => {
    if (!isClient || !hasHydrated || !identity || !activeIdentityKey) return;

    const controller = new AbortController();
    const startedIdentity = identity;
    const startedIdentityKey = activeIdentityKey;
    let timedOut = false;
    let requestTimeout: number | null = null;

    async function load() {
      requestTimeout = window.setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, RECOMMENDATION_TIMEOUT_MS);

      try {
        const raw = await api<unknown>("/recommendations/home", {
          authToken: startedIdentity.token,
          signal: controller.signal,
        });

        const identityIsCurrent = isRecommendationIdentityCurrent(
          startedIdentity,
          currentAuthIdentity(),
        );
        if (timedOut && identityIsCurrent) {
          setSettled({
            identityKey: startedIdentityKey,
            status: "error",
            data: null,
            failure: "network",
          });
          return;
        }
        if (controller.signal.aborted || !identityIsCurrent) {
          return;
        }

        const parsed = parseHomeRecommendation(raw);
        if (!parsed) {
          setSettled({
            identityKey: startedIdentityKey,
            status: "error",
            data: null,
            failure: "malformed",
          });
          return;
        }

        setSettled({
          identityKey: startedIdentityKey,
          status: "success",
          data: {
            ...parsed,
            sections: normalizeRecommendationSections(parsed.sections),
          },
          failure: null,
        });
      } catch (error) {
        const identityIsCurrent = isRecommendationIdentityCurrent(
          startedIdentity,
          currentAuthIdentity(),
        );
        if (timedOut && identityIsCurrent) {
          setSettled({
            identityKey: startedIdentityKey,
            status: "error",
            data: null,
            failure: "network",
          });
          return;
        }
        if (
          controller.signal.aborted
          || (error instanceof DOMException && error.name === "AbortError")
          || !identityIsCurrent
        ) {
          return;
        }

        if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
          clearSession();
          return;
        }

        setSettled({
          identityKey: startedIdentityKey,
          status: "error",
          data: null,
          failure: failureKind(error),
        });
      } finally {
        if (requestTimeout !== null) window.clearTimeout(requestTimeout);
      }
    }

    // Deferring one task lets React Strict Mode discard its development-only
    // probe effect before any duplicate network request is started.
    const timer = window.setTimeout(() => void load(), 0);
    return () => {
      window.clearTimeout(timer);
      if (requestTimeout !== null) window.clearTimeout(requestTimeout);
      controller.abort();
    };
  }, [activeIdentityKey, attempt, clearSession, hasHydrated, identity, isClient]);

  const retry = useCallback(() => {
    if (!activeIdentityKey) return;
    setSettled(null);
    setAttempt((value) => value + 1);
  }, [activeIdentityKey]);

  if (!isClient || !hasHydrated || (token !== null && user === null)) {
    return {
      status: "hydrating",
      data: null,
      failure: null,
      isAuthenticated: false,
      retry,
    };
  }

  if (!identity || !activeIdentityKey) {
    return {
      status: "guest",
      data: null,
      failure: null,
      isAuthenticated: false,
      retry,
    };
  }

  if (!settled || settled.identityKey !== activeIdentityKey) {
    return {
      status: "loading",
      data: null,
      failure: null,
      isAuthenticated: true,
      retry,
    };
  }

  return {
    status: settled.status,
    data: settled.data,
    failure: settled.failure,
    isAuthenticated: true,
    retry,
  };
}
