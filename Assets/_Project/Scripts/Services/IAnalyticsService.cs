using System.Collections.Generic;
using UnityEngine;

namespace FelixLiu.CalmTileMatch.Services
{
    public interface IAnalyticsService
    {
        void TrackEvent(string eventName, IReadOnlyDictionary<string, object> parameters);
    }

    public sealed class NullAnalyticsService : IAnalyticsService
    {
        public void TrackEvent(string eventName, IReadOnlyDictionary<string, object> parameters)
        {
            Debug.Log(string.Format("[Analytics] {0} (stub)", eventName));
        }
    }
}
