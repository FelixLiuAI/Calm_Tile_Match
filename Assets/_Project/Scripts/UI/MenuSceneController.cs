using FelixLiu.CalmTileMatch.Core;
using UnityEngine;
using UnityEngine.SceneManagement;

namespace FelixLiu.CalmTileMatch.UI
{
    public sealed class MenuSceneController : MonoBehaviour
    {
        [SerializeField] private string gameSceneName = SceneIds.Game;
        [SerializeField] private string statsSceneName = SceneIds.Stats;

        public void StartGame()
        {
            LoadScene(gameSceneName);
        }

        public void OpenStats()
        {
            LoadScene(statsSceneName);
        }

        private static void LoadScene(string sceneName)
        {
            if (!Application.CanStreamedLevelBeLoaded(sceneName))
            {
                Debug.LogWarning(string.Format("Scene '{0}' is not yet in Build Settings.", sceneName));
                return;
            }

            SceneManager.LoadScene(sceneName);
        }
    }
}
