using UnityEngine;

namespace FelixLiu.CalmTileMatch.UI
{
    public sealed class GameSceneController : MonoBehaviour
    {
        [SerializeField] private string levelId = "L0001";

        public string LevelId
        {
            get { return levelId; }
        }
    }
}
