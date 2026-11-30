import test from "node:test";
import assert from "node:assert/strict";
import {
  newGame,
  copy,
  random,
  isFree,
  pick,
  undo,
  revive,
  hint,
  useHint,
  reshuffle,
  validGame,
  finishPlan,
} from "./core.mjs";
function solution(game) {
  const tiles = copy(game.tiles),
    rng = random(game.seed),
    path = [];
  while (tiles.some((t) => t.place === "board")) {
    const free = tiles.filter((t) => isFree(tiles, t));
    assert.ok(free.length >= 2);
    for (let i = free.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [free[i], free[j]] = [free[j], free[i]];
    }
    const pair = free.slice(0, 2);
    assert.equal(pair[0].face, pair[1].face);
    pair.forEach((t) => {
      t.place = "matched";
      path.push(t.id);
    });
  }
  return path;
}
test("30 levels × 20 seeds can finish through normal pick, and survive JSON round trip", () => {
  for (let level = 1; level <= 30; level++)
    for (let seed = 1; seed <= 20; seed++) {
      let game = newGame(level, seed);
      assert.ok(validGame(game));
      for (const id of solution(game)) {
        assert.ok(pick(game, id, seed * 1000).ok);
        game = JSON.parse(JSON.stringify(game));
        assert.ok(validGame(game));
      }
      assert.equal(game.status, "won");
      assert.equal(game.tray.length, 0);
    }
});
test("both sides block, vertical neighbours do not, upper partial overlap blocks", () => {
  const game = newGame(1, 1, true);
  assert.equal(pick(game, 1).ok, false);
  assert.equal(isFree(game.tiles, game.tiles[0]), true);
  game.tiles.forEach((t, i) => {
    t.x = 0;
    t.y = i * 2;
  });
  assert.ok(game.tiles.every((t) => isFree(game.tiles, t)));
  game.tiles[3].x = 1;
  game.tiles[3].y = 1;
  game.tiles[3].z = 1;
  assert.equal(isFree(game.tiles, game.tiles[0]), false);
});
test("matching, repeated click, undo of matched pair restores board and tray with tool cost", () => {
  const game = newGame(2, 7),
    [a, b] = solution(game);
  pick(game, a, 10000);
  assert.equal(pick(game, a).ok, false);
  pick(game, b, 11000);
  assert.equal(game.score, 100);
  assert.ok(undo(game));
  assert.equal(game.tiles[a].place, "tray");
  assert.equal(game.tiles[b].place, "board");
  assert.equal(game.score, 0);
  assert.equal(game.tools.undo, 9);
  assert.ok(pick(game, b, 12000).matched);
});
test("four different tiles lose; revive preserves the complete tile multiset", () => {
  const game = newGame(2, 1);
  game.tiles = Array.from({ length: 8 }, (_, id) => ({
    id,
    x: 0,
    y: id * 2,
    z: 0,
    face: "face" + (id % 4),
    place: "board",
  }));
  for (let i = 0; i < 4; i++) pick(game, i);
  assert.equal(game.status, "lost");
  assert.equal(pick(game, 4).ok, false);
  assert.ok(revive(game));
  assert.equal(game.tray.length, 0);
  assert.equal(game.tiles.filter((t) => t.place === "board").length, 8);
  assert.ok(validGame(game));
});
test("hint favours tray partner, does not consume when exhausted; shuffle locks and preserves faces", () => {
  const game = newGame(6, 10),
    [a, b] = solution(game);
  pick(game, a);
  assert.deepEqual(hint(game), [a, b]);
  useHint(game);
  assert.equal(game.tools.hint, 4);
  game.tools.hint = 0;
  assert.deepEqual(useHint(game), []);
  const before = game.tiles
    .filter((t) => t.place !== "matched")
    .map((t) => t.face)
    .sort();
  assert.ok(reshuffle(game));
  assert.deepEqual(
    game.tiles
      .filter((t) => t.place !== "matched")
      .map((t) => t.face)
      .sort(),
    before,
  );
  assert.equal(game.tray.length, 0);
  assert.equal(game.history.length, 0);
  assert.equal(game.tools.shuffle, 2);
  assert.equal(reshuffle(newGame(5, 1)), false);
  assert.ok(hint(game).length);
});
test("reshuffle recovers a vertical dead end without losing tiles", () => {
  const game = newGame(6, 1);
  game.tiles = Array.from({ length: 4 }, (_, id) => ({
    id,
    x: 0,
    y: 0,
    z: id,
    face: id % 2 ? "red" : "green",
    place: "board",
  }));
  assert.ok(reshuffle(game));
  assert.ok(hint(game).length);
  assert.ok(game.tiles.every((t) => t.z === 0));
});
test("malformed saves are rejected", () => {
  assert.equal(validGame(null), false);
  const game = newGame();
  game.tray = [999];
  assert.equal(validGame(game), false);
});
test("corrupt history, impossible status and invalid counters cannot be resumed", () => {
  const game = newGame(2, 3);
  pick(game, solution(game)[0]);
  const broken = copy(game);
  broken.history[0].tray = [999];
  assert.equal(validGame(broken), false);
  const status = copy(game);
  status.status = "won";
  assert.equal(validGame(status), false);
  const score = copy(game);
  score.combo = null;
  assert.equal(validGame(score), false);
});

