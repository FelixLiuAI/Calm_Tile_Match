using System.IO;
using TMPro;
using UnityEditor;
using UnityEngine;
using UnityEngine.TextCore.LowLevel;

namespace FelixLiu.CalmTileMatch.Editor
{
    public static class GenerateCjkFontAsset
    {
        private const string SourceFontPath = "Assets/_Project/Resources/Fonts/MahjongCjk.otf";
        private const string OutputAssetPath = "Assets/_Project/Resources/Fonts/MahjongCjkFont.asset";

        // 19 BMP CJK characters used by 30-level tile pool + 0-9 Latin digits.
        // BMP-only, so TMP TryAddCharacters(uint[]) does not hit the SMP truncation bug.
        private const string BakedCharacters = "一二三四五六七八九萬條筒東南西北中發白0123456789";

        public static void Run()
        {
            AssetDatabase.ImportAsset(SourceFontPath, ImportAssetOptions.ForceUpdate);

            var absolutePath = Path.GetFullPath(SourceFontPath);
            if (!File.Exists(absolutePath))
            {
                Debug.LogError("[GenerateCjkFontAsset] source font not found: " + absolutePath);
                EditorApplication.Exit(1);
                return;
            }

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
                Debug.LogError("[GenerateCjkFontAsset] CreateFontAsset returned null.");
                EditorApplication.Exit(1);
                return;
            }

            fontAsset.atlasPopulationMode = AtlasPopulationMode.Dynamic;
            var added = fontAsset.TryAddCharacters(BakedCharacters, out var missing);
            if (!string.IsNullOrEmpty(missing))
            {
                Debug.LogWarning("[GenerateCjkFontAsset] could not bake characters: " + missing);
            }

            Debug.Log("[GenerateCjkFontAsset] baked " + (BakedCharacters.Length - (missing?.Length ?? 0)) +
                      " of " + BakedCharacters.Length + " chars. characterTable.Count=" + fontAsset.characterTable.Count +
                      " (added=" + added + ")");

            // Freeze atlas: switch to Static so the baked atlas + character table get
            // saved into the .asset file and don't get torn down at runtime.
            fontAsset.atlasPopulationMode = AtlasPopulationMode.Static;

            Directory.CreateDirectory(Path.GetDirectoryName(OutputAssetPath));
            if (File.Exists(OutputAssetPath))
            {
                AssetDatabase.DeleteAsset(OutputAssetPath);
            }
            AssetDatabase.CreateAsset(fontAsset, OutputAssetPath);

            if (fontAsset.atlasTexture != null && !AssetDatabase.IsSubAsset(fontAsset.atlasTexture))
            {
                fontAsset.atlasTexture.name = "MahjongCjk Atlas";
                AssetDatabase.AddObjectToAsset(fontAsset.atlasTexture, fontAsset);
            }
            if (fontAsset.material != null && !AssetDatabase.IsSubAsset(fontAsset.material))
            {
                fontAsset.material.name = "MahjongCjk Material";
                AssetDatabase.AddObjectToAsset(fontAsset.material, fontAsset);
            }

            EditorUtility.SetDirty(fontAsset);
            AssetDatabase.SaveAssets();
            AssetDatabase.ImportAsset(OutputAssetPath, ImportAssetOptions.ForceUpdate);

            Debug.Log("[GenerateCjkFontAsset] PASSED — wrote " + OutputAssetPath);
            EditorApplication.Exit(0);
        }
    }
}
