using System;
using System.Collections.Generic;

namespace FelixLiu.CalmTileMatch.Data
{
    [Serializable]
    public sealed class LevelDefinition
    {
        public string Id = string.Empty;
        public string NameKey = string.Empty;
        public string DisplayName = string.Empty;
        public string LayoutType = string.Empty;
        public string ShapeWord = string.Empty;
        public string Difficulty = "Easy";
        public string AdaptiveWeightBand = "R1";
        public int TileCount;
        public int Layers = 1;
        public int RecommendedSeconds = 60;
        public int TargetMoves = 4;
        public bool IsDailyPool;
        public bool IsRecommended = true;
        public string ThemeRequired = "default";
        public List<string> RewardTokens = new List<string>();
        public SolverPolicyDefinition SolverPolicy = new SolverPolicyDefinition();
        public List<LevelTileDefinition> Tiles = new List<LevelTileDefinition>();
        public LevelMetadata Metadata = new LevelMetadata();

        public IReadOnlyList<string> Validate()
        {
            var errors = new List<string>();

            if (string.IsNullOrWhiteSpace(Id))
            {
                errors.Add("LevelDefinition.Id is required.");
            }

            if (string.IsNullOrWhiteSpace(LayoutType))
            {
                errors.Add("LevelDefinition.LayoutType is required.");
            }

            if (TileCount <= 0 || (TileCount % 2) != 0)
            {
                errors.Add("LevelDefinition.TileCount must be a positive even number.");
            }

            if (Tiles.Count == 0)
            {
                errors.Add("LevelDefinition.Tiles must contain at least one tile.");
            }

            return errors;
        }
    }

    [Serializable]
    public sealed class SolverPolicyDefinition
    {
        public bool MustBeSolvable = true;
        public string SolverProfile = "SimpleBacktracking";
        public string DeadlockCheck = "NoMovePairs";
    }

    [Serializable]
    public sealed class LevelTileDefinition
    {
        public int X;
        public int Y;
        public int Z;
        public string Type = string.Empty;
    }

    [Serializable]
    public sealed class LevelMetadata
    {
        public string Source = "design_doc";
        public string Author = "Felix";
        public string CreatedAt = string.Empty;
        public string Notes = string.Empty;
    }
}
