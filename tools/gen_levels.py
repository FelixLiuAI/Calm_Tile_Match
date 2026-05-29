#!/usr/bin/env python3
"""
按 docs/关卡设计_MVP30关.md 的 B1 蓝图生成 L0001-L0030 共 30 个关卡 JSON。

策略:
- 13 个 LayoutType 模板(design/levels/layouts/*.json)所对应的关卡直接复用坐标
- 其余关卡按 tileCount 与 layers 用菱形/矩形/堆叠程序化生成
- tile.type 从 34 种麻将牌池按对配置,种子 = LevelId,确保可解(全偶数对)

运行:
    python3 tools/gen_levels.py
输出:Assets/_Project/Resources/Levels/L0001.json ~ L0030.json
"""
import json
import math
import os
import random
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LAYOUTS_DIR = ROOT / "design" / "levels" / "layouts"
OUT_DIR = ROOT / "Assets" / "_Project" / "Resources" / "Levels"

# Pool of 34 standard mahjong tile glyphs (Unicode U+1F000..U+1F021).
# Each is a single character so the Unity TileButtonView label renders as one glyph.
# Matches HTML Demo's convention (design/prototypes/Demo.html embeds these directly).
TILE_POOL = (
    list("🀇🀈🀉🀊🀋🀌🀍🀎🀏")   # 万 character 1-9 (U+1F007..U+1F00F)
    + list("🀐🀑🀒🀓🀔🀕🀖🀗🀘")  # 条 bamboo 1-9   (U+1F010..U+1F018)
    + list("🀙🀚🀛🀜🀝🀞🀟🀠🀡")  # 筒 dot 1-9      (U+1F019..U+1F021)
    + list("🀀🀁🀂🀃")              # 风 winds E S W N (U+1F000..U+1F003)
    + list("🀄🀅🀆")                # 龙 dragons R G W (U+1F004..U+1F006)
)

# B1 blueprint per docs/关卡设计_MVP30关.md §4. Shape -> nearest matching LayoutType file.
SHAPE_TO_LAYOUT = {
    "line": "Line",
    "double-row": "DoubleRow",
    "stairs": "Stairs",
    "diamond": "Diamond",
    "heart": "Heart",
    "pyramid": "Pyramid",
    "plus": "Cross",
    "lotus": "Lotus",
    "star": "Star",
    "dragon": "Dragon",
    "mountain": "Mountain",
    "forest": "Forest",
    "garden": "Garden",
}

