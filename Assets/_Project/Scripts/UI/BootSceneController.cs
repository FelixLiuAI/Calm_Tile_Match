using System.Collections;
using FelixLiu.CalmTileMatch.Core;
using FelixLiu.CalmTileMatch.Services;
using UnityEngine;
using UnityEngine.SceneManagement;

namespace FelixLiu.CalmTileMatch.UI
{
    public sealed class BootSceneController : MonoBehaviour
    {
        [SerializeField] private float simulatedStartupDelaySeconds = 0.15f;
        [SerializeField] private string nextSceneName = SceneIds.Menu;

        private IEnumerator Start()
        {
            ServiceRegistry.ResetToDefaults();
            ServiceRegistry.Analytics.TrackEvent("boot_completed", new System.Collections.Generic.Dictionary<string, object>());

            if (simulatedStartupDelaySeconds > 0f)
            {
                yield return new WaitForSeconds(simulatedStartupDelaySeconds);
            }

            if (Application.CanStreamedLevelBeLoaded(nextSceneName))
            {
                yield return SceneManager.LoadSceneAsync(nextSceneName);
                yield break;
            }

            Debug.LogWarning(string.Format(
                "BootSceneController could not load '{0}'. Create the scene and add it to Build Settings.",
                nextSceneName));
        }
    }
}
