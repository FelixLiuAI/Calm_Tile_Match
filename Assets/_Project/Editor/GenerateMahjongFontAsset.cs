using System.IO;
using TMPro;
using UnityEditor;
using UnityEngine;
using UnityEngine.TextCore.LowLevel;

namespace FelixLiu.CalmTileMatch.Editor
{
    public static class GenerateMahjongFontAsset
    {
        private const string SourceTtfPath = "Assets/_Project/Resources/Fonts/NotoSansSymbols2-Regular.ttf";
        private const string OutputAssetPath = "Assets/_Project/Resources/Fonts/MahjongTilesFont.asset";

        // Mahjong block + a few BMP test chars (Hiragana あ U+3042, Greek α U+03B1, basic 'A' U+0041)
        // to verify whether TMP/FreeType can bake anything from this font at all.
        private static readonly uint[] MahjongCodepoints = new uint[] { 0x0041, 0x03B1, 0x3042, 0x1F000, 0x1F001, 0x1F010, 0x1F019 };

        private static uint[] MakeRange(uint start, uint endInclusive)
        {
            var result = new uint[endInclusive - start + 1];
            for (var i = 0u; i < result.Length; i++)
            {
                result[i] = start + i;
            }
            return result;
        }

        public static void Run()
        {
            var absolutePath = Path.GetFullPath(SourceTtfPath);
            if (!File.Exists(absolutePath))
            {
                Debug.LogError("[GenerateMahjongFontAsset] source TTF not found at " + absolutePath);
                EditorApplication.Exit(1);
                return;
            }
            Debug.Log("[GenerateMahjongFontAsset] loading TTF directly from " + absolutePath);

            var fontAsset = TMP_FontAsset.CreateFontAsset(
                absolutePath,
                faceIndex: 0,
                samplingPointSize: 90,
                atlasPadding: 9,
                renderMode: GlyphRenderMode.SDFAA,
                atlasWidth: 1024,
                atlasHeight: 1024);

            if (fontAsset == null)
            {
                Debug.LogError("[GenerateMahjongFontAsset] CreateFontAsset returned null.");
                EditorApplication.Exit(1);
                return;
            }

            fontAsset.atlasPopulationMode = AtlasPopulationMode.Dynamic;

            var added = fontAsset.TryAddCharacters(MahjongCodepoints, out var missingCodepoints);
            if (missingCodepoints != null && missingCodepoints.Length > 0)
            {
                Debug.LogWarning("[GenerateMahjongFontAsset] could not bake " + missingCodepoints.Length + " codepoints; first few: " +
                                 string.Join(",", System.Array.ConvertAll(missingCodepoints, cp => "U+" + cp.ToString("X4"))));
            }

            Debug.Log("[GenerateMahjongFontAsset] baked " + (MahjongCodepoints.Length - (missingCodepoints?.Length ?? 0)) +
                      " of " + MahjongCodepoints.Length + " glyphs. characterTable.Count=" + fontAsset.characterTable.Count);

            // Switch to static so the atlas + character table get saved into the asset on disk
            // and don't get torn down at runtime.
            fontAsset.atlasPopulationMode = AtlasPopulationMode.Static;

            Directory.CreateDirectory(Path.GetDirectoryName(OutputAssetPath));
            AssetDatabase.CreateAsset(fontAsset, OutputAssetPath);

            // Save the atlas texture and material as sub-assets of the font asset
            // so they travel together when loaded via Resources.Load.
            if (fontAsset.atlasTexture != null && !AssetDatabase.IsSubAsset(fontAsset.atlasTexture))
            {
                fontAsset.atlasTexture.name = "MahjongTilesFont Atlas";
                AssetDatabase.AddObjectToAsset(fontAsset.atlasTexture, fontAsset);
            }
            if (fontAsset.material != null && !AssetDatabase.IsSubAsset(fontAsset.material))
            {
                fontAsset.material.name = "MahjongTilesFont Material";
                AssetDatabase.AddObjectToAsset(fontAsset.material, fontAsset);
            }

            EditorUtility.SetDirty(fontAsset);
            AssetDatabase.SaveAssets();
            AssetDatabase.ImportAsset(OutputAssetPath, ImportAssetOptions.ForceUpdate);

            Debug.Log("[GenerateMahjongFontAsset] PASSED — wrote " + OutputAssetPath);
            EditorApplication.Exit(0);
        }
    }
}
