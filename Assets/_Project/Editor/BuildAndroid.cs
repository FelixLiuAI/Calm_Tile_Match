using System.Collections.Generic;
using System.IO;
using UnityEditor;
using UnityEditor.Build;
using UnityEditor.Build.Reporting;
using UnityEngine;

namespace FelixLiu.CalmTileMatch.Editor
{
    public static class BuildAndroid
    {
        private const string OutputDir = "build";
        private const string ApkName = "calm-tile-match-debug.apk";

        public static void Run()
        {
            var outDir = Path.GetFullPath(OutputDir);
            Directory.CreateDirectory(outDir);
            var apkPath = Path.Combine(outDir, ApkName);

            EnsureAndroidTarget();
            ConfigureForDemo();

            var options = new BuildPlayerOptions
            {
                scenes = GetEnabledScenes(),
                locationPathName = apkPath,
                target = BuildTarget.Android,
                targetGroup = BuildTargetGroup.Android,
                options = BuildOptions.Development | BuildOptions.AllowDebugging,
            };

            Debug.Log("[BuildAndroid] scenes: " + string.Join(", ", options.scenes));
            Debug.Log("[BuildAndroid] output: " + options.locationPathName);

            var report = BuildPipeline.BuildPlayer(options);
            var sizeMb = report.summary.totalSize / 1024d / 1024d;

            if (report.summary.result == BuildResult.Succeeded)
            {
                Debug.Log(string.Format("[BuildAndroid] PASSED apk={0} size={1:F1}MB build_time={2:F1}s",
                    report.summary.outputPath,
                    sizeMb,
                    report.summary.totalTime.TotalSeconds));
                EditorApplication.Exit(0);
            }
            else
            {
                Debug.LogError(string.Format("[BuildAndroid] FAILED result={0} errors={1}",
                    report.summary.result,
                    report.summary.totalErrors));
                EditorApplication.Exit(1);
            }
        }

        private static void EnsureAndroidTarget()
        {
            if (EditorUserBuildSettings.activeBuildTarget != BuildTarget.Android)
            {
                Debug.Log("[BuildAndroid] switching active build target to Android…");
                EditorUserBuildSettings.SwitchActiveBuildTarget(BuildTargetGroup.Android, BuildTarget.Android);
            }
        }

        private static void ConfigureForDemo()
        {
            PlayerSettings.Android.minSdkVersion = AndroidSdkVersions.AndroidApiLevel25;
            // IL2CPP is required for ARM64 on Android — Mono backend only supports ARMv7.
            // Modern phones (Android 9+) only ship arm64-v8a, so IL2CPP is the only viable path.
            PlayerSettings.SetScriptingBackend(NamedBuildTarget.Android, ScriptingImplementation.IL2CPP);
            PlayerSettings.Android.targetArchitectures = AndroidArchitecture.ARM64;
            PlayerSettings.defaultInterfaceOrientation = UIOrientation.AutoRotation;
            PlayerSettings.allowedAutorotateToPortrait = true;
            PlayerSettings.allowedAutorotateToPortraitUpsideDown = false;
            PlayerSettings.allowedAutorotateToLandscapeLeft = true;
            PlayerSettings.allowedAutorotateToLandscapeRight = true;
            EditorUserBuildSettings.development = true;
            EditorUserBuildSettings.allowDebugging = true;
        }

        private static string[] GetEnabledScenes()
        {
            var list = new List<string>();
            foreach (var scene in EditorBuildSettings.scenes)
            {
                if (scene.enabled && !string.IsNullOrEmpty(scene.path))
                {
                    list.Add(scene.path);
                }
            }
            return list.ToArray();
        }
    }
}
