import assert from "node:assert/strict";
import test from "node:test";
import { api, getStoredToken, registerAuthTokenProvider } from "./api.ts";

test("token runtime mengalahkan localStorage yang stale", () => {
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      localStorage: {
        getItem: () => JSON.stringify({ state: { token: "token-stale" } }),
      },
    },
  });
  registerAuthTokenProvider(() => "token-runtime");

  try {
    assert.equal(getStoredToken(), "token-runtime");
  } finally {
    if (originalWindow) {
      Object.defineProperty(globalThis, "window", originalWindow);
    } else {
      Reflect.deleteProperty(globalThis, "window");
    }
  }
});

test("api meneruskan AbortSignal dan bearer token yang dicapture", async () => {
  const originalFetch = globalThis.fetch;
  const controller = new AbortController();

  globalThis.fetch = async (_input, init) => {
    assert.equal(init?.signal, controller.signal);
    assert.equal(new Headers(init?.headers).get("Authorization"), "Bearer token-captured");
    return new Response(JSON.stringify({
      success: true,
      message: "OK",
      data: { id: 1 },
    }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };

  try {
    assert.deepEqual(await api<{ id: number }>("/test", {
      authToken: "token-captured",
      signal: controller.signal,
    }), { id: 1 });
  } finally {
    globalThis.fetch = originalFetch;
  }
});
