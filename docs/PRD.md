# Product Requirements Document

## 1. Overview

- **Product:** zplayer
- **Purpose:** Built as a hands-on project to practice and try React Native (with Expo and TypeScript) by creating a real, usable Android app.
- **Summary:** A simple, offline-first Android media player for browsing, playing, renaming, and deleting local music and video files.
- **Target users:** Android users who keep local audio and video files on their device and want a fast, clutter-free player without ads, streaming feeds, or cloud accounts.
- **Problem:** Many built-in or Play Store media players are bloated with ads, online recommendations, or complex folder trees. Users who just want a clean Music tab, a Video tab, basic controls, and quick rename/delete tools have few minimal options.

## 2. Goals and scope

- **Goals:**
  - Practice React Native UI, animations, gesture handling, and native Android module integration with Expo.
  - Browse local audio and video files immediately on app launch.
  - Play audio and video smoothly with intuitive controls and gestures.
  - Rename and delete media files safely without accidentally breaking file extensions.
- **In-scope features:**
  - Two bottom tabs: **Music** (compact list) and **Video** (2-column grid with lazy thumbnails).
  - Search by filename and sort by `Name`, `Date`, or `Duration`.
  - Music mini-player bar (Previous, Play/Pause, Next) + full-screen Music player modal (seekbar, ±10s skip, Next/Previous, In-order/Shuffle toggle).
  - Video player screen with tap-to-toggle overlay controls, VLC-style horizontal seekbar, floating portrait/landscape toggle, and swipe gestures (left = brightness, right = volume, horizontal = seek).
  - Rename modal (extension-preserving) and Delete confirmation dialog.
- **Out of scope:**
  - Online streaming, user accounts, cloud sync, playlists, equalizers, or iOS distribution.
- **Constraints:**
  - Android-focused, built with Expo SDK 58 (TypeScript).
  - Targets a personal Android APK / development build to support `MANAGE_EXTERNAL_STORAGE` for silent file rename/delete.

## 3. User journeys

- **J-01 — Listen to music:** Open Music tab → search/sort or tap a track → control playback from the mini-player or expand the full-screen player for seek, ±10s skip, Next/Previous (following active sort order), and Shuffle toggle.
- **J-02 — Watch a video:** Switch to Video tab → tap a video card in the 2-column grid → watch full-screen with tap-to-toggle controls, floating landscape/portrait button, and swipe gestures for brightness, volume, and seeking.
- **J-03 — Manage a file:** Tap `⋮` on any audio/video item or inside a player → choose **Rename** (edit base name while keeping extension) or **Delete** (confirm removal).

## 4. Functional requirements

| ID   | Requirement               | Acceptance criteria |
| ---- | ------------------------- | ------------------- |
| F-01 | Scan local media          | App loads cached media immediately on launch, requests Android media permissions (`READ_MEDIA_AUDIO` / `READ_MEDIA_VIDEO`), and scans device audio and video files progressively. |
| F-02 | Search and sort           | Typing in the search bar filters the active tab by filename and updates the item count; tapping Sort cycles `Name`, `Date`, and `Duration`. |
| F-03 | Music playback & order    | Tapping a track starts playback and shows the mini-player (Previous, Play/Pause, Next, progress bar). Next/Previous and auto-advance follow the active sort order unless Shuffle is enabled; switching tracks updates the open player without re-running the open transition. |
| F-04 | Video playback & gestures | Tapping a video opens the full-screen video player and pauses active music; tapping the video toggles overlay controls; vertical swipe on left/right adjusts brightness/volume; horizontal swipe seeks; floating rotate button toggles portrait/landscape. |
| F-05 | Seek and skip             | Dragging the seekbar or tapping ±10s updates playback position within `[0, duration]`. |
| F-06 | Rename file               | Rename modal pre-fills filename without extension, validates invalid filename characters, displays the locked extension, and renames the file on disk and in the list/cache on Save. |
| F-07 | Delete file               | Delete shows a confirmation dialog with the filename and removes the file from device storage, cache, and the UI list (closing the player if that file was active). |

## 5. Non-functional requirements

- **Performance:** Instant startup via local cache, memoized list rows/cards with `FlatList` tuning, lazy video thumbnail generation, and native-driver (`useNativeDriver: true`) animations/scrubbing.
- **Privacy:** 100% offline; no telemetry, analytics, or network calls.
- **Reliability:** Graceful handling if media permission is denied (retry banner) or if "All files access" is not yet granted (prompts to open Android Settings).

## 6. Assumptions and decisions

- **Assumptions:** Users store audio and video in standard Android media directories indexed by `MediaStore`.
- **Resolved decisions:**
  1. **Music & video playback:** Use `expo-audio` for music and `expo-video` for video (official SDK 58 ExoPlayer-backed modules).
  2. **Android rename & delete:** Use `MANAGE_EXTERNAL_STORAGE` ("All files access") for silent rename/delete without per-file system confirmation popups (targeted for personal APK use).

## 7. Definition of ready

- [x] The problem, target users, and scope are clear enough to begin.
- [x] Requirements have clear, testable acceptance criteria.
- [x] Open decisions for playback libraries and Android permission model are confirmed.
