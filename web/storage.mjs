import { normalizeSave, defaults } from './progress.mjs';
// 只轮换通过完整校验的快照。读取失败时先保留原文，再尝试上一份本机备份。
export function createSaveStore(storage, key) {
  const parse = source => {
    if (!source) return null;
    return normalizeSave(JSON.parse(source));
  };
  let protectedRaw = false, observed = false, lastRaw = null, conflict = false;
  return {
    load() {
      let primary;
      try {
        primary = storage.getItem(key);
        lastRaw = primary; observed = true;
        const result = parse(primary);
        if (result && !result.discardedGame) return { ...result, recovered: false };
        if (primary) storage.setItem(key + '.recovery', primary);
        const backup = parse(storage.getItem(key + '.backup'));
        if (backup && !backup.discardedGame) return { ...backup, recovered: true };
        return { ...(result || { data: defaults() }), recovered: false };
      } catch {
        try {
          if (primary) storage.setItem(key + '.recovery', primary);
          const backup = parse(storage.getItem(key + '.backup'));
          if (backup && !backup.discardedGame) return { ...backup, recovered: true };
        } catch { protectedRaw = true; }
        return { data: defaults(), failed: true };
      }
    },
    write(data) {
      if (protectedRaw) return false;
      try {
        const serialized = JSON.stringify(data), result = parse(serialized);
        if (result.discardedGame) return false;
        const previous = storage.getItem(key);
        // 同一浏览器多个页面不能用各自旧内存覆盖较新的存档；冲突时保留外部写入。
        if (observed && previous !== lastRaw) { conflict = true; return false; }
        observed = true; lastRaw = previous;
        if (previous === serialized) return true;
        let validPrevious = false;
        try { validPrevious = previous && !parse(previous).discardedGame; } catch {}
        // 备份写入失败时保留原存档，不悄悄覆盖唯一可恢复的副本。
        if (validPrevious) storage.setItem(key + '.backup', previous);
        storage.setItem(key, serialized);
        lastRaw = serialized;
        return true;
      } catch { return false; }
    },
    hasConflict() { return conflict; },
    backup() {
      const result = parse(storage.getItem(key + '.backup'));
      if (!result || result.discardedGame) throw Error('No valid backup');
      return result.data;
    },
  };
}
