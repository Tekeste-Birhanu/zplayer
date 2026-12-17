# Architecture

## 1. Overview

- **Application:** zplayer — a local-only Android audio and video player built to practice React Native and Expo.
- **Architecture style:** Single-process mobile client (React Native + Expo) interacting directly with Android `MediaStore`, local filesystem APIs, and ExoPlayer-backed Expo modules. No backend, server, or external database.
- **Deployment target:** Android APK / Android Development Build (`npx expo run:android` or EAS Build).
- **Container images:** Not required.
- **Key constraints:** Android 11+ Scoped Storage requires `MANAGE_EXTERNAL_STORAGE` (or `MediaStore` write requests) for modifying/deleting shared media files; native modules require an Android build rather than Expo Go.

## 2. Technology stack

| Area             | Choice                                                                                   | Notes |
| ---------------- | ---------------------------------------------------------------------------------------- | ----- |
| Mobile framework | React Native `0.88` + Expo SDK `58` (TypeScript)                                         | Local UI and native module bridge |
| UI & Gestures    | `@expo/vector-icons`, `react-native-safe-area-context`, `Animated` + `PanResponder`      | Custom `SeekBar`, native-driver animations, swipe HUD |
| Media scanning   | `expo-media-library/legacy`, `expo-video-thumbnails`, `@react-native-async-storage/async-storage` | Progressive `MediaStore` scan, lazy thumbnails, instant cache |
| Playback         | `expo-audio` (music) + `expo-video` (video)                                              | Official Expo SDK 58 ExoPlayer-backed modules |
| Device & Files   | `expo-file-system`, `expo-intent-launcher`, `expo-brightness`, `expo-screen-orientation` | Silent rename/delete, brightness & orientation control |
| Testing / Checks | `npx tsc --noEmit`, `npx expo-doctor`                                                    | TypeScript static check & Expo project diagnostics |

```text
+-----------------------------------+
|        zplayer UI (React Native)  |
|  Music / Video Tabs + Players     |
+-----------------+-----------------+
                  |
                  v
+-----------------------------------+
|    Expo / Native Media Bridge     |
|  MediaLibrary, Audio, Video, FS   |
+-----------------+-----------------+
                  |
                  v
+-----------------------------------+
|      Android OS (MediaStore)      |
|   Local Audio & Video Files       |
+-----------------------------------+
```

## 3. System boundaries

Everything runs locally on the user's Android device:
- **React Native JS layer:** Manages UI state (active tab, search/sort, active media, shuffle mode, modals) and delegates media scanning, caching, and file mutations to `src/services/mediaLibrary.ts`.
- **Native Android layer:** Handles `READ_MEDIA_AUDIO` / `READ_MEDIA_VIDEO` / `MANAGE_EXTERNAL_STORAGE` permissions, `MediaStore` queries, filesystem moves/deletes, brightness/orientation, and hardware-accelerated media decoding.

## 4. Modules and responsibilities

| Module / Area | Responsibility | Dependencies / Boundaries |
| --- | --- | --- |
| `App.tsx` | Root state, two-tab shell, `expo-audio` playback, library loading, and modal coordination | Keeps both tab lists mounted; delegates storage/media calls to `src/services/` |
| `src/services/mediaLibrary.ts` | `AsyncStorage` cache, progressive `MediaLibrary` scanning, lazy video thumbnails, silent rename/delete | Encapsulates all Android filesystem, permission, and thumbnail calls |
| `src/components/` | Memoized list screens, `SeekBar`, mini-player, full-screen audio/video players, and action modals | Pure UI + gesture/animation state; no direct `MediaLibrary` or `FileSystem` calls |
| `src/data/mockMedia.ts` | Shared `MusicTrack` / `VideoFile` types and web preview fallback data | Used on web where `MediaLibrary` is unavailable |
| `src/utils/format.ts` | Time (`MM:SS`) and short date (`MMM D`) formatting | Stateless utilities only |
| `src/theme.ts` | Centralized dark-first color tokens (`#0E0F13` background, `#FF8800` accent) | Shared across all components |

## 5. Repository structure

```text
zplayer/
├── App.tsx
├── app.json
├── assets/                     # App icon, adaptive icons, splash, favicon, brand-mark.png
├── docs/
│   ├── PRD.md
│   └── ARCHITECTURE.md
└── src/
    ├── theme.ts
    ├── data/
    │   └── mockMedia.ts
    ├── services/
    │   └── mediaLibrary.ts
    ├── utils/
    │   └── format.ts
    └── components/
        ├── FileActionModals.tsx
        ├── Icon.tsx
        ├── ListHeader.tsx
        ├── MediaArtwork.tsx
        ├── MiniPlayer.tsx
        ├── MusicListScreen.tsx
        ├── MusicPlayerModal.tsx
        ├── SeekBar.tsx
        ├── VideoListScreen.tsx
        └── VideoPlayerScreen.tsx
```

## 6. Key technical decisions

- **D-01 — State-driven tabs & overlays over nested navigators:** The app has only two tabs and two full-screen player overlays (`BackHandler`-integrated), avoiding router boilerplate and Android `<Modal>` stacking conflicts with `FileActionModals`.
- **D-02 — Extension-safe rename:** `FileActionModals` splits `baseName` and `extension` and validates forbidden filename characters so users cannot break file extensions.
- **D-03 — Expo Development Build / APK:** Because `MANAGE_EXTERNAL_STORAGE`, `expo-audio`, `expo-video`, and `expo-brightness` require native config, the app targets an Android build (`npx expo run:android` or EAS Build).
- **D-04 — `expo-audio` + `expo-video` for playback:** Chosen for clean SDK 58 compatibility and ExoPlayer-backed decoding without extra background service boilerplate.
- **D-05 — Silent file management via `MANAGE_EXTERNAL_STORAGE`:** Configured for personal APK use so rename and delete execute directly on disk via `expo-file-system` without per-file system confirmation popups.
- **D-06 — Cache-first progressive scanning:** `AsyncStorage` renders the previous library immediately on launch while `MediaLibrary` fetches an initial batch of 60 items per category and pages the rest in the background.

## 7. Security and privacy

- **Offline-only:** No network APIs, user accounts, or secrets exist in the app.
- **OS-enforced permissions:** File access, deletion, and renaming are gated by Android runtime media permissions (`READ_MEDIA_AUDIO`, `READ_MEDIA_VIDEO`) and user-granted "All files access" (`MANAGE_EXTERNAL_STORAGE`).
