import AsyncStorage from "@react-native-async-storage/async-storage";
import { Directory, File } from "expo-file-system";
import * as IntentLauncher from "expo-intent-launcher";
import * as MediaLibrary from "expo-media-library/legacy";
import * as VideoThumbnails from "expo-video-thumbnails";
import { Platform } from "react-native";
import type { MusicTrack, VideoFile } from "../data/mockMedia";

const CACHE_KEY_MUSIC = "@zplayer/cache/music_v1";
const CACHE_KEY_VIDEO = "@zplayer/cache/video_v1";
const CACHE_KEY_THUMBS = "@zplayer/cache/thumbs_v1";
const ACCENT = "#FF8800";

const thumbnailCache = new Map<string, string>();
const pendingThumbnails = new Map<string, Promise<string | null>>();
const sizeCache = new Map<string, string>();
let thumbsHydrated = false;

function toIsoDate(timestampMs: number): string {
  const d = new Date(timestampMs || Date.now());
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function formatFileSize(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function mapAudioAsset(asset: MediaLibrary.Asset): MusicTrack {
  return {
    id: asset.id,
    name: asset.filename || "Unknown Audio",
    uri: asset.uri,
    duration: Math.max(0, Math.round(asset.duration || 0)),
    size: sizeCache.get(asset.uri) ?? "",
    date: toIsoDate(asset.creationTime || asset.modificationTime),
    color: ACCENT,
  };
}

function mapVideoAsset(asset: MediaLibrary.Asset): VideoFile {
  return {
    id: asset.id,
    name: asset.filename || "Unknown Video",
    uri: asset.uri,
    duration: Math.max(0, Math.round(asset.duration || 0)),
    size: sizeCache.get(asset.uri) ?? "",
    date: toIsoDate(asset.creationTime || asset.modificationTime),
    color: ACCENT,
    thumbnailUri: thumbnailCache.get(asset.uri),
  };
}

async function hydrateThumbnailCache(): Promise<void> {
  if (thumbsHydrated) return;
  thumbsHydrated = true;
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY_THUMBS);
    if (!raw) return;
    const entries = JSON.parse(raw) as Record<string, string>;
    for (const [k, v] of Object.entries(entries)) {
      if (v) thumbnailCache.set(k, v);
    }
  } catch {
    // Ignore malformed cache
  }
}

let persistThumbTimer: ReturnType<typeof setTimeout> | null = null;
function schedulePersistThumbnails(): void {
  if (persistThumbTimer) clearTimeout(persistThumbTimer);
  persistThumbTimer = setTimeout(() => {
    const obj: Record<string, string> = {};
    let count = 0;
    for (const [k, v] of thumbnailCache.entries()) {
      obj[k] = v;
      count++;
      if (count >= 300) break;
    }
    AsyncStorage.setItem(CACHE_KEY_THUMBS, JSON.stringify(obj)).catch(() => {});
  }, 800);
}

export async function resolveMediaSize(uri: string): Promise<string> {
  if (!uri || Platform.OS === "web") return "";
  const cached = sizeCache.get(uri);
  if (cached !== undefined) return cached;
  try {
    const file = new File(uri);
    const formatted = formatFileSize(file.size);
    sizeCache.set(uri, formatted);
    return formatted;
  } catch {
    sizeCache.set(uri, "");
    return "";
  }
}

export async function loadCachedMedia(): Promise<{
  music: MusicTrack[];
  videos: VideoFile[];
}> {
  await hydrateThumbnailCache();
  try {
    const [rawMusic, rawVideos] = await Promise.all([
      AsyncStorage.getItem(CACHE_KEY_MUSIC),
      AsyncStorage.getItem(CACHE_KEY_VIDEO),
    ]);
    const music = rawMusic ? (JSON.parse(rawMusic) as MusicTrack[]) : [];
    const videos = rawVideos ? (JSON.parse(rawVideos) as VideoFile[]) : [];
    return {
      music,
      videos: videos.map((v) => ({
        ...v,
        thumbnailUri: v.thumbnailUri || thumbnailCache.get(v.uri),
      })),
    };
  } catch {
    return { music: [], videos: [] };
  }
}

export async function saveCachedMedia(
  music: MusicTrack[],
  videos: VideoFile[],
): Promise<void> {
  try {
    await Promise.all([
      AsyncStorage.setItem(CACHE_KEY_MUSIC, JSON.stringify(music)),
      AsyncStorage.setItem(CACHE_KEY_VIDEO, JSON.stringify(videos)),
    ]);
  } catch {
    // Ignore storage quota or serialization errors
  }
}

export async function requestMediaPermissions(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  try {
    const existing = await MediaLibrary.getPermissionsAsync(false, [
      "audio",
      "video",
    ]);
    if (existing.granted) return true;
    const requested = await MediaLibrary.requestPermissionsAsync(false, [
      "audio",
      "video",
    ]);
    return requested.granted;
  } catch {
    return false;
  }
}

