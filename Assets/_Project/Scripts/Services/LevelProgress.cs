using UnityEngine;

namespace FelixLiu.CalmTileMatch.Services
{
    public static class LevelProgress
    {
        private const string Key = "current_level_id";

        public static string GetCurrent(string defaultValue)
        {
            return PlayerPrefs.GetString(Key, defaultValue);
        }

        public static void SetCurrent(string levelId)
        {
            PlayerPrefs.SetString(Key, levelId);
            PlayerPrefs.Save();
        }
    }
}
