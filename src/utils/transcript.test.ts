import test from "node:test";
import assert from "node:assert/strict";
import {
  appendTranscriptChunk,
  filterTranscriptEntries,
  finalizeStreamingEntries,
  formatElapsedTime,
  formatSystemUptime,
  formatTranscriptExport,
} from "./transcript";

test("appendTranscriptChunk merges consecutive streaming chunks for same speaker", () => {
  let log = appendTranscriptChunk([], "user", "こんにちは、", false, 1000);
  log = appendTranscriptChunk(log, "user", "今日の天気は？", true, 1050);

  assert.equal(log.length, 1);
  assert.equal(log[0].role, "user");
  assert.equal(log[0].text, "こんにちは、今日の天気は？");
  assert.equal(log[0].isStreaming, false);
});

test("appendTranscriptChunk starts a new entry when speaker switches and finalizes previous", () => {
  let log = appendTranscriptChunk([], "user", "画面見えますか？", false, 1000);
  log = appendTranscriptChunk(log, "model", "はい、よく見えています。", false, 2000);

  assert.equal(log.length, 2);
  assert.equal(log[0].isStreaming, false);
  assert.equal(log[1].role, "model");
  assert.equal(log[1].isStreaming, true);

  log = finalizeStreamingEntries(log);
  assert.equal(log[1].isStreaming, false);
});

test("filterTranscriptEntries filters by all, user, and model", () => {
  let log = appendTranscriptChunk([], "user", "質問1", true, 1000);
  log = appendTranscriptChunk(log, "model", "回答1", true, 2000);
  log = appendTranscriptChunk(log, "user", "質問2", true, 3000);

  assert.equal(filterTranscriptEntries(log, "all").length, 3);
  assert.equal(filterTranscriptEntries(log, "user").length, 2);
  assert.equal(filterTranscriptEntries(log, "model").length, 1);
});

test("formatElapsedTime pads minutes and seconds cleanly", () => {
  assert.equal(formatElapsedTime(0), "00:00");
  assert.equal(formatElapsedTime(7), "00:07");
  assert.equal(formatElapsedTime(65), "01:05");
  assert.equal(formatElapsedTime(3661), "61:01");
  assert.equal(formatElapsedTime(-10), "00:00");
});

test("formatSystemUptime pads hours, minutes, and seconds cleanly", () => {
  assert.equal(formatSystemUptime(0), "00:00:00");
  assert.equal(formatSystemUptime(65), "00:01:05");
  assert.equal(formatSystemUptime(3661), "01:01:01");
  assert.equal(formatSystemUptime(-5), "00:00:00");
});

test("formatTranscriptExport formats speaker names and timestamps", () => {
  let log = appendTranscriptChunk([], "user", "テスト発話", true, new Date(2026, 0, 1, 9, 5, 3).getTime());
  log = appendTranscriptChunk(log, "model", "応答です", true, new Date(2026, 0, 1, 9, 5, 8).getTime());

  const exported = formatTranscriptExport(log);
  assert.equal(exported, "[09:05:03] あなた: テスト発話\n[09:05:08] Gemini: 応答です");
});
