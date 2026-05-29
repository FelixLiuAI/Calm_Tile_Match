using FelixLiu.CalmTileMatch.Core;
using FelixLiu.CalmTileMatch.Data;
using FelixLiu.CalmTileMatch.Services;
using System.Collections.Generic;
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

        private readonly ILevelRepository levelRepository = new ResourcesLevelRepository();
        private readonly List<TileButtonView> tileViews = new List<TileButtonView>();
        private TileButtonView selectedTile;
        private int matchedPairs;

        public string LevelId
        {
            get { return levelId; }
        }

        private void Start()
        {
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
                levelTitleText.text = level.DisplayName + " (" + level.Id + ")";
            }

            RenderBoard(level);
            UpdateStatus("Select two matching tiles.");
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
            if (tile == null)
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
                    UpdateStatus("Level cleared. Nice and calm.");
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

            var maxX = 0;
            var maxY = 0;
            for (var i = 0; i < level.Tiles.Count; i++)
            {
                var tile = level.Tiles[i];
                if (tile.X > maxX)
                {
                    maxX = tile.X;
                }

                if (tile.Y > maxY)
                {
                    maxY = tile.Y;
                }
            }

            var columns = Mathf.Max(1, maxX + 1);
            var rows = Mathf.Max(1, maxY + 1);
            var cellWidth = Mathf.Min(94f, boardRoot.rect.width / columns);
            var cellHeight = Mathf.Min(112f, boardRoot.rect.height / rows);

            for (var i = 0; i < level.Tiles.Count; i++)
            {
                var tile = level.Tiles[i];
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
                ((tile.X - ((columns - 1) / 2f)) * cellWidth),
                (((rows - 1) / 2f) - tile.Y) * cellHeight + (tile.Z * 6f));

            var image = tileObject.GetComponent<Image>();
            image.color = new Color32(255, 250, 242, 255);

            var button = tileObject.GetComponent<Button>();
            var colors = button.colors;
            colors.normalColor = image.color;
            colors.highlightedColor = new Color32(247, 236, 206, 255);
            colors.pressedColor = new Color32(232, 216, 182, 255);
            button.colors = colors;

            var labelObject = new GameObject("Label", typeof(RectTransform), typeof(Text));
            labelObject.transform.SetParent(tileObject.transform, false);

            var labelRect = labelObject.GetComponent<RectTransform>();
            labelRect.anchorMin = Vector2.zero;
            labelRect.anchorMax = Vector2.one;
            labelRect.offsetMin = Vector2.zero;
            labelRect.offsetMax = Vector2.zero;

            var label = labelObject.GetComponent<Text>();
            label.font = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf");
            label.fontSize = 18;
            label.fontStyle = FontStyle.Bold;
            label.alignment = TextAnchor.MiddleCenter;
            label.color = new Color32(52, 59, 64, 255);

            var tileView = tileObject.GetComponent<TileButtonView>();
            tileView.BindComponents(button, image, label);
            tileView.Initialize(this, tile.Type, index, MakeShortLabel(tile.Type));
            return tileView;
        }

        private static string MakeShortLabel(string tileType)
        {
            if (string.IsNullOrEmpty(tileType))
            {
                return "--";
            }

            var parts = tileType.Split('_');
            if (parts.Length == 1)
            {
                return parts[0].Length <= 3 ? parts[0].ToUpperInvariant() : parts[0].Substring(0, 3).ToUpperInvariant();
            }

            return parts[0].Substring(0, Mathf.Min(2, parts[0].Length)).ToUpperInvariant() + "\n" + parts[parts.Length - 1].ToUpperInvariant();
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
