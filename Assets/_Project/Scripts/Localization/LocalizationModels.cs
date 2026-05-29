namespace FelixLiu.CalmTileMatch.Localization
{
    public enum SupportedLanguage
    {
        English = 0,
        SimplifiedChinese = 1
    }

    public interface ILocalizationService
    {
        SupportedLanguage CurrentLanguage { get; }

        string Get(string key);
    }

    public sealed class NullLocalizationService : ILocalizationService
    {
        public SupportedLanguage CurrentLanguage
        {
            get { return SupportedLanguage.English; }
        }

        public string Get(string key)
        {
            return key;
        }
    }
}
