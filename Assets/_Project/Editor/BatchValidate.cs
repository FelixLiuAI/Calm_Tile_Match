using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using FelixLiu.CalmTileMatch.Data;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;
using UnityEngine.UI;

namespace FelixLiu.CalmTileMatch.Editor
{
    public static class BatchValidate
    {
        private const string ScenesRoot = "Assets/_Project/Scenes";
        private const string LevelsRoot = "Assets/_Project/Resources/Levels";

        private static readonly string[] ExpectedScenes =
        {
            "00_Boot",
            "01_Menu",
            "02_Game",
            "03_Stats",
        };

        private static readonly (string scene, string buttonName, string methodName)[] ExpectedButtonBindings =
        {
            ("01_Menu", "StartButton", "StartGame"),
            ("01_Menu", "StatsButton", "OpenStats"),
            ("02_Game", "StatsButton", "OpenStats"),
            ("02_Game", "RestartButton", "RestartLevel"),
            ("02_Game", "BackButton", "ReturnToMenu"),
            ("03_Stats", "MenuButton", "ReturnToMenu"),
        };

        public static void Run()
        {
            var errors = new List<string>();
            var checks = 0;

            ValidateScenes(errors, ref checks);
            ValidateButtonBindings(errors, ref checks);
            ValidateLevelJsons(errors, ref checks);

            Debug.Log(string.Format("[BatchValidate] ran {0} checks, {1} errors.", checks, errors.Count));

            if (errors.Count > 0)
            {
                foreach (var error in errors)
                {
                    Debug.LogError("[BatchValidate] " + error);
                }
                EditorApplication.Exit(1);
                return;
            }

            Debug.Log("[BatchValidate] PASSED");
            EditorApplication.Exit(0);
        }

        private static void ValidateScenes(List<string> errors, ref int checks)
        {
            foreach (var sceneName in ExpectedScenes)
            {
                checks++;
                var path = string.Format("{0}/{1}.unity", ScenesRoot, sceneName);
                if (!File.Exists(path))
                {
                    errors.Add("Scene missing: " + path);
                    continue;
                }

                try
                {
                    var scene = EditorSceneManager.OpenScene(path, OpenSceneMode.Single);
                    if (!scene.IsValid())
                    {
                        errors.Add("Scene failed to load: " + path);
                    }
                }
                catch (Exception ex)
                {
                    errors.Add("Scene load threw: " + path + " : " + ex.Message);
                }
            }
        }

        private static void ValidateButtonBindings(List<string> errors, ref int checks)
        {
            foreach (var binding in ExpectedButtonBindings)
            {
                checks++;
                var path = string.Format("{0}/{1}.unity", ScenesRoot, binding.scene);
                var scene = EditorSceneManager.OpenScene(path, OpenSceneMode.Single);
                if (!scene.IsValid())
                {
                    errors.Add("Could not open scene to check button: " + path);
                    continue;
                }

                var button = FindButtonByName(binding.buttonName);
                if (button == null)
                {
                    errors.Add(string.Format("Button '{0}' not found in scene {1}.", binding.buttonName, binding.scene));
                    continue;
                }

                var calls = button.onClick.GetPersistentEventCount();
                if (calls == 0)
                {
                    errors.Add(string.Format("Button '{0}' in scene {1} has no persistent OnClick.", binding.buttonName, binding.scene));
                    continue;
                }

                var matched = false;
                for (var i = 0; i < calls; i++)
                {
                    if (button.onClick.GetPersistentMethodName(i) == binding.methodName)
                    {
                        matched = true;
                        break;
                    }
                }

                if (!matched)
                {
                    errors.Add(string.Format(
                        "Button '{0}' in scene {1} OnClick has no call to method '{2}'.",
                        binding.buttonName, binding.scene, binding.methodName));
                }
            }
        }

        private static void ValidateLevelJsons(List<string> errors, ref int checks)
        {
            if (!Directory.Exists(LevelsRoot))
            {
                errors.Add("Levels directory missing: " + LevelsRoot);
                return;
            }

            var files = Directory.GetFiles(LevelsRoot, "*.json", SearchOption.TopDirectoryOnly)
                .OrderBy(p => p)
                .ToArray();

            if (files.Length == 0)
            {
                errors.Add("No level JSON files found under " + LevelsRoot);
                return;
            }

            foreach (var file in files)
            {
                checks++;
                var raw = File.ReadAllText(file);
                LevelDefinition level;
                try
                {
                    level = JsonUtility.FromJson<LevelDefinition>(raw);
                }
                catch (Exception ex)
                {
                    errors.Add("Level JSON failed to parse: " + file + " : " + ex.Message);
                    continue;
                }

                if (level == null)
                {
                    errors.Add("Level JSON deserialized to null: " + file);
                    continue;
                }

                var levelErrors = level.Validate();
                foreach (var err in levelErrors)
                {
                    errors.Add(string.Format("{0}: {1}", Path.GetFileName(file), err));
                }

                if (level.tiles.Count != level.tileCount)
                {
                    errors.Add(string.Format(
                        "{0}: declared tileCount={1} but tiles.Count={2}.",
                        Path.GetFileName(file), level.tileCount, level.tiles.Count));
                }

                var typeCounts = new Dictionary<string, int>();
                foreach (var tile in level.tiles)
                {
                    if (string.IsNullOrEmpty(tile.type))
                    {
                        errors.Add(Path.GetFileName(file) + ": tile with empty type at (" + tile.x + "," + tile.y + "," + tile.z + ")");
                        continue;
                    }

                    typeCounts[tile.type] = typeCounts.TryGetValue(tile.type, out var c) ? c + 1 : 1;
                }

                foreach (var pair in typeCounts)
                {
                    if ((pair.Value % 2) != 0)
                    {
                        errors.Add(string.Format(
                            "{0}: tile type '{1}' has odd count {2} (must be even to be solvable).",
                            Path.GetFileName(file), pair.Key, pair.Value));
                    }
                }
            }
        }

        private static Button FindButtonByName(string name)
        {
            var roots = SceneManager.GetActiveScene().GetRootGameObjects();
            foreach (var root in roots)
            {
                var buttons = root.GetComponentsInChildren<Button>(true);
                foreach (var button in buttons)
                {
                    if (button.gameObject.name == name)
                    {
                        return button;
                    }
                }
            }
            return null;
        }
    }
}
