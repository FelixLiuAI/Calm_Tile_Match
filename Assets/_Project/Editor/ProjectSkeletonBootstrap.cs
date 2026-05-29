using System.IO;
using FelixLiu.CalmTileMatch.Core;
using FelixLiu.CalmTileMatch.Services;
using FelixLiu.CalmTileMatch.UI;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.SceneManagement;
using UnityEngine.UI;

namespace FelixLiu.CalmTileMatch.Editor
{
    public static class ProjectSkeletonBootstrap
    {
        private const string ScenesFolder = "Assets/_Project/Scenes";
        private const string SettingsFolder = "Assets/_Project/Settings";
        private const string AppSettingsAssetPath = SettingsFolder + "/AppSettings.asset";
        private static readonly Color BackgroundColor = new Color32(241, 236, 229, 255);
        private static readonly Color PanelColor = new Color32(255, 252, 247, 235);
        private static readonly Color AccentColor = new Color32(93, 126, 99, 255);
        private static readonly Color SecondaryColor = new Color32(107, 132, 150, 255);
        private static readonly Color TextColor = new Color32(52, 59, 64, 255);

        [MenuItem("Tools/Calm Tile Match/Refresh P0 Scene UI")]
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
            ConfigureDefaultSceneObjects();

            if (controllerType != null)
            {
                var root = new GameObject(sceneName + "_Root");
                var component = root.AddComponent(controllerType);
                BuildSceneUi(sceneName, root, component);
            }

            EditorSceneManager.SaveScene(scene, scenePath);
        }

        private static void ConfigureDefaultSceneObjects()
        {
            var camera = Object.FindFirstObjectByType<Camera>();
            if (camera != null)
            {
                camera.clearFlags = CameraClearFlags.SolidColor;
                camera.backgroundColor = BackgroundColor;
                camera.transform.position = new Vector3(0f, 0f, -10f);
            }
        }

        private static void BuildSceneUi(string sceneName, GameObject root, Component controller)
        {
            EnsureEventSystem();

            var canvas = CreateCanvas(root.transform, sceneName + "_Canvas");
            CreateBackdrop(canvas.transform, sceneName + "_Backdrop");

            if (sceneName == SceneIds.Menu)
            {
                BuildMenuUi(canvas.transform, controller as MenuSceneController);
                return;
            }

            if (sceneName == SceneIds.Game)
            {
                BuildGameUi(canvas.transform, controller as GameSceneController);
                return;
            }

            if (sceneName == SceneIds.Stats)
            {
                BuildStatsUi(canvas.transform, controller as StatsSceneController);
            }
        }

        private static void EnsureEventSystem()
        {
            if (Object.FindFirstObjectByType<EventSystem>() != null)
            {
                return;
            }

            var eventSystem = new GameObject("EventSystem");
            eventSystem.AddComponent<EventSystem>();
            eventSystem.AddComponent<StandaloneInputModule>();
        }

        private static Canvas CreateCanvas(Transform parent, string name)
        {
            var canvasObject = new GameObject(name);
            canvasObject.transform.SetParent(parent, false);

            var canvas = canvasObject.AddComponent<Canvas>();
            canvas.renderMode = RenderMode.ScreenSpaceOverlay;
            canvasObject.AddComponent<CanvasScaler>().uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
            canvasObject.AddComponent<GraphicRaycaster>();
            return canvas;
        }

        private static void CreateBackdrop(Transform parent, string name)
        {
            var background = CreateUiObject(name, parent);
            var image = background.AddComponent<Image>();
            image.color = BackgroundColor;

            var rect = background.GetComponent<RectTransform>();
            rect.anchorMin = Vector2.zero;
            rect.anchorMax = Vector2.one;
            rect.offsetMin = Vector2.zero;
            rect.offsetMax = Vector2.zero;
        }

