import JSZip from "jszip";
import {
  ORIGINAL_SUNA_KOTLIN,
  SUNA_ACTIVITY_MAIN_XML,
  SUNA_ANDROID_MANIFEST,
  SUNA_AUDIO_RING_VIEW_KT,
} from "../data/saathiScript";
import { triggerDownload } from "./snapshot";

const SETTINGS_GRADLE_KTS = `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "SonaAssistant"
include(":app")
`;

const ROOT_BUILD_GRADLE_KTS = `plugins {
    id("com.android.application") version "8.7.3" apply false
    id("org.jetbrains.kotlin.android") version "2.0.21" apply false
}
`;

const APP_BUILD_GRADLE_KTS = `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.example.suna"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.example.suna"
        minSdk = 24
        targetSdk = 35
        versionCode = 1
        versionName = "1.0"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}
`;

const GRADLE_PROPERTIES = `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=false
android.nonTransitiveRClass=true
`;

const STRINGS_XML = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">Sona</string>
</resources>
`;

const READY_BUILD_APK_WORKFLOW = `name: Build APK
on:
  workflow_dispatch:
  push:
    branches: [ main ]

jobs:
  apk:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: 17
      - uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: 8.10.2
      - name: Accept Android SDK licenses
        run: yes | sdkmanager --licenses > /dev/null 2>&1 || true
      - name: Build Debug APK
        run: gradle assembleDebug
      - uses: actions/upload-artifact@v4
        with:
          name: Sona-APK
          path: app/build/outputs/apk/debug/app-debug.apk
`;

const PROJECT_README = `# Sona Assistant (Android)

Ready-to-build Android project with:
- \`app/src/main/java/com/example/suna/MainActivity.kt\` — Wake word ("Sona" / "सोना"), voice commands, torch, alarm, call, volume, YouTube, Google search, and \`turnEverythingOff()\`.
- \`app/src/main/java/com/example/suna/SonaAudioRingView.kt\` — Circular animated audio ring reacting to speaking/listening.
- \`app/src/main/res/layout/activity_main.xml\` — Mobile home screen layout.
- \`app/src/main/AndroidManifest.xml\` — Permissions & \`<queries>\`.
- \`.github/workflows/build-apk.yml\` — GitHub Actions workflow to build \`app-debug.apk\`.

## Build APK using GitHub Actions (No Android Studio needed)
1. Extract this ZIP and upload all files (including the \`.github\` folder) to a GitHub repository (e.g., \`SonaAssistant\`).
2. Open the repo on GitHub → **Actions** tab → **Build APK** → **Run workflow** (it also runs automatically on push to \`main\`).
3. When the green checkmark finishes, open the run → download the **Sona-APK** artifact → unzip it and install \`app-debug.apk\` on your Android phone.
`;

export async function downloadAndroidProjectZip(): Promise<void> {
  const zip = new JSZip();

  zip.file("settings.gradle.kts", SETTINGS_GRADLE_KTS);
  zip.file("build.gradle.kts", ROOT_BUILD_GRADLE_KTS);
  zip.file("gradle.properties", GRADLE_PROPERTIES);
  zip.file("README.md", PROJECT_README);
  zip.file(".github/workflows/build-apk.yml", READY_BUILD_APK_WORKFLOW);

  zip.file("app/build.gradle.kts", APP_BUILD_GRADLE_KTS);
  zip.file("app/src/main/AndroidManifest.xml", SUNA_ANDROID_MANIFEST);
  zip.file("app/src/main/java/com/example/suna/MainActivity.kt", ORIGINAL_SUNA_KOTLIN);
  zip.file("app/src/main/java/com/example/suna/SonaAudioRingView.kt", SUNA_AUDIO_RING_VIEW_KT);
  zip.file("app/src/main/res/layout/activity_main.xml", SUNA_ACTIVITY_MAIN_XML);
  zip.file("app/src/main/res/values/strings.xml", STRINGS_XML);

  const blob = await zip.generateAsync({ type: "blob" });
  const url = URL.createObjectURL(blob);
  triggerDownload(url, "SonaAssistant-Android.zip");
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
