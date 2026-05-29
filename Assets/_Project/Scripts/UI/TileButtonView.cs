using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace FelixLiu.CalmTileMatch.UI
{
    public sealed class TileButtonView : MonoBehaviour
    {
        private Button button;
        private Image background;
        private TextMeshProUGUI label;

        private GameSceneController owner;
        private string tileType;
        private int tileIndex;
        private bool isMatched;

        public string TileType
        {
            get { return tileType; }
        }

        public int TileIndex
        {
            get { return tileIndex; }
        }

        public void Initialize(GameSceneController sceneController, string type, int index, string shortLabel)
        {
            owner = sceneController;
            tileType = type;
            tileIndex = index;

            if (label != null)
            {
                label.text = shortLabel;
            }

            if (button != null)
            {
                button.onClick.RemoveAllListeners();
                button.onClick.AddListener(HandlePressed);
            }
        }

        public void BindComponents(Button buttonComponent, Image backgroundImage, TextMeshProUGUI labelText)
        {
            button = buttonComponent;
            background = backgroundImage;
            label = labelText;
        }

        public void SetSelected(bool selected)
        {
            if (background == null || isMatched)
            {
                return;
            }

            background.color = selected
                ? new Color32(215, 177, 84, 255)
                : new Color32(255, 250, 242, 255);
        }

        public void SetMatched()
        {
            isMatched = true;

            if (button != null)
            {
                button.interactable = false;
            }

            gameObject.SetActive(false);
        }

        private void HandlePressed()
        {
            if (owner == null || isMatched)
            {
                return;
            }

            owner.OnTilePressed(this);
        }
    }
}
