import { randomBytes, createHash } from "node:crypto";
import { normalizeSave } from "../web/progress.mjs";
const digest = (value) => createHash("sha256").update(value).digest("hex");
export function initializeCloud(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY,player TEXT NOT NULL REFERENCES players(id));
CREATE TABLE IF NOT EXISTS recovery_codes(code_hash TEXT PRIMARY KEY,player TEXT UNIQUE NOT NULL REFERENCES players(id));
CREATE TABLE IF NOT EXISTS saves(player TEXT PRIMARY KEY REFERENCES players(id),revision INTEGER NOT NULL,payload TEXT NOT NULL,updated_at TEXT NOT NULL);`);
}
export function recoverPlayer(db, input) {
  const code =
    typeof input.code === "string"
      ? input.code.replace(/[ -]/g, "").toUpperCase()
      : "";
  if (!/^[A-F0-9]{32}$/.test(code)) return null;
  const player = db
    .prepare(
      "SELECT p.id,p.name,p.avatar,p.frame FROM recovery_codes r JOIN players p ON p.id=r.player WHERE r.code_hash=?",
    )
    .get(digest(code));
  if (!player) return null;
  const token = randomBytes(32).toString("hex");
  db.prepare("INSERT INTO sessions VALUES (?,?)").run(digest(token), player.id);
  return { ...player, token };
}
export function newRecoveryCode(db, player) {
  const code = randomBytes(16).toString("hex").toUpperCase();
  db.prepare(
    "INSERT INTO recovery_codes VALUES (?,?) ON CONFLICT(player) DO UPDATE SET code_hash=excluded.code_hash",
  ).run(digest(code), player.id);
  return { code: code.match(/.{4}/g).join("-") };
}
export function readCloud(db, player) {
  const record = db
    .prepare("SELECT revision,payload,updated_at FROM saves WHERE player=?")
    .get(player.id);
  return record
    ? {
        revision: record.revision,
        updatedAt: record.updated_at,
        save: JSON.parse(record.payload),
      }
    : null;
}
export function writeCloud(db, player, input) {
  if (!Number.isInteger(input.revision) || input.revision < 0)
    return { status: 400, error: "INVALID_REVISION" };
  let result;
  try {
    result = normalizeSave(input.save);
  } catch {
    return { status: 422, error: "INVALID_SAVE" };
  }
  if (result.discardedGame) return { status: 422, error: "INVALID_GAME" };
  // 访客凭证根本不属于游戏存档。成绩队列按设备单独补传，不随云恢复重复投递。
  result.data.outbox = [];
  const payload = JSON.stringify(result.data);
  if (Buffer.byteLength(payload) > 3000000)
    return { status: 413, error: "SAVE_TOO_LARGE" };
  // 比较版本和写入放在同一个 SQLite 事务里，多设备同时备份只有一个能成功。
  db.exec("BEGIN IMMEDIATE");
  try {
    const current = db
      .prepare("SELECT revision FROM saves WHERE player=?")
      .get(player.id);
    if ((current?.revision ?? 0) !== input.revision) {
      db.exec("ROLLBACK");
      return { status: 409, error: "SAVE_CONFLICT" };
    }
    const revision = input.revision + 1,
      updatedAt = new Date().toISOString();
    db.prepare(
      "INSERT INTO saves VALUES (?,?,?,?) ON CONFLICT(player) DO UPDATE SET revision=excluded.revision,payload=excluded.payload,updated_at=excluded.updated_at",
    ).run(player.id, revision, payload, updatedAt);
    db.exec("COMMIT");
    return { status: 200, revision, updatedAt };
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
