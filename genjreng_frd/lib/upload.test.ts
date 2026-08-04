import assert from "node:assert/strict";
import test from "node:test";
import { API_BASE_URL, ApiError } from "./api.ts";
import {
  parseUploadEnvelope,
  progressSnapshot,
  uploadFormData,
  UploadCanceledError,
} from "./upload.ts";

type FakeListener = (event: unknown) => void;

class FakeEventTarget {
  private listeners = new Map<string, Set<FakeListener>>();

  addEventListener(type: string, listener: FakeListener) {
    const listeners = this.listeners.get(type) ?? new Set<FakeListener>();
    listeners.add(listener);
    this.listeners.set(type, listeners);
  }

  removeEventListener(type: string, listener: FakeListener) {
    this.listeners.get(type)?.delete(listener);
  }

  dispatch(type: string, event: unknown = {}) {
    for (const listener of this.listeners.get(type) ?? []) listener(event);
  }
}

class FakeXMLHttpRequest {
  static readonly DONE = 4;
  static instances: FakeXMLHttpRequest[] = [];

  readonly upload = new FakeEventTarget();
  readonly events = new FakeEventTarget();
  readonly headers = new Map<string, string>();
  readyState = 0;
  responseText = "";
  status = 0;
  timeout = 0;
  abortCalls = 0;
  method = "";
  url = "";

  constructor() {
    FakeXMLHttpRequest.instances.push(this);
  }

  addEventListener(type: string, listener: FakeListener) {
    this.events.addEventListener(type, listener);
  }

  removeEventListener(type: string, listener: FakeListener) {
    this.events.removeEventListener(type, listener);
  }

  open(method: string, url: string) {
    this.method = method;
    this.url = url;
    this.readyState = 1;
  }

  setRequestHeader(name: string, value: string) {
    this.headers.set(name, value);
  }

  send() {
    this.readyState = 2;
  }

  abort() {
    this.abortCalls += 1;
    this.readyState = FakeXMLHttpRequest.DONE;
    this.events.dispatch("abort");
  }

  respond(status: number, body: string) {
    this.status = status;
    this.responseText = body;
    this.readyState = FakeXMLHttpRequest.DONE;
    this.events.dispatch("load");
  }
}

async function withFakeXMLHttpRequest(run: () => Promise<void>) {
  const original = Object.getOwnPropertyDescriptor(globalThis, "XMLHttpRequest");
  FakeXMLHttpRequest.instances = [];
  Object.defineProperty(globalThis, "XMLHttpRequest", {
    configurable: true,
    value: FakeXMLHttpRequest,
  });

  try {
    await run();
  } finally {
    if (original) Object.defineProperty(globalThis, "XMLHttpRequest", original);
    else Reflect.deleteProperty(globalThis, "XMLHttpRequest");
  }
}

test("parseUploadEnvelope mengembalikan data sukses", () => {
  assert.deepEqual(
    parseUploadEnvelope<{ id: number }>(JSON.stringify({ success: true, message: "ok", data: { id: 3 } }), 201),
    { id: 3 },
  );
});

test("parseUploadEnvelope memakai ApiError yang sama dengan fetch wrapper", () => {
  assert.throws(
    () => parseUploadEnvelope(JSON.stringify({ success: false, message: "Validasi gagal.", errors: { title: ["Wajib."] } }), 422),
    (error) => error instanceof ApiError && error.status === 422 && error.errors.title[0] === "Wajib.",
  );
});

test("respons non JSON 413 diberi pesan ukuran yang ramah", () => {
  assert.throws(
    () => parseUploadEnvelope("Request Entity Too Large", 413),
    (error) => error instanceof ApiError && error.status === 413 && /batas upload/.test(error.message),
  );
});

test("respons JSON yang bukan envelope tetap menjadi ApiError", () => {
  assert.throws(
    () => parseUploadEnvelope("null", 200),
    (error) => error instanceof ApiError && error.status === 500,
  );
  assert.throws(
    () => parseUploadEnvelope(JSON.stringify({ success: true, message: "ok" }), 200),
    (error) => error instanceof ApiError && error.status === 500,
  );
  assert.throws(
    () => parseUploadEnvelope(JSON.stringify({ success: false, message: "gagal" }), 200),
    (error) => error instanceof ApiError && error.status === 400,
  );
});

test("progressSnapshot menangani total yang diketahui dan tidak diketahui", () => {
  assert.deepEqual(progressSnapshot(50, 100), { loaded: 50, total: 100, percent: 50 });
  assert.deepEqual(progressSnapshot(50, 0), { loaded: 50, total: 0, percent: null });
  assert.deepEqual(progressSnapshot(Number.NaN, Number.POSITIVE_INFINITY), { loaded: 0, total: 0, percent: null });
});

test("upload XHR membentuk request dan berhenti menerima event setelah sukses", async () => {
  await withFakeXMLHttpRequest(async () => {
    const progress: number[] = [];
    const task = uploadFormData<{ id: number }>("/studio/songs", new FormData(), {
      method: "POST",
      timeoutMs: 12_345.9,
      onProgress: (snapshot) => progress.push(snapshot.percent ?? -1),
    });
    const xhr = FakeXMLHttpRequest.instances[0];

    assert.equal(xhr.method, "POST");
    assert.equal(xhr.url, `${API_BASE_URL.replace(/\/+$/, "")}/studio/songs`);
    assert.equal(xhr.headers.get("Accept"), "application/json");
    assert.equal(xhr.timeout, 12_345);

    xhr.upload.dispatch("progress", { loaded: 5, total: 10, lengthComputable: true });
    xhr.respond(201, JSON.stringify({ success: true, message: "ok", data: { id: 9 } }));
    assert.deepEqual(await task.promise, { id: 9 });
    assert.deepEqual(progress, [50]);

    xhr.upload.dispatch("progress", { loaded: 10, total: 10, lengthComputable: true });
    task.cancel();
    assert.deepEqual(progress, [50]);
    assert.equal(xhr.abortCalls, 0);
  });
});

test("cancel XHR idempoten dan menang terhadap respons yang terlambat", async () => {
  await withFakeXMLHttpRequest(async () => {
    const task = uploadFormData("studio/songs", new FormData());
    const xhr = FakeXMLHttpRequest.instances[0];

    task.cancel();
    task.cancel();
    await assert.rejects(task.promise, (error) => error instanceof UploadCanceledError);
    assert.equal(xhr.abortCalls, 1);

    xhr.respond(201, JSON.stringify({ success: true, message: "ok", data: { id: 9 } }));
    assert.equal(xhr.abortCalls, 1);
  });
});

test("cancel tetap menang ketika request DONE tetapi event load belum diproses", async () => {
  await withFakeXMLHttpRequest(async () => {
    const task = uploadFormData("studio/songs", new FormData());
    const xhr = FakeXMLHttpRequest.instances[0];
    xhr.readyState = FakeXMLHttpRequest.DONE;

    task.cancel();
    xhr.respond(201, JSON.stringify({ success: true, message: "ok", data: { id: 10 } }));

    await assert.rejects(task.promise, (error) => error instanceof UploadCanceledError);
    assert.equal(xhr.abortCalls, 1);
  });
});