test("three tutorial stages teach side, vertical and stacked blocking", () => {
  const paths = [
    [0, 3, 1, 2],
    [1, 2, 0, 3],
    [4, 5, 0, 3, 1, 2],
  ];
  paths.forEach((path, stage) => {
    let game = newGame(1, 1, true, stage);
    assert.equal(game.lessonStage, stage);
    if (stage === 0) assert.equal(isFree(game.tiles, game.tiles[1]), false);
    if (stage === 1) assert.equal(isFree(game.tiles, game.tiles[1]), true);
    if (stage === 2) assert.equal(isFree(game.tiles, game.tiles[0]), false);
    for (const id of path) {
      assert.ok(pick(game, id).ok);
      game = JSON.parse(JSON.stringify(game));
      assert.ok(validGame(game));
    }
    assert.equal(game.status, "won");
    assert.deepEqual(finishPlan(game), []);
  });
  const legacy = newGame(1, 1, true);
  delete legacy.lessonStage;
  assert.ok(validGame(legacy));
});

test("auto-finish uses normal moves, prioritizes a three-tile tray and never mutates its input", () => {
  const game = newGame(2, 1);
  game.tiles = Array.from({ length: 6 }, (_, id) => ({
    id,
    x: 0,
    y: id * 2,
    z: 0,
    face: ["red", "green", "white"][id % 3],
    place: "board",
  }));
  [0, 1, 2].forEach((id) => pick(game, id));
  const before = copy(game);
  const path = finishPlan(game);
  assert.equal(path.length, 3);
  assert.deepEqual(game, before);
  for (const id of path) assert.ok(pick(game, id).ok);
  assert.equal(game.status, "won");
  assert.deepEqual(game.tools, before.tools);
  assert.ok(game.score > 0);
});

test("auto-finish rejects covered, large, tutorial and unpaired boards", () => {
  assert.deepEqual(finishPlan(newGame(6, 1)), []);
  assert.deepEqual(finishPlan(newGame(1, 1, true, 1)), []);
  const game = newGame(2, 1);
  game.tiles = Array.from({ length: 4 }, (_, id) => ({
    id,
    x: id * 2,
    y: 0,
    z: 0,
    face: "red",
    place: "board",
  }));
  assert.deepEqual(finishPlan(game), []);
  game.tiles.forEach((t, i) => {
    t.x = 0;
    t.y = i * 2;
    t.face = i === 0 ? "green" : "red";
  });
  assert.deepEqual(finishPlan(game), []);
});
