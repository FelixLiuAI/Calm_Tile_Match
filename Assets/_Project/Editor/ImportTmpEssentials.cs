using System.IO;
using UnityEditor;
using UnityEngine;

namespace FelixLiu.CalmTileMatch.Editor
{
    public static class ImportTmpEssentials
    {
        private const string TmpEssentialsTargetMarker = "Assets/TextMesh Pro/Resources/TMP Settings.asset";

        public static void Run()
        {
            if (File.Exists(TmpEssentialsTargetMarker))
            {
                Debug.Log("[ImportTmpEssentials] PASSED — TMP Settings already exists.");
                EditorApplication.Exit(0);
                return;
            }

            var packageInfo = UnityEditor.PackageManager.PackageInfo.FindForAssetPath("Packages/com.unity.ugui/Editor/TMP/Unity.TextMeshPro.Editor.asmdef");
            if (packageInfo == null)
            {
                Debug.LogError("[ImportTmpEssentials] could not resolve com.unity.ugui package info.");
                EditorApplication.Exit(1);
                return;
            }

            var unitypackagePath = Path.Combine(packageInfo.resolvedPath, "Package Resources", "TMP Essential Resources.unitypackage");
            if (!File.Exists(unitypackagePath))
            {
                Debug.LogError("[ImportTmpEssentials] unitypackage not found at " + unitypackagePath);
                EditorApplication.Exit(1);
                return;
            }

            AssetDatabase.importPackageCompleted += OnPackageImportCompleted;
            AssetDatabase.importPackageFailed += OnPackageImportFailed;
            AssetDatabase.importPackageCancelled += OnPackageImportCancelled;

            Debug.Log("[ImportTmpEssentials] importing " + unitypackagePath);
            AssetDatabase.ImportPackage(unitypackagePath, interactive: false);
        }

        private static void OnPackageImportCompleted(string packageName)
        {
            AssetDatabase.Refresh(ImportAssetOptions.ForceUpdate);
            if (File.Exists(TmpEssentialsTargetMarker))
            {
                Debug.Log("[ImportTmpEssentials] PASSED — TMP Settings asset created from package: " + packageName);
                EditorApplication.Exit(0);
            }
            else
            {
                Debug.LogError("[ImportTmpEssentials] package '" + packageName + "' imported but TMP Settings marker missing.");
                EditorApplication.Exit(1);
            }
        }

        private static void OnPackageImportFailed(string packageName, string errorMessage)
        {
            Debug.LogError("[ImportTmpEssentials] package '" + packageName + "' import failed: " + errorMessage);
            EditorApplication.Exit(1);
        }

        private static void OnPackageImportCancelled(string packageName)
        {
            Debug.LogError("[ImportTmpEssentials] package '" + packageName + "' import was cancelled.");
            EditorApplication.Exit(1);
        }
    }
}
