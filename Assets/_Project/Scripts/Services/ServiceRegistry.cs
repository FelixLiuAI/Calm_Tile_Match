namespace FelixLiu.CalmTileMatch.Services
{
    public static class ServiceRegistry
    {
        static ServiceRegistry()
        {
            ResetToDefaults();
        }

        public static IAnalyticsService Analytics { get; private set; } = new NullAnalyticsService();

        public static void RegisterAnalytics(IAnalyticsService analytics)
        {
            Analytics = analytics ?? new NullAnalyticsService();
        }

        public static void ResetToDefaults()
        {
            Analytics = new NullAnalyticsService();
        }
    }
}
