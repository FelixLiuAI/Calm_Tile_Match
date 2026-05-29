using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace FelixLiu.CalmTileMatch.Services
{
    public static class LevelCatalog
    {
        private static List<string> cachedIds;

        public static IReadOnlyList<string> GetAllLevelIds()
        {
            if (cachedIds != null)
            {
                return cachedIds;
            }

            var assets = Resources.LoadAll<TextAsset>("Levels");
            cachedIds = assets
                .Select(a => a.name)
                .Where(name => name.StartsWith("L") && name != "L0000")
                .OrderBy(name => name)
                .ToList();

            foreach (var asset in assets)
            {
                Resources.UnloadAsset(asset);
            }

            return cachedIds;
        }

        public static string GetNextLevelId(string currentId)
        {
            var ids = GetAllLevelIds();
            var idx = -1;
            for (var i = 0; i < ids.Count; i++)
            {
                if (ids[i] == currentId)
                {
                    idx = i;
                    break;
                }
            }
            if (idx < 0 || idx + 1 >= ids.Count)
            {
                return currentId;
            }
            return ids[idx + 1];
        }

        public static string GetPreviousLevelId(string currentId)
        {
            var ids = GetAllLevelIds();
            var idx = -1;
            for (var i = 0; i < ids.Count; i++)
            {
                if (ids[i] == currentId)
                {
                    idx = i;
                    break;
                }
            }
            if (idx <= 0)
            {
                return currentId;
            }
            return ids[idx - 1];
        }

        public static (int index, int total) GetPositionInfo(string currentId)
        {
            var ids = GetAllLevelIds();
            for (var i = 0; i < ids.Count; i++)
            {
                if (ids[i] == currentId)
                {
                    return (i + 1, ids.Count);
                }
            }
            return (0, ids.Count);
        }
    }
}
