using FelixLiu.CalmTileMatch.Core;
using UnityEngine;

namespace FelixLiu.CalmTileMatch.Services
{
    [CreateAssetMenu(menuName = "Calm Tile Match/App Settings", fileName = "AppSettings")]
    public sealed class AppSettings : ScriptableObject
    {
        [Header("Identity")]
        [SerializeField] private string companyName = "FelixLiu";
        [SerializeField] private string productName = "Calm Tile Match";
        [SerializeField] private string androidPackageName = "com.felixliu.calmtilematch";

        [Header("Startup")]
        [SerializeField] private string bootSceneName = SceneIds.Boot;
        [SerializeField] private string menuSceneName = SceneIds.Menu;
        [SerializeField] private string gameSceneName = SceneIds.Game;
        [SerializeField] private string statsSceneName = SceneIds.Stats;

        public string CompanyName { get { return companyName; } }
        public string ProductName { get { return productName; } }
        public string AndroidPackageName { get { return androidPackageName; } }
        public string BootSceneName { get { return bootSceneName; } }
        public string MenuSceneName { get { return menuSceneName; } }
        public string GameSceneName { get { return gameSceneName; } }
        public string StatsSceneName { get { return statsSceneName; } }
    }
}
