import assert from "node:assert/strict";
import test from "node:test";
import type { UploadQueueItem } from "../types/upload.ts";
import { nextQueuedIds, reorderUploadQueue, retryFailed } from "./uploadQueue.ts";

function item(id: string, status: UploadQueueItem["status"]): UploadQueueItem {
  return {
    id,
    file: { size: 10 } as File,
    title: id,
    duration: 10,
    status,
    progress: { loaded: 0, total: 10, percent: 0 },
    error: status === "failed" ? "gagal" : null,
  };
}

test("scheduler tidak melewati dua upload aktif", () => {
  assert.deepEqual(nextQueuedIds([item("a", "uploading"), item("b", "queued"), item("c", "queued")]), ["b"]);
  assert.deepEqual(nextQueuedIds([item("a", "uploading"), item("b", "uploading"), item("c", "queued")]), []);
});

test("retry hanya mengantrekan ulang item gagal", () => {
  const result = retryFailed([item("ok", "success"), item("bad", "failed")]);
  assert.equal(result[0].status, "success");
  assert.equal(result[1].status, "queued");
  assert.equal(result[1].error, null);
});

test("retry canceled kembali antre dan kegagalan metadata dibaca ulang", () => {
  const canceled = item("cancel", "canceled");
  const metadata = { ...item("meta", "failed"), duration: null };
  const result = retryFailed([canceled, metadata]);

  assert.equal(result[0].status, "queued");
  assert.equal(result[1].status, "reading");
  assert.equal(result[1].error, null);
});

test("scheduler menolak item dengan error validasi atau metadata belum siap", () => {
  const invalidCover = {
    ...item("cover", "queued"),
    validationErrors: { cover: "Cover maksimal 2 MB." },
  };
  const reading = { ...item("metadata", "queued"), duration: null };
  const valid = item("valid", "queued");

  assert.deepEqual(nextQueuedIds([invalidCover, reading, valid]), ["valid"]);
});

test("retry tidak langsung mengantrekan file yang masih invalid", () => {
  const invalidCover = {
    ...item("cover", "failed"),
    validationErrors: { cover: "Cover maksimal 2 MB." },
  };

  const [result] = retryFailed([invalidCover]);
  assert.equal(result.status, "ready");
  assert.equal(result.validationErrors?.cover, "Cover maksimal 2 MB.");
});

test("reorder dikunci selama ada upload aktif", () => {
  const active = [item("a", "uploading"), item("b", "queued")];
  assert.deepEqual(reorderUploadQueue(active, 0, 1).map(({ id }) => id), ["a", "b"]);
  const idle = [item("a", "ready"), item("b", "ready")];
  assert.deepEqual(reorderUploadQueue(idle, 0, 1).map(({ id }) => id), ["b", "a"]);
  const queued = [item("a", "queued"), item("b", "ready")];
  assert.deepEqual(reorderUploadQueue(queued, 0, 1).map(({ id }) => id), ["a", "b"]);
});