async function fetchCategoryProgressive(
  mediaType: MediaLibrary.MediaTypeValue,
  onFirstBatch: (assets: MediaLibrary.Asset[]) => void,
  onComplete: (assets: MediaLibrary.Asset[]) => void,
): Promise<void> {
  const firstPage = await MediaLibrary.getAssetsAsync({
    mediaType,
    first: 60,
    sortBy: [[MediaLibrary.SortBy.creationTime, false]],
  });

  const collected = [...firstPage.assets];
  onFirstBatch(collected);

  let hasNextPage = firstPage.hasNextPage;
  let endCursor = firstPage.endCursor;

  while (hasNextPage && endCursor) {
    const page = await MediaLibrary.getAssetsAsync({
      mediaType,
      first: 150,
      after: endCursor,
      sortBy: [[MediaLibrary.SortBy.creationTime, false]],
    });
    collected.push(...page.assets);
    hasNextPage = page.hasNextPage;
    endCursor = page.endCursor;
  }

  onComplete(collected);
}

export async function scanDeviceMedia({
  onMusicUpdate,
  onVideoUpdate,
}: {
  onMusicUpdate: (music: MusicTrack[], isComplete: boolean) => void;
  onVideoUpdate: (videos: VideoFile[], isComplete: boolean) => void;
}): Promise<{ music: MusicTrack[]; videos: VideoFile[] }> {
  await hydrateThumbnailCache();
  let latestMusic: MusicTrack[] = [];
  let latestVideos: VideoFile[] = [];

  await Promise.all([
    fetchCategoryProgressive(
      MediaLibrary.MediaType.audio,
      (assets) => {
        latestMusic = assets.map(mapAudioAsset);
        onMusicUpdate(latestMusic, false);
      },
      (assets) => {
        latestMusic = assets.map(mapAudioAsset);
        onMusicUpdate(latestMusic, true);
      },
    ),
    fetchCategoryProgressive(
      MediaLibrary.MediaType.video,
      (assets) => {
        latestVideos = assets.map(mapVideoAsset);
        onVideoUpdate(latestVideos, false);
      },
      (assets) => {
        latestVideos = assets.map(mapVideoAsset);
        onVideoUpdate(latestVideos, true);
      },
    ),
  ]);

  await saveCachedMedia(latestMusic, latestVideos);
  return { music: latestMusic, videos: latestVideos };
}

export async function getVideoThumbnail(uri: string): Promise<string | null> {
  if (!uri || Platform.OS === "web") return null;
  await hydrateThumbnailCache();
  const cached = thumbnailCache.get(uri);
  if (cached) return cached;

  const inflight = pendingThumbnails.get(uri);
  if (inflight) return inflight;

  const task = VideoThumbnails.getThumbnailAsync(uri, {
    time: 1500,
    quality: 0.6,
  })
    .then(({ uri: thumbUri }) => {
      thumbnailCache.set(uri, thumbUri);
      schedulePersistThumbnails();
      pendingThumbnails.delete(uri);
      return thumbUri;
    })
    .catch(() => {
      pendingThumbnails.delete(uri);
      return null;
    });

  pendingThumbnails.set(uri, task);
  return task;
}

async function resolveLocalFileUri(id: string, fallbackUri: string): Promise<string> {
  try {
    const info = await MediaLibrary.getAssetInfoAsync(id);
    return info.localUri || info.uri || fallbackUri;
  } catch {
    return fallbackUri;
  }
}

export async function openAllFilesAccessSettings(): Promise<void> {
  if (Platform.OS !== "android") return;
  try {
    await IntentLauncher.startActivityAsync(
      "android.settings.MANAGE_APP_ALL_FILES_ACCESS_PERMISSION",
      { data: "package:com.zplayer.app" },
    );
  } catch {
    await IntentLauncher.startActivityAsync(
      "android.settings.MANAGE_ALL_FILES_ACCESS_PERMISSION",
    ).catch(() => {});
  }
}

export async function renameMediaAsset(
  id: string,
  currentUri: string,
  nextFilename: string,
): Promise<
  | { ok: true; newUri: string; newName: string }
  | { ok: false; needsAllFilesAccess: boolean; message: string }
> {
  if (Platform.OS === "web" || !currentUri) {
    return { ok: true, newUri: currentUri, newName: nextFilename };
  }

  try {
    const localUri = await resolveLocalFileUri(id, currentUri);
    const sourceFile = new File(localUri);
    const parentPath = localUri.slice(0, localUri.lastIndexOf("/"));
    const targetFile = new File(new Directory(parentPath), nextFilename);

    sourceFile.move(targetFile);
    return { ok: true, newUri: targetFile.uri, newName: nextFilename };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to rename file.";
    const needsAllFilesAccess =
      /permission|eacces|denied|operation not permitted/i.test(message);
    return { ok: false, needsAllFilesAccess, message };
  }
}

export async function deleteMediaAsset(
  id: string,
  currentUri: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  if (Platform.OS === "web" || !currentUri) {
    return { ok: true };
  }

  try {
    const localUri = await resolveLocalFileUri(id, currentUri);
    if (localUri.startsWith("file://")) {
      const file = new File(localUri);
      if (file.exists) {
        file.delete();
        return { ok: true };
      }
    }
  } catch {
    // Fall back to MediaLibrary deletion if direct file deletion is restricted
  }

  try {
    const deleted = await MediaLibrary.deleteAssetsAsync([id]);
    if (deleted) return { ok: true };
    return { ok: false, message: "File could not be deleted." };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to delete file.",
    };
  }
}
