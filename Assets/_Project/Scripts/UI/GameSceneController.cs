using FelixLiu.CalmTileMatch.Core;
using FelixLiu.CalmTileMatch.Data;
using FelixLiu.CalmTileMatch.Services;
using System.Collections;
using System.Collections.Generic;
using TMPro;
using UnityEngine;
using UnityEngine.SceneManagement;
using UnityEngine.UI;

namespace FelixLiu.CalmTileMatch.UI
{
    public sealed class GameSceneController : MonoBehaviour
    {
        [SerializeField] private string levelId = "L0001";
        [SerializeField] private Text levelTitleText;
        [SerializeField] private Text statusText;
        [SerializeField] private RectTransform boardRoot;
        [SerializeField] private float autoAdvanceSeconds = 1.8f;

        private readonly ILevelRepository levelRepository = new ResourcesLevelRepository();
        private readonly List<TileButtonView> tileViews = new List<TileButtonView>();
        private TileButtonView selectedTile;
        private int matchedPairs;
        private bool levelCleared;

        public string LevelId
        {
            get { return levelId; }
        }

        private void Start()
        {
            levelId = LevelProgress.GetCurrent(levelId);

            var level = levelRepository.LoadById(levelId);
            if (level == null)
            {
                if (statusText != null)
                {
                    statusText.text = "Could not load level " + levelId + ".";
                }
                return;
            }

            if (levelTitleText != null)
            {
                var pos = LevelCatalog.GetPositionInfo(levelId);
                if (pos.total > 0)
                {
                    levelTitleText.text = string.Format("{0} ({1}/{2})", level.displayName, pos.index, pos.total);
                }
                else
                {
                    levelTitleText.text = level.displayName + " (" + level.id + ")";
                }
            }

            RenderBoard(level);
            UpdateStatus("Select two matching tiles.   ← Prev   Next →");
        }

        private void Update()
        {
            if (Input.GetKeyDown(KeyCode.RightArrow) || Input.GetKeyDown(KeyCode.N))
            {
                NextLevel();
            }
            else if (Input.GetKeyDown(KeyCode.LeftArrow) || Input.GetKeyDown(KeyCode.P))
            {
                PreviousLevel();
            }
            else if (Input.GetKeyDown(KeyCode.R))
            {
                RestartLevel();
            }
            else if (Input.GetKeyDown(KeyCode.Escape) || Input.GetKeyDown(KeyCode.M))
            {
                ReturnToMenu();
            }
        }

        public void NextLevel()
        {
            var nextId = LevelCatalog.GetNextLevelId(levelId);
            LevelProgress.SetCurrent(nextId);
            SceneManager.LoadScene(SceneManager.GetActiveScene().name);
        }

        public void PreviousLevel()
        {
            var prevId = LevelCatalog.GetPreviousLevelId(levelId);
            LevelProgress.SetCurrent(prevId);
            SceneManager.LoadScene(SceneManager.GetActiveScene().name);
        }

        public void RestartLevel()
        {
            SceneManager.LoadScene(SceneManager.GetActiveScene().name);
        }

        public void ReturnToMenu()
        {
            SceneManager.LoadScene(SceneIds.Menu);
        }

        public void OpenStats()
        {
            SceneManager.LoadScene(SceneIds.Stats);
        }

        public void OnTilePressed(TileButtonView tile)
        {
            if (tile == null || levelCleared)
            {
                return;
            }

            if (selectedTile == null)
            {
                selectedTile = tile;
                selectedTile.SetSelected(true);
                UpdateStatus("Selected " + tile.TileType + ". Choose a matching tile.");
                return;
            }

            if (selectedTile == tile)
            {
                selectedTile.SetSelected(false);
                selectedTile = null;
                UpdateStatus("Selection cleared.");
                return;
            }

            if (selectedTile.TileType == tile.TileType)
            {
                selectedTile.SetMatched();
                tile.SetMatched();
                selectedTile = null;
                matchedPairs += 1;

                if ((matchedPairs * 2) >= tileViews.Count)
                {
                    levelCleared = true;
                    var nextId = LevelCatalog.GetNextLevelId(levelId);
                    if (nextId != levelId)
                    {
                        LevelProgress.SetCurrent(nextId);
                        UpdateStatus("Level cleared. Loading next in a moment…");
                        StartCoroutine(AdvanceAfter(autoAdvanceSeconds));
                    }
                    else
                    {
                        UpdateStatus("All levels cleared. Nice and calm.");
                    }
                    return;
                }

                UpdateStatus("Matched " + tile.TileType + ".");
                return;
            }

            selectedTile.SetSelected(false);
            selectedTile = tile;
            selectedTile.SetSelected(true);
            UpdateStatus("That was not a match. New selection: " + tile.TileType + ".");
        }

        private IEnumerator AdvanceAfter(float seconds)
        {
            yield return new WaitForSeconds(seconds);
            SceneManager.LoadScene(SceneManager.GetActiveScene().name);
        }

