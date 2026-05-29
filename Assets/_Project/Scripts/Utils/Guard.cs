using System;

namespace FelixLiu.CalmTileMatch.Utils
{
    public static class Guard
    {
        public static string AgainstNullOrWhiteSpace(string value, string paramName)
        {
            if (string.IsNullOrWhiteSpace(value))
            {
                throw new ArgumentException("Value cannot be null or whitespace.", paramName);
            }

            return value;
        }
    }
}