        private static void BuildMenuUi(Transform parent, MenuSceneController controller)
        {
            var panel = CreatePanel(parent, "MenuPanel", new Vector2(760f, 540f));
            SetAnchoredPosition(panel, new Vector2(0f, 0f));

            CreateLabel(panel, "Title", "Calm Tile Match", 52, FontStyle.Bold, new Vector2(0f, 140f), new Vector2(600f, 70f));
            CreateLabel(panel, "Subtitle", "A calm tile-matching prototype.", 24, FontStyle.Normal, new Vector2(0f, 78f), new Vector2(520f, 40f));
            CreateLabel(panel, "Body", "This P0 shell already boots, changes scenes, and is ready for level wiring.", 20, FontStyle.Normal, new Vector2(0f, 24f), new Vector2(600f, 60f));

            var startButton = CreateButton(panel, "StartButton", "Start", new Vector2(0f, -70f), new Vector2(260f, 64f), AccentColor);
            startButton.onClick.AddListener(controller.StartGame);

            var statsButton = CreateButton(panel, "StatsButton", "Mind Stats", new Vector2(0f, -150f), new Vector2(260f, 64f), SecondaryColor);
            statsButton.onClick.AddListener(controller.OpenStats);

            CreateLabel(parent, "Footer", "MVP skeleton ready for UI polish and level hookup.", 18, FontStyle.Italic, new Vector2(0f, -300f), new Vector2(520f, 30f));
        }

        private static void BuildGameUi(Transform parent, GameSceneController controller)
        {
            var topBar = CreatePanel(parent, "TopBar", new Vector2(1080f, 120f));
            SetAnchoredPosition(topBar, new Vector2(0f, 260f));

            var title = CreateLabel(topBar, "LevelTitle", "Level L0001", 34, FontStyle.Bold, new Vector2(0f, 18f), new Vector2(420f, 40f));
            var status = CreateLabel(topBar, "Status", "Gameplay board and tile logic are the next P0 step.", 20, FontStyle.Normal, new Vector2(0f, -22f), new Vector2(620f, 30f));

            var playfield = CreatePanel(parent, "BoardPlaceholder", new Vector2(920f, 420f));
            SetAnchoredPosition(playfield, new Vector2(0f, -10f));
            CreateLabel(playfield, "BoardHint", "Board placeholder\nL0001 JSON hookup goes here next.", 28, FontStyle.Bold, new Vector2(0f, 0f), new Vector2(520f, 110f));

            var backButton = CreateButton(parent, "BackButton", "Menu", new Vector2(-290f, -285f), new Vector2(180f, 56f), SecondaryColor);
            backButton.onClick.AddListener(controller.ReturnToMenu);

            var restartButton = CreateButton(parent, "RestartButton", "Restart", new Vector2(0f, -285f), new Vector2(180f, 56f), AccentColor);
            restartButton.onClick.AddListener(controller.RestartLevel);

            var statsButton = CreateButton(parent, "StatsButton", "Stats", new Vector2(290f, -285f), new Vector2(180f, 56f), SecondaryColor);
            statsButton.onClick.AddListener(controller.OpenStats);

            AssignObjectReference(controller, "levelTitleText", title);
            AssignObjectReference(controller, "statusText", status);
            AssignObjectReference(controller, "boardRoot", playfield);
        }

        private static void BuildStatsUi(Transform parent, StatsSceneController controller)
        {
            var panel = CreatePanel(parent, "StatsPanel", new Vector2(860f, 520f));
            SetAnchoredPosition(panel, new Vector2(0f, 0f));

            CreateLabel(panel, "Title", "Mind Stats", 46, FontStyle.Bold, new Vector2(0f, 150f), new Vector2(500f, 60f));
            CreateLabel(panel, "Body", "This placeholder is ready for streaks, sessions, focus minutes, and weekly insights.", 24, FontStyle.Normal, new Vector2(0f, 60f), new Vector2(620f, 100f));
            CreateLabel(panel, "Metrics", "Sessions: --\nSolved Levels: --\nCurrent Streak: --", 28, FontStyle.Bold, new Vector2(0f, -30f), new Vector2(360f, 130f));

            var menuButton = CreateButton(panel, "MenuButton", "Back to Menu", new Vector2(0f, -165f), new Vector2(260f, 60f), AccentColor);
            menuButton.onClick.AddListener(controller.ReturnToMenu);
        }

