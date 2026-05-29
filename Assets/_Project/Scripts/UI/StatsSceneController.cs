using FelixLiu.CalmTileMatch.Core;
using UnityEngine;
using UnityEngine.SceneManagement;

namespace FelixLiu.CalmTileMatch.UI
{
    public sealed class StatsSceneController : MonoBehaviour
    {
        public void ReturnToMenu()
        {
            SceneManager.LoadScene(SceneIds.Menu);
        }
    }
}
