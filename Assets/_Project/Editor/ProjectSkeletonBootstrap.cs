using System.IO;
using FelixLiu.CalmTileMatch.Core;
using FelixLiu.CalmTileMatch.Services;
using FelixLiu.CalmTileMatch.UI;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;

namespace FelixLiu.CalmTileMatch.Editor
{
    public static class ProjectSkeletonBootstrap
    {
        private const string ScenesFolder = "Assets/_Project/Scenes";
        private const string SettingsFolder = "Assets/_Project/Settings";
        private const string AppSettingsAssetPath = SettingsFolder + "/AppSettings.asset";

        public static void CreateOrRefresh()
        {
            EnsureScene(SceneIds.Boot, typeof(BootSceneController));
            EnsureScene(SceneIds.Menu, typeof(MenuSceneController));
            EnsureScene(SceneIds.Game, typeof(GameSceneController));
            EnsureScene(SceneIds.Stats, typeof(StatsSceneController));
            EnsureAppSettingsAsset();

            EditorBuildSettings.scenes = new[]
            {
                new EditorBuildSettingsScene(Path.Combine(ScenesFolder, SceneIds.Boot + ".unity"), true),
                new EditorBuildSettingsScene(Path.Combine(ScenesFolder, SceneIds.Menu + ".unity"), true),
                new EditorBuildSettingsScene(Path.Combine(ScenesFolder, SceneIds.Game + ".unity"), true),
                new EditorBuildSettingsScene(Path.Combine(ScenesFolder, SceneIds.Stats + ".unity"), true)
            };

            PlayerSettings.productName = "Calm Tile Match";
            PlayerSettings.companyName = "FelixLiu";
            PlayerSettings.SetApplicationIdentifier(BuildTargetGroup.Android, "com.felixliu.calmtilematch");

            AssetDatabase.SaveAssets();
            AssetDatabase.Refresh();
            Debug.Log("Calm Tile Match skeleton scenes refreshed.");
        }

        private static void EnsureScene(string sceneName, System.Type controllerType)
        {
            var scenePath = Path.Combine(ScenesFolder, sceneName + ".unity");
            var scene = EditorSceneManager.NewScene(NewSceneSetup.DefaultGameObjects, NewSceneMode.Single);
            scene.name = sceneName;

            if (controllerType != null)
            {
                var root = new GameObject(sceneName + "_Root");
                root.AddComponent(controllerType);
            }

            if (sceneName == SceneIds.Game || sceneName == SceneIds.Stats)
            {
                var placeholder = new GameObject(sceneName + "_Placeholder");
                placeholder.transform.position = Vector3.zero;
            }

            EditorSceneManager.SaveScene(scene, scenePath);
        }

        private static void EnsureAppSettingsAsset()
        {
            var existing = AssetDatabase.LoadAssetAtPath<AppSettings>(AppSettingsAssetPath);
            if (existing != null)
            {
                return;
            }

            var asset = ScriptableObject.CreateInstance<AppSettings>();
            AssetDatabase.CreateAsset(asset, AppSettingsAssetPath);
            EditorUtility.SetDirty(asset);
        }
    }
}