        private static RectTransform CreatePanel(Transform parent, string name, Vector2 size)
        {
            var panel = CreateUiObject(name, parent);
            var image = panel.AddComponent<Image>();
            image.color = PanelColor;
            image.raycastTarget = false;

            var rect = panel.GetComponent<RectTransform>();
            rect.sizeDelta = size;
            return rect;
        }

        private static Text CreateLabel(Transform parent, string name, string content, int fontSize, FontStyle style, Vector2 anchoredPosition, Vector2 size)
        {
            var labelObject = CreateUiObject(name, parent);
            var label = labelObject.AddComponent<Text>();
            label.text = content;
            label.font = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf");
            label.fontSize = fontSize;
            label.fontStyle = style;
            label.color = TextColor;
            label.alignment = TextAnchor.MiddleCenter;
            label.horizontalOverflow = HorizontalWrapMode.Wrap;
            label.verticalOverflow = VerticalWrapMode.Overflow;

            var rect = labelObject.GetComponent<RectTransform>();
            rect.sizeDelta = size;
            rect.anchoredPosition = anchoredPosition;
            return label;
        }

        private static Button CreateButton(Transform parent, string name, string label, Vector2 anchoredPosition, Vector2 size, Color fillColor)
        {
            var buttonObject = CreateUiObject(name, parent);
            var image = buttonObject.AddComponent<Image>();
            image.color = fillColor;

            var button = buttonObject.AddComponent<Button>();
            var colors = button.colors;
            colors.normalColor = fillColor;
            colors.highlightedColor = Lighten(fillColor, 0.08f);
            colors.pressedColor = Darken(fillColor, 0.08f);
            colors.selectedColor = colors.highlightedColor;
            button.colors = colors;

            var rect = buttonObject.GetComponent<RectTransform>();
            rect.sizeDelta = size;
            rect.anchoredPosition = anchoredPosition;

            var labelText = CreateLabel(buttonObject.transform, "Label", label, 24, FontStyle.Bold, Vector2.zero, size);
            labelText.color = Color.white;
            return button;
        }

        private static GameObject CreateUiObject(string name, Transform parent)
        {
            var gameObject = new GameObject(name, typeof(RectTransform));
            gameObject.transform.SetParent(parent, false);
            return gameObject;
        }

        private static void SetAnchoredPosition(RectTransform rectTransform, Vector2 anchoredPosition)
        {
            rectTransform.anchorMin = new Vector2(0.5f, 0.5f);
            rectTransform.anchorMax = new Vector2(0.5f, 0.5f);
            rectTransform.pivot = new Vector2(0.5f, 0.5f);
            rectTransform.anchoredPosition = anchoredPosition;
        }

        private static void AssignObjectReference(Object target, string fieldName, Object value)
        {
            var serializedObject = new SerializedObject(target);
            var property = serializedObject.FindProperty(fieldName);
            if (property == null)
            {
                return;
            }

            property.objectReferenceValue = value;
            serializedObject.ApplyModifiedPropertiesWithoutUndo();
        }

        private static Color Lighten(Color color, float amount)
        {
            return new Color(
                Mathf.Clamp01(color.r + amount),
                Mathf.Clamp01(color.g + amount),
                Mathf.Clamp01(color.b + amount),
                color.a);
        }

        private static Color Darken(Color color, float amount)
        {
            return new Color(
                Mathf.Clamp01(color.r - amount),
                Mathf.Clamp01(color.g - amount),
                Mathf.Clamp01(color.b - amount),
                color.a);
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
