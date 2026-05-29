using FelixLiu.CalmTileMatch.Data;
using UnityEngine;

namespace FelixLiu.CalmTileMatch.Services
{
    public interface ILevelRepository
    {
        LevelDefinition LoadById(string levelId);
    }

    public sealed class ResourcesLevelRepository : ILevelRepository
    {
        public LevelDefinition LoadById(string levelId)
        {
            var asset = Resources.Load<TextAsset>("Levels/" + levelId);
            if (asset == null)
            {
                Debug.LogWarning(string.Format("Could not find level JSON for '{0}' in Resources/Levels.", levelId));
                return null;
            }

            var level = JsonUtility.FromJson<LevelDefinition>(asset.text);
            if (level == null)
            {
                Debug.LogWarning(string.Format("Could not deserialize level JSON for '{0}'.", levelId));
                return null;
            }

            return level;
        }
    }
}
