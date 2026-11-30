import { DatabaseSync } from "node:sqlite";
import { access, mkdir, chmod, stat } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const source = resolve(
  process.env.CALM_DB_PATH || resolve(root, ".local/game.sqlite"),
);
if (process.argv.length !== 3)
  throw Error("Usage: node tools/backup-db.mjs <new-backup-file>");
const target = resolve(process.argv[2]);
if (source === target)
  throw Error("Backup must not overwrite the active database");
await access(source);
try {
  await access(target);
  throw Error("Backup already exists; choose a new filename");
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
await mkdir(dirname(target), { recursive: true });
const db = new DatabaseSync(source, { readOnly: true });
try {
  // VACUUM INTO 生成包含 WAL 已提交数据的一致快照，不直接复制运行中的数据库文件。
  db.prepare("VACUUM INTO ?").run(target);
} finally {
  db.close();
}
await chmod(target, 0o600);
const snapshot = new DatabaseSync(target, { readOnly: true });
try {
  if (snapshot.prepare("PRAGMA integrity_check").get().integrity_check !== "ok")
    throw Error("Backup integrity check failed");
} finally {
  snapshot.close();
}
console.log(
  JSON.stringify({
    backup: target,
    bytes: (await stat(target)).size,
    integrity: "ok",
  }),
);
