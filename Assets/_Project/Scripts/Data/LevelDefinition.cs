using System;
using System.Collections.Generic;
using UnityEngine;

namespace FelixLiu.CalmTileMatch.Data
{
    [Serializable]
    public sealed class LevelDefinition
    {
        [SerializeField] private string id = string.Empty;
        [SerializeField] private string nameKey = string.Empty;
        [SerializeField] private string displayName = string.Empty;
        [SerializeField] private string layoutType = string.Empty;
        [SerializeField] private string shapeWord = string.Empty;
        [SerializeField] private string difficulty = "Easy";
        [SerializeField] private string adaptiveWeightBand = "R1";
        [SerializeField] private int tileCount;
        [SerializeField] private int layers = 1;
        [SerializeField] private int recommendedSeconds = 60;
        [SerializeField] private int targetMoves = 4;
        [SerializeField] private bool isDailyPool;
        [SerializeField] private bool isRecommended = true;
        [SerializeField] private string themeRequired = "default";
        [SerializeField] private List<string> rewardTokens = new List<string>();
        [SerializeField] private SolverPolicyDefinition solverPolicy = new SolverPolicyDefinition();
        [SerializeField] private List<LevelTileDefinition> tiles = new List<LevelTileDefinition>();
        [SerializeField] private LevelMetadata metadata = new LevelMetadata();

        public string Id => id;
        public string NameKey => nameKey;
        public string DisplayName => displayName;
        public string LayoutType => layoutType;
        public string ShapeWord => shapeWord;
        public string Difficulty => difficulty;
        public string AdaptiveWeightBand => adaptiveWeightBand;
        public int TileCount => tileCount;
        public int Layers => layers;
        public int RecommendedSeconds => recommendedSeconds;
        public int TargetMoves => targetMoves;
        public bool IsDailyPool => isDailyPool;
        public bool IsRecommended => isRecommended;
        public string ThemeRequired => themeRequired;
        public IReadOnlyList<string> RewardTokens => rewardTokens;
        public SolverPolicyDefinition SolverPolicy => solverPolicy;
        public IReadOnlyList<LevelTileDefinition> Tiles => tiles;
        public LevelMetadata Metadata => metadata;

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
        [SerializeField] private bool mustBeSolvable = true;
        [SerializeField] private string solverProfile = "SimpleBacktracking";
        [SerializeField] private string deadlockCheck = "NoMovePairs";

        public bool MustBeSolvable => mustBeSolvable;
        public string SolverProfile => solverProfile;
        public string DeadlockCheck => deadlockCheck;
    }

    [Serializable]
    public sealed class LevelTileDefinition
    {
        [SerializeField] private int x;
        [SerializeField] private int y;
        [SerializeField] private int z;
        [SerializeField] private string type = string.Empty;

        public int X => x;
        public int Y => y;
        public int Z => z;
        public string Type => type;
    }

    [Serializable]
    public sealed class LevelMetadata
    {
        [SerializeField] private string source = "design_doc";
        [SerializeField] private string author = "Felix";
        [SerializeField] private string createdAt = string.Empty;
        [SerializeField] private string notes = string.Empty;

        public string Source => source;
        public string Author => author;
        public string CreatedAt => createdAt;
        public string Notes => notes;
    }
}