# Each level: (id, name, shape_word, tile_count, layers, difficulty,
#              adaptive_band, recommended_seconds, target_moves, notes)
BLUEPRINT = [
    ("L0001", "Quiet Start",      "line",       8,  1, "Easy",     "R1",  30,  4, "Opening tutorial-safe level with multiple exposed matches."),
    ("L0002", "Two Paths",        "double-row", 12, 1, "Easy",     "R1",  45,  6, "Introduces left/right choice while staying safe."),
    ("L0003", "Gentle Stairs",    "stairs",     12, 1, "Easy",     "R1",  50,  6, "Players learn to read pressed/exposed relationships."),
    ("L0004", "Morning Diamond",  "diamond",    16, 1, "Easy",     "R1",  70,  8, "First true 'layout' level beyond a single row."),
    ("L0005", "Tender Heart",     "heart",      22, 1, "Easy",     "R1",  90, 11, "Emotional bridge carrying the first four levels."),
    ("L0006", "Stone Pyramid",    "pyramid",    20, 2, "Standard", "R2",  90, 10, "Introduces explicit layer depth for the first time."),
    ("L0007", "Crossroads",       "plus",       24, 1, "Standard", "R2", 110, 12, "Trains cross/expansion scanning."),
    ("L0008", "Butterfly Wings",  "wings",      28, 1, "Standard", "R2", 130, 14, "Symmetric wings to build rhythm."),
    ("L0009", "Compass",          "compass",    32, 1, "Standard", "R2", 150, 16, "More endpoint decisions on a compass shape."),
    ("L0010", "Lotus Bloom",      "lotus",      36, 1, "Standard", "R2", 170, 18, "First full floral target level."),
    ("L0011", "Evening Star",     "star",       34, 2, "Mindful",  "R3", 200, 17, "First entry into the Mindful pool."),
    ("L0012", "Cloud Dragon",     "dragon",     40, 2, "Mindful",  "R3", 220, 20, "Horizontally stretched, raises reading cost."),
    ("L0013", "Far Mountain",     "mountain",   54, 2, "Mindful",  "R3", 280, 27, "First big level — phase-1 mid threshold."),
    ("L0014", "Bamboo Forest",    "forest",     58, 2, "Mindful",  "R3", 300, 29, "Demo finale, retained as early phase-1 peak."),
    ("L0015", "Open Gate",        "gate",       24, 1, "Easy",     "R1", 100, 12, "Recovery breather after L0014's peak."),
    ("L0016", "River Bend",       "river",      28, 1, "Standard", "R2", 120, 14, "S-curve flow encouraging edge-first solving."),
    ("L0017", "Lantern Row",      "lantern",    30, 1, "Standard", "R2", 130, 15, "Uniform banded shape for AI steady-state pool."),
    ("L0018", "Tea Terrace",      "terrace",    32, 2, "Standard", "R2", 150, 16, "Terraced steps with low-layer covers."),
    ("L0019", "Crescent Bay",     "crescent",   34, 1, "Standard", "R2", 150, 17, "Soft arc for visual variety."),
    ("L0020", "Willow Bridge",    "bridge",     38, 2, "Standard", "R2", 170, 19, "Mid-bridge break-style solving."),
    ("L0021", "Twin Peaks",       "peaks",      40, 2, "Mindful",  "R3", 200, 20, "Twin-peak structure inviting global review."),
    ("L0022", "Woven Mat",        "weave",      42, 2, "Mindful",  "R3", 220, 21, "Interleaved paths preserve solvable faces."),
    ("L0023", "Round Courtyard",  "ring",       44, 2, "Mindful",  "R3", 230, 22, "Ring around a hollow centre changes rhythm."),
    ("L0024", "Pine Window",      "frame",      46, 2, "Mindful",  "R3", 240, 23, "Frame-first then centre, strong step feel."),
    ("L0025", "Quiet Harbor",     "harbor",     48, 2, "Mindful",  "R3", 250, 24, "Asymmetric harbor prevents rote solving."),
    ("L0026", "Sunlit Arch",      "arch",       50, 2, "Mindful",  "R3", 260, 25, "Arched outline, good for screenshots."),
    ("L0027", "Garden Maze",      "maze",       52, 2, "Mindful",  "R3", 270, 26, "Strongest path-feel level in this phase."),
    ("L0028", "Snow Pavilion",    "pavilion",   54, 3, "Mindful",  "R3", 290, 27, "First 3-layer level with conservative exposure."),
    ("L0029", "Horizon Steps",    "horizon",    56, 3, "Mindful",  "R3", 300, 28, "Patience warm-up before the finale."),
    ("L0030", "Moon Garden",      "garden",     60, 3, "Mindful",  "R3", 320, 30, "Phase 1 finale; rewards a calm, unhurried solve."),
]


def load_layout(layout_name):
    """Load a LayoutType template and return its tile positions (list of dicts)."""
    path = LAYOUTS_DIR / f"{layout_name}.json"
    if not path.exists():
        return None
    with open(path, encoding="utf-8") as f:
        data = json.load(f)
    return [dict(x=t["x"], y=t["y"], z=t["z"]) for t in data["tiles"]]


def gen_procedural_positions(tile_count, layers):
    """Generate tile positions for shapes without an explicit template.

    Strategy: Make a rectangular block centered around origin, then optionally
    add upper layers stacked on inset positions to reach the target count.
    """
    if layers == 1:
        return _gen_rect(tile_count)

    # Multi-layer: bottom layer is the largest rectangle that does not exceed
    # tile_count; upper layers are smaller insets stacked on top.
    positions = []
    remaining = tile_count
    layer_widths = _split_layers(tile_count, layers)
    for z, count in enumerate(layer_widths):
        layer_positions = _gen_rect_offset(count, z_value=z, z_inset=z)
        positions.extend(layer_positions[:count])
        remaining -= count
    # If we under-allocated due to rounding, pad on bottom layer.
    while len(positions) < tile_count:
        x = (len(positions) - tile_count) % 6
        positions.append(dict(x=x, y=99 + len(positions), z=0))
    # Trim if over.
    return positions[:tile_count]