        private void RenderBoard(LevelDefinition level)
        {
            if (boardRoot == null)
            {
                UpdateStatus("Board root is not configured.");
                return;
            }

            for (var i = boardRoot.childCount - 1; i >= 0; i--)
            {
                Destroy(boardRoot.GetChild(i).gameObject);
            }

            tileViews.Clear();
            selectedTile = null;
            matchedPairs = 0;
            levelCleared = false;

            var maxX = 0;
            var maxY = 0;
            for (var i = 0; i < level.tiles.Count; i++)
            {
                var tile = level.tiles[i];
                if (tile.x > maxX)
                {
                    maxX = tile.x;
                }

                if (tile.y > maxY)
                {
                    maxY = tile.y;
                }
            }

            var columns = Mathf.Max(1, maxX + 1);
            var rows = Mathf.Max(1, maxY + 1);
            var cellWidth = Mathf.Min(94f, boardRoot.rect.width / columns);
            var cellHeight = Mathf.Min(112f, boardRoot.rect.height / rows);

            for (var i = 0; i < level.tiles.Count; i++)
            {
                var tile = level.tiles[i];
                var tileView = CreateTileView(tile, i, columns, rows, cellWidth, cellHeight);
                tileViews.Add(tileView);
            }
        }

        private TileButtonView CreateTileView(LevelTileDefinition tile, int index, int columns, int rows, float cellWidth, float cellHeight)
        {
            var tileObject = new GameObject("Tile_" + index, typeof(RectTransform), typeof(Image), typeof(Button), typeof(TileButtonView));
            tileObject.transform.SetParent(boardRoot, false);

            var rect = tileObject.GetComponent<RectTransform>();
            rect.anchorMin = new Vector2(0.5f, 0.5f);
            rect.anchorMax = new Vector2(0.5f, 0.5f);
            rect.pivot = new Vector2(0.5f, 0.5f);
            rect.sizeDelta = new Vector2(cellWidth - 10f, cellHeight - 10f);
            rect.anchoredPosition = new Vector2(
                ((tile.x - ((columns - 1) / 2f)) * cellWidth),
                (((rows - 1) / 2f) - tile.y) * cellHeight + (tile.z * 6f));

            var image = tileObject.GetComponent<Image>();
            image.color = new Color32(255, 250, 242, 255);

            var button = tileObject.GetComponent<Button>();
            var colors = button.colors;
            colors.normalColor = image.color;
            colors.highlightedColor = new Color32(247, 236, 206, 255);
            colors.pressedColor = new Color32(232, 216, 182, 255);
            button.colors = colors;

            var labelObject = new GameObject("Label", typeof(RectTransform), typeof(TextMeshProUGUI));
            labelObject.transform.SetParent(tileObject.transform, false);

            var labelRect = labelObject.GetComponent<RectTransform>();
            labelRect.anchorMin = Vector2.zero;
            labelRect.anchorMax = Vector2.one;
            labelRect.offsetMin = Vector2.zero;
            labelRect.offsetMax = Vector2.zero;

            var label = labelObject.GetComponent<TextMeshProUGUI>();
            // BMP CJK mahjong glyphs (一萬 / 五條 / 東 / 中…) via the baked
            // MahjongCjkFont TMP asset — bundled subset of Noto Sans CJK SC,
            // 29 characters pre-rasterized into the atlas.
            label.font = LoadTileFontAsset();
            label.fontSize = Mathf.Min(cellWidth, cellHeight) * 0.42f;
            label.alignment = TextAlignmentOptions.Center;
            label.enableWordWrapping = false;
            label.overflowMode = TextOverflowModes.Overflow;
            label.color = SuitTextColor(tile.type);

            var tileView = tileObject.GetComponent<TileButtonView>();
            tileView.BindComponents(button, image, label);
            tileView.Initialize(this, tile.type, index, tile.type);
            return tileView;
        }

        private static TMP_FontAsset cachedTileFont;

        private static TMP_FontAsset LoadTileFontAsset()
        {
            if (cachedTileFont != null)
            {
                return cachedTileFont;
            }
            cachedTileFont = Resources.Load<TMP_FontAsset>("Fonts/MahjongCjkFont");
            if (cachedTileFont == null)
            {
                Debug.LogWarning("[GameScene] MahjongCjkFont asset missing; falling back to TMP default.");
                cachedTileFont = TMP_Settings.defaultFontAsset;
            }
            return cachedTileFont;
        }

        private static Color SuitTextColor(string tileType)
        {
            if (string.IsNullOrEmpty(tileType))
            {
                return new Color32(52, 59, 64, 255);
            }
            // Last character of "一萬", "五條", "東", "中" etc. encodes the suit.
            var last = tileType[tileType.Length - 1];
            switch (last)
            {
                case '萬': return new Color32(178, 76, 70, 255);   // 万子 character — terracotta red
                case '條': return new Color32(76, 122, 84, 255);   // 条子 bamboo — pine green
                case '筒': return new Color32(76, 110, 168, 255);  // 筒子 dot — clay blue
                case '中': return new Color32(178, 76, 70, 255);   // 中 red dragon — match terracotta
                case '發': return new Color32(76, 122, 84, 255);   // 發 green dragon — match pine
                default:  return new Color32(123, 91, 49, 255);   // 風 winds + 白 — bronze
            }
        }

        private void UpdateStatus(string message)
        {
            if (statusText != null)
            {
                statusText.text = message;
            }
        }
    }
}
