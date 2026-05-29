using System;
using System.Collections.Generic;

namespace FelixLiu.CalmTileMatch.Data
{
    [Serializable]
    public sealed class LevelDefinition
    {
        public string id = string.Empty;
        public string nameKey = string.Empty;
        public string displayName = string.Empty;
        public string layoutType = string.Empty;
        public string shapeWord = string.Empty;
        public string difficulty = "Easy";
        public string adaptiveWeightBand = "R1";
        public int tileCount;
        public int layers = 1;
        public int recommendedSeconds = 60;
        public int targetMoves = 4;
        public bool isDailyPool;
        public bool isRecommended = true;
        public string themeRequired = "default";
        public List<string> rewardTokens = new List<string>();
        public SolverPolicyDefinition solverPolicy = new SolverPolicyDefinition();
        public List<LevelTileDefinition> tiles = new List<LevelTileDefinition>();
        public LevelMetadata metadata = new LevelMetadata();

        public IReadOnlyList<string> Validate()
        {
            var errors = new List<string>();

            if (string.IsNullOrWhiteSpace(id))
            {
                errors.Add("LevelDefinition.id is required.");
            }

            if (string.IsNullOrWhiteSpace(layoutType))
            {
                errors.Add("LevelDefinition.layoutType is required.");
            }

            if (tileCount <= 0 || (tileCount % 2) != 0)
            {
                errors.Add("LevelDefinition.tileCount must be a positive even number.");
            }

            if (tiles.Count == 0)
            {
                errors.Add("LevelDefinition.tiles must contain at least one tile.");
            }

            return errors;
        }
    }

    [Serializable]
    public sealed class SolverPolicyDefinition
    {
        public bool mustBeSolvable = true;
        public string solverProfile = "SimpleBacktracking";
        public string deadlockCheck = "NoMovePairs";
    }

    [Serializable]
    public sealed class LevelTileDefinition
    {
        public int x;
        public int y;
        public int z;
        public string type = string.Empty;
    }

    [Serializable]
    public sealed class LevelMetadata
    {
        public string source = "design_doc";
        public string author = "Felix";
        public string createdAt = string.Empty;
        public string notes = string.Empty;
    }
}
