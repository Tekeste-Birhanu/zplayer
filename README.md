# zplayer

A minimal, dark-first local media player for Android built with React Native and Expo to practice and explore React Native mobile development. It scans audio and video files on the device and provides a clean two-tab interface with gesture-driven playback and file management.

## Features

- **Two-tab library:** Compact **Music** list and 2-column **Video** grid with search and sorting (`Name`, `Date`, `Duration`), backed by `AsyncStorage` caching for instant startup.
- **Music playback:** Persistent mini-player bar (Previous, Play/Pause, Next) and full-screen player modal with 60fps seekbar, ±10s skip, sort-aligned queue, and **In order / Shuffle** toggle.
- **Video playback:** Full-screen video player with tap-to-toggle overlay controls, VLC-style horizontal seekbar, floating portrait/landscape orientation toggle, and swipe gestures (left-half vertical = brightness, right-half vertical = volume, horizontal = seek).
- **File management:** Extension-preserving **Rename** and **Delete** from any list item or player screen, supporting silent on-disk operations via Android's **All files access** (`MANAGE_EXTERNAL_STORAGE`).

## Documentation

- [Product requirements](docs/PRD.md)
- [Architecture](docs/ARCHITECTURE.md)

## Tech stack

- **Mobile framework:** React Native `0.88` + Expo SDK `58` (TypeScript)
- **Media & playback:** `expo-media-library`, `expo-audio`, `expo-video`, `expo-video-thumbnails`
- **Device & storage:** `expo-file-system`, `@react-native-async-storage/async-storage`, `expo-brightness`, `expo-screen-orientation`, `expo-intent-launcher`
- **UI & icons:** `@expo/vector-icons`, `react-native-safe-area-context`, custom `Animated` `SeekBar`

## Setup

1. Install dependencies:
   ```powershell
   npm install
   ```
2. Start the Expo dev server (UI preview with mock data on web/Expo Go):
   ```powershell
   npx expo start
   ```
3. Build and run on Android (required for native media scanning, playback, and `MANAGE_EXTERNAL_STORAGE`):
   ```powershell
   npx expo run:android
   ```
   Or build an installable APK with EAS:
   ```powershell
   npx eas-cli@latest build --platform android --profile preview
   ```

## Common commands

| Task          | Command              |
| ------------- | -------------------- |
| Install deps  | `npm install`        |
| Start dev     | `npx expo start`     |
| Run Android   | `npx expo run:android` |
| Type-check    | `npx tsc --noEmit`   |
| Expo checks   | `npx expo-doctor`    |

## Known limitations

- **Supported formats:** Uses Android's ExoPlayer (`expo-audio` / `expo-video`), covering standard formats (`.mp3`, `.m4a`, `.wav`, `.flac`, `.mp4`, `.mkv`, `.webm`). Legacy formats like `.avi`, `.flv`, or AC3/DTS audio tracks require an FFmpeg/VLC decoder.
- **Silent rename/delete:** Requires granting **All files access** to `zplayer` in Android Settings and running a native Android build (not Expo Go).
