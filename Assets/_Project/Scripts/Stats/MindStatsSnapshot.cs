using System;

namespace FelixLiu.CalmTileMatch.Stats
{
    [Serializable]
    public sealed class MindStatsSnapshot
    {
        public int TotalSessions;
        public int TotalSolvedLevels;
        public int CurrentStreakDays;
        public int TotalFocusMinutes;
    }
}
