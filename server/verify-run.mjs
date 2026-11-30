import {
  gameFromLevel,
  pick,
  undo,
  revive,
  reshuffle,
  useHint,
} from "../web/core.mjs";
export function verifyRun(level, run) {
  if (
    !run ||
    !/^[a-zA-Z0-9-]{16,64}$/.test(run.runId) ||
    run.level !== level.number ||
    run.revision !== level.revision ||
    !Array.isArray(run.events) ||
    run.events.length < 4 ||
    run.events.length > 3000 ||
    !Number.isFinite(run.elapsed) ||
    run.elapsed < 0 ||
    run.elapsed > 604800
  )
    throw Error("Invalid run");
  const game = gameFromLevel(level);
  game.tools = { hint: 100000, undo: 100000, shuffle: 100000 };
  let previous = 0;
  for (const event of run.events) {
    if (
      !event ||
      !Number.isFinite(event.at) ||
      event.at < previous ||
      event.at > run.elapsed ||
      game.status === "won"
    )
      throw Error("Invalid event time");
    previous = event.at;
    let ok = false;
    if (event.type === "pick" && Number.isInteger(event.id))
      ok = pick(game, event.id, 10000 + event.at * 1000).ok;
    else if (event.type === "undo") ok = undo(game);
    else if (event.type === "revive") ok = revive(game);
    else if (event.type === "shuffle") ok = reshuffle(game);
    else if (event.type === "hint") ok = useHint(game).length > 0;
    if (!ok) throw Error("Illegal move");
  }
  if (game.status !== "won") throw Error("Incomplete run");
  // 排行分数完全由服务器重放产生，不接收客户端传入的 score。
  return {
    score: game.score,
    elapsed: Math.round(run.elapsed * 1000),
    level: level.number,
  };
}
