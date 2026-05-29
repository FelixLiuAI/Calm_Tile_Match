namespace FelixLiu.CalmTileMatch.Ai
{
    public enum EncouragementMoment
    {
        FirstTime = 0,
        Morning = 1,
        Streak = 2,
        Returning = 3,
        SlowPace = 4,
        Weekend = 5,
        Evening = 6,
        Default = 7
    }

    public sealed class EncouragementRequest
    {
        public EncouragementMoment Moment { get; set; } = EncouragementMoment.Default;

        public int CurrentStreakDays { get; set; }

        public int SessionIndexToday { get; set; }

        public bool IsReturningAfterBreak { get; set; }
    }

    public interface IEncouragementSelector
    {
        string SelectKey(EncouragementRequest request);
    }
}