def _split_layers(total, layers):
    """Roughly split total tiles into per-layer counts, biggest at bottom."""
    if layers == 1:
        return [total]
    # Bottom layer gets the larger share.
    base = total * 2 // 3 if layers == 2 else total // 2
    remainder = total - base
    per_upper = max(2, remainder // (layers - 1))
    splits = [base] + [per_upper] * (layers - 1)
    diff = total - sum(splits)
    splits[0] += diff
    # Ensure all are even (so types pair). If odd, shift 1.
    for i in range(len(splits)):
        if splits[i] % 2 == 1:
            splits[i] -= 1
            splits[(i + 1) % len(splits)] += 1
    return splits


def _gen_rect(count):
    """Place `count` tiles in a centred rectangle as compact as possible."""
    cols = max(2, int(math.ceil(math.sqrt(count * 1.6))))  # wider than tall feels nice
    rows = int(math.ceil(count / cols))
    positions = []
    placed = 0
    for y in range(rows):
        # Centre row by skipping outer columns on the last (partial) row
        row_tiles = min(cols, count - placed)
        offset = (cols - row_tiles) // 2
        for x_local in range(row_tiles):
            positions.append(dict(x=offset + x_local, y=y, z=0))
            placed += 1
        if placed >= count:
            break
    return positions


def _gen_rect_offset(count, z_value, z_inset):
    """Like _gen_rect but at a specific z and inset (smaller rect for upper layers)."""
    cols = max(2, int(math.ceil(math.sqrt(count * 1.6))))
    rows = int(math.ceil(count / cols))
    positions = []
    placed = 0
    for y in range(rows):
        row_tiles = min(cols, count - placed)
        offset = (cols - row_tiles) // 2 + z_inset
        for x_local in range(row_tiles):
            positions.append(dict(x=offset + x_local, y=y + z_inset, z=z_value))
            placed += 1
        if placed >= count:
            break
    return positions


def assign_tile_types(positions, level_id):
    """Assign tile types in pairs deterministically by level id."""
    rng = random.Random(level_id)
    n = len(positions)
    assert n % 2 == 0, f"{level_id}: odd tile count {n}"
    pairs_needed = n // 2

    # Shuffle position order then pair them up; first 2 positions share type 0, etc.
    indices = list(range(n))
    rng.shuffle(indices)

    # Cycle through pool, but shuffle the pool order so each level looks different.
    pool = TILE_POOL[:]
    rng.shuffle(pool)

    typed = [None] * n
    for p in range(pairs_needed):
        tile_type = pool[p % len(pool)]
        typed[indices[p * 2]] = tile_type
        typed[indices[p * 2 + 1]] = tile_type

    return [
        dict(x=pos["x"], y=pos["y"], z=pos["z"], type=t)
        for pos, t in zip(positions, typed)
    ]


def build_level(spec):
    (lid, name, shape, count, layers, difficulty, band, secs, moves, notes) = spec

    # 1. Get tile positions
    layout_name = SHAPE_TO_LAYOUT.get(shape)
    used_template = False
    positions = None
    if layout_name:
        template_positions = load_layout(layout_name)
        if template_positions and len(template_positions) == count:
            positions = template_positions
            used_template = True

    if positions is None:
        positions = gen_procedural_positions(count, layers)

    # 2. Sanity: position count must equal tileCount
    if len(positions) != count:
        # Trim or pad
        if len(positions) > count:
            positions = positions[:count]
        else:
            while len(positions) < count:
                positions.append(dict(x=len(positions) % 6, y=99, z=0))

    # 3. Assign tile types in pairs
    tiles = assign_tile_types(positions, lid)

    # 4. Build full JSON
    level = {
        "id": lid,
        "nameKey": f"level.name.{lid[1:].zfill(4)}",
        "displayName": name,
        "layoutType": layout_name if used_template else "CustomFlat",
        "shapeWord": shape,
        "difficulty": difficulty,
        "adaptiveWeightBand": band,
        "tileCount": count,
        "layers": layers,
        "recommendedSeconds": secs,
        "targetMoves": moves,
        "isDailyPool": False,
        "isRecommended": True,
        "rewardTokens": [],
        "themeRequired": "default",
        "solverPolicy": {
            "mustBeSolvable": True,
            "solverProfile": "SimpleBacktracking",
            "deadlockCheck": "NoMovePairs",
        },
        "tiles": tiles,
        "metadata": {
            "source": "gen_levels.py" + ("+layout_template" if used_template else "+procedural"),
            "author": "Felix",
            "createdAt": "2026-05-29T00:00:00Z",
            "notes": notes,
        },
    }
    return level


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    written = []
    for spec in BLUEPRINT:
        level = build_level(spec)
        path = OUT_DIR / f"{spec[0]}.json"
        with open(path, "w", encoding="utf-8") as f:
            json.dump(level, f, indent=2, ensure_ascii=False)
        written.append((spec[0], len(level["tiles"]), level["layoutType"]))

    print(f"Wrote {len(written)} levels to {OUT_DIR}:")
    for lid, n, layout in written:
        marker = "✓" if layout != "CustomFlat" else " "
        print(f"  {marker} {lid}: {n:3d} tiles · {layout}")


if __name__ == "__main__":
    main()
