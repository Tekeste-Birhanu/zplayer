import {
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
} from "expo-audio";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import FileActionModals, {
  type ActionTarget,
} from "./src/components/FileActionModals";
import Icon from "./src/components/Icon";
import type { SortMode } from "./src/components/ListHeader";
import MiniPlayer from "./src/components/MiniPlayer";
import MusicListScreen from "./src/components/MusicListScreen";
import MusicPlayerModal from "./src/components/MusicPlayerModal";
import VideoListScreen from "./src/components/VideoListScreen";
import VideoPlayerScreen from "./src/components/VideoPlayerScreen";
import {
  mockMusic,
  mockVideos,
  type MusicTrack,
  type VideoFile,
} from "./src/data/mockMedia";
import {
  deleteMediaAsset,
  loadCachedMedia,
  openAllFilesAccessSettings,
  renameMediaAsset,
  requestMediaPermissions,
  saveCachedMedia,
  scanDeviceMedia,
} from "./src/services/mediaLibrary";
import { colors } from "./src/theme";

type Tab = "music" | "video";

export default function App() {
  const [tab, setTab] = useState<Tab>("music");
  const [music, setMusic] = useState<MusicTrack[]>(
    Platform.OS === "web" ? mockMusic : [],
  );
  const [videos, setVideos] = useState<VideoFile[]>(
    Platform.OS === "web" ? mockVideos : [],
  );
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [musicSort, setMusicSort] = useState<SortMode>("Date");
  const [musicShuffled, setMusicShuffled] = useState(false);

  const [selectedMusicId, setSelectedMusicId] = useState<string | null>(null);
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(null);
  const [musicOpen, setMusicOpen] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [musicPosition, setMusicPosition] = useState(0);
  const [videoPosition, setVideoPosition] = useState(0);
  const [volume, setVolume] = useState(74);
  const [actionTarget, setActionTarget] = useState<ActionTarget | null>(null);
  const tabAnim = useRef(new Animated.Value(1)).current;

  const audioPlayer = useAudioPlayer(null, { updateInterval: 250 });
  const audioStatus = useAudioPlayerStatus(audioPlayer);
  const lastAudioUriRef = useRef<string | null>(null);

  const loadLibrary = useCallback(async () => {
    if (Platform.OS === "web") return;

    const cached = await loadCachedMedia();
    if (cached.music.length > 0 || cached.videos.length > 0) {
      setMusic(cached.music);
      setVideos(cached.videos);
    }

    const granted = await requestMediaPermissions();
    if (!granted) {
      setPermissionDenied(true);
      return;
    }

    setPermissionDenied(false);
    await scanDeviceMedia({
      onUpdate: (nextMusic, nextVideos) => {
        if (nextMusic.length > 0) setMusic(nextMusic);
        if (nextVideos.length > 0) setVideos(nextVideos);
      },
    });
  }, []);

  useEffect(() => {
    setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: "doNotMix",
    }).catch(() => {});
    loadLibrary();
  }, [loadLibrary]);

  useEffect(() => {
    tabAnim.setValue(0);
    Animated.timing(tabAnim, {
      toValue: 1,
      duration: 200,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [tab, tabAnim]);

  const sortedMusic = useMemo(() => {
    return [...music].sort((a, b) =>
      musicSort === "Name"
        ? a.name.localeCompare(b.name)
        : musicSort === "Duration"
          ? b.duration - a.duration
          : b.date.localeCompare(a.date),
    );
  }, [music, musicSort]);

  const selectedMusic = useMemo(
    () => sortedMusic.find((item) => item.id === selectedMusicId) ?? null,
    [sortedMusic, selectedMusicId],
  );
  const selectedVideo = useMemo(
    () => videos.find((item) => item.id === selectedVideoId) ?? null,
    [videos, selectedVideoId],
  );

  // Sync selected audio URI into expo-audio player
  useEffect(() => {
    const uri = selectedMusic?.uri || null;
    if (!uri) {
      if (lastAudioUriRef.current) {
        audioPlayer.pause();
        lastAudioUriRef.current = null;
      }
      return;
    }
    if (lastAudioUriRef.current !== uri) {
      lastAudioUriRef.current = uri;
      audioPlayer.replace(uri);
      if (musicPlaying) {
        audioPlayer.play();
      }
    }
  }, [selectedMusic?.uri, musicPlaying, audioPlayer]);

  // Sync play/pause for real audio
  useEffect(() => {
    if (!selectedMusic?.uri) return;
    if (musicPlaying) {
      audioPlayer.play();
    } else {
      audioPlayer.pause();
    }
  }, [musicPlaying, selectedMusic?.uri, audioPlayer]);

  // Sync real audio playback time -> musicPosition
  useEffect(() => {
    if (!selectedMusic?.uri) return;
    if (Number.isFinite(audioStatus.currentTime)) {
      setMusicPosition(audioStatus.currentTime);
    }
  }, [audioStatus.currentTime, selectedMusic?.uri]);

  const stepMusic = useCallback(
    (direction: -1 | 1) => {
      if (!sortedMusic.length) return;
      if (musicShuffled && sortedMusic.length > 1) {
        const candidates = sortedMusic.filter(
          (item) => item.id !== selectedMusicId,
        );
        const pick =
          candidates[Math.floor(Math.random() * candidates.length)] ??
          sortedMusic[0];
        setSelectedMusicId(pick.id);
        setMusicPosition(0);
        return;
      }
      const index = Math.max(
        0,
        sortedMusic.findIndex((item) => item.id === selectedMusicId),
      );
      setSelectedMusicId(
        sortedMusic[(index + direction + sortedMusic.length) % sortedMusic.length]
          .id,
      );
      setMusicPosition(0);
    },
    [sortedMusic, selectedMusicId, musicShuffled],
  );

  // Auto-advance when real audio finishes
  useEffect(() => {
    if (!selectedMusic?.uri || !audioStatus.didJustFinish) return;
    if (sortedMusic.length <= 1) {
      audioPlayer.seekTo(0);
      audioPlayer.play();
      return;
    }
    stepMusic(1);
  }, [audioStatus.didJustFinish, selectedMusic?.uri, sortedMusic.length, audioPlayer, stepMusic]);

  // Mock timer fallback when running on web without local URIs
  useEffect(() => {
    if (!musicPlaying || !selectedMusic || selectedMusic.uri) return;
    const timer = setInterval(() => {
      setMusicPosition((current) => current + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [musicPlaying, selectedMusic]);

  useEffect(() => {
    if (!musicPlaying || !selectedMusic || selectedMusic.uri) return;
    if (musicPosition < selectedMusic.duration) return;
    if (sortedMusic.length <= 1) {
      setMusicPosition(0);
      return;
    }
    stepMusic(1);
  }, [musicPosition, musicPlaying, selectedMusic, sortedMusic.length, stepMusic]);

  useEffect(() => {
    if (!videoPlaying || !selectedVideo || selectedVideo.uri) return;
    const timer = setInterval(() => {
      setVideoPosition((current) => current + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [videoPlaying, selectedVideo]);

  useEffect(() => {
    if (!videoPlaying || !selectedVideo || selectedVideo.uri) return;
    if (videoPosition < selectedVideo.duration) return;
    if (videos.length <= 1) {
      setVideoPosition(0);
      return;
    }
    const index = videos.findIndex((item) => item.id === selectedVideo.id);
    setSelectedVideoId(videos[(index + 1) % videos.length]?.id ?? null);
    setVideoPosition(0);
  }, [videoPosition, videoPlaying, selectedVideo, videos]);

  const selectMusic = useCallback((track: MusicTrack) => {
    setSelectedMusicId((prev) => {
      if (prev !== track.id) setMusicPosition(0);
      return track.id;
    });
    setMusicPlaying(true);
  }, []);

  const selectVideo = useCallback((video: VideoFile) => {
    setSelectedVideoId((prev) => {
      if (prev !== video.id) setVideoPosition(0);
      return video.id;
    });
    setVideoPlaying(true);
    setMusicPlaying(false);
  }, []);

  const toggleMusicShuffle = useCallback(
    () => setMusicShuffled((prev) => !prev),
    [],
  );

  const stepVideo = useCallback(
    (direction: -1 | 1) => {
      if (!videos.length) return;
      const index = Math.max(
        0,
        videos.findIndex((item) => item.id === selectedVideoId),
      );
      setSelectedVideoId(
        videos[(index + direction + videos.length) % videos.length].id,
      );
      setVideoPosition(0);
    },
    [videos, selectedVideoId],
  );

  const renameFile = useCallback(
    async (target: ActionTarget, baseName: string) => {
      const nextName = `${baseName.trim()}${target.extension}`;
      const currentItem =
        target.kind === "music"
          ? music.find((m) => m.id === target.id)
          : videos.find((v) => v.id === target.id);

      const res = await renameMediaAsset(
        target.id,
        currentItem?.uri ?? "",
        nextName,
      );

      if (!res.ok) {
        if (res.needsAllFilesAccess) {
          Alert.alert(
            "All files access needed",
            "Grant 'All files access' to rename files silently on Android.",
            [
              { text: "Cancel", style: "cancel" },
              {
                text: "Open Settings",
                onPress: () => {
                  openAllFilesAccessSettings();
                },
              },
            ],
          );
        } else {
          Alert.alert("Rename failed", res.message);
        }
        return;
      }

      if (target.kind === "music") {
        const nextMusic = music.map((item) =>
          item.id === target.id
            ? { ...item, name: res.newName, uri: res.newUri || item.uri }
            : item,
        );
        setMusic(nextMusic);
        saveCachedMedia(nextMusic, videos);
      } else {
        const nextVideos = videos.map((item) =>
          item.id === target.id
            ? { ...item, name: res.newName, uri: res.newUri || item.uri }
            : item,
        );
        setVideos(nextVideos);
        saveCachedMedia(music, nextVideos);
      }
    },
    [music, videos],
  );

  const deleteFile = useCallback(
    async (target: ActionTarget) => {
      const currentItem =
        target.kind === "music"
          ? music.find((m) => m.id === target.id)
          : videos.find((v) => v.id === target.id);

      const res = await deleteMediaAsset(target.id, currentItem?.uri ?? "");
      if (!res.ok) {
        Alert.alert("Delete failed", res.message);
        return;
      }

      if (target.kind === "music") {
        const nextMusic = music.filter((item) => item.id !== target.id);
        setMusic(nextMusic);
        saveCachedMedia(nextMusic, videos);
        if (selectedMusicId === target.id) {
          setSelectedMusicId(null);
          setMusicPlaying(false);
          setMusicOpen(false);
          audioPlayer.pause();
        }
      } else {
        const nextVideos = videos.filter((item) => item.id !== target.id);
        setVideos(nextVideos);
        saveCachedMedia(music, nextVideos);
        if (selectedVideoId === target.id) {
          setSelectedVideoId(null);
          setVideoPlaying(false);
        }
      }
    },
    [music, videos, selectedMusicId, selectedVideoId, audioPlayer],
  );

  const openActions = useCallback(
    (file: MusicTrack | VideoFile, kind: "music" | "video") => {
      const dot = file.name.lastIndexOf(".");
      setActionTarget({
        id: file.id,
        kind,
        name: file.name,
        baseName: dot > 0 ? file.name.slice(0, dot) : file.name,
        extension: dot > 0 ? file.name.slice(dot) : "",
      });
    },
    [],
  );

  const openMusicActions = useCallback(
    (item: MusicTrack) => openActions(item, "music"),
    [openActions],
  );

  const openVideoActions = useCallback(
    (item: VideoFile) => openActions(item, "video"),
    [openActions],
  );

  const closeMusicModal = useCallback(() => setMusicOpen(false), []);
  const toggleMusicPlaying = useCallback(
    () => setMusicPlaying((value) => !value),
    [],
  );
  const seekMusic = useCallback(
    (nextSeconds: number) => {
      if (selectedMusic?.uri) {
        audioPlayer.seekTo(nextSeconds);
      }
      setMusicPosition(nextSeconds);
    },
    [selectedMusic?.uri, audioPlayer],
  );
  const skipMusic = useCallback(
    (seconds: number) => {
      if (!selectedMusic) return;
      const next = Math.max(
        0,
        Math.min(selectedMusic.duration, musicPosition + seconds),
      );
      if (selectedMusic.uri) {
        audioPlayer.seekTo(next);
      }
      setMusicPosition(next);
    },
    [selectedMusic, musicPosition, audioPlayer],
  );

  const closeVideoPlayer = useCallback(() => {
    setSelectedVideoId(null);
    setVideoPlaying(false);
  }, []);
  const toggleVideoPlaying = useCallback(
    () => setVideoPlaying((value) => !value),
    [],
  );
  const skipVideo = useCallback(
    (seconds: number) => {
      if (!selectedVideo) return;
      setVideoPosition((current) =>
        Math.max(0, Math.min(selectedVideo.duration, current + seconds)),
      );
    },
    [selectedVideo],
  );

  const showMiniPlayer = Boolean(selectedMusic && !musicOpen && !selectedVideo);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
        <StatusBar style="light" />

        {permissionDenied && (
          <Pressable style={styles.permissionBanner} onPress={loadLibrary}>
            <Text style={styles.permissionText}>
              Media permission is required to load your music and videos. Tap to
              grant access.
            </Text>
          </Pressable>
        )}

        <Animated.View
          style={[
            styles.screenArea,
            {
              opacity: tabAnim,
              transform: [
                {
                  translateY: tabAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [6, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <View style={[styles.tabPane, tab !== "music" && styles.hiddenPane]}>
            <MusicListScreen
              items={sortedMusic}
              sort={musicSort}
              onSort={setMusicSort}
              activeId={selectedMusicId}
              isPlaying={musicPlaying}
              hasMiniPlayer={showMiniPlayer}
              onSelect={selectMusic}
              onActions={openMusicActions}
            />
          </View>
          <View style={[styles.tabPane, tab !== "video" && styles.hiddenPane]}>
            <VideoListScreen
              items={videos}
              hasMiniPlayer={showMiniPlayer}
              onSelect={selectVideo}
              onActions={openVideoActions}
            />
          </View>
        </Animated.View>

        {showMiniPlayer && selectedMusic && (
          <MiniPlayer
            track={selectedMusic}
            isPlaying={musicPlaying}
            progress={musicPosition}
            onOpen={() => setMusicOpen(true)}
            onPrevious={() => stepMusic(-1)}
            onToggle={toggleMusicPlaying}
            onNext={() => stepMusic(1)}
          />
        )}

        <View style={styles.bottomTabs}>
          <Pressable
            style={styles.tabButton}
            onPress={() => setTab("music")}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === "music" }}
          >
            <Icon
              name="music"
              size={22}
              color={tab === "music" ? colors.accent : colors.textMuted}
            />
            <Text
              style={[
                styles.tabLabel,
                tab === "music" && styles.tabLabelActive,
              ]}
            >
              Music
            </Text>
          </Pressable>

          <Pressable
            style={styles.tabButton}
            onPress={() => setTab("video")}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === "video" }}
          >
            <Icon
              name="video"
              size={22}
              color={tab === "video" ? colors.accent : colors.textMuted}
            />
            <Text
              style={[
                styles.tabLabel,
                tab === "video" && styles.tabLabelActive,
              ]}
            >
              Video
            </Text>
          </Pressable>
        </View>

        <MusicPlayerModal
          visible={musicOpen && Boolean(selectedMusic)}
          track={selectedMusic}
          isPlaying={musicPlaying}
          position={musicPosition}
          shuffled={musicShuffled}
          onClose={closeMusicModal}
          onToggle={toggleMusicPlaying}
          onSeek={seekMusic}
          onSkip={skipMusic}
          onStep={stepMusic}
          onToggleShuffle={toggleMusicShuffle}
          onActions={() => selectedMusic && openActions(selectedMusic, "music")}
        />

        <VideoPlayerScreen
          visible={Boolean(selectedVideo)}
          video={selectedVideo}
          isPlaying={videoPlaying}
          position={videoPosition}
          volume={volume}
          onClose={closeVideoPlayer}
          onToggle={toggleVideoPlaying}
          onSeek={setVideoPosition}
          onSkip={skipVideo}
          onStep={stepVideo}
          onVolume={setVolume}
          onActions={() => selectedVideo && openActions(selectedVideo, "video")}
        />

        <FileActionModals
          target={actionTarget}
          onClose={() => setActionTarget(null)}
          onRename={renameFile}
          onDelete={deleteFile}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  permissionBanner: {
    backgroundColor: "rgba(255, 136, 0, 0.16)",
    borderBottomWidth: 1,
    borderBottomColor: colors.accent,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  permissionText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "500",
    textAlign: "center",
  },
  screenArea: {
    flex: 1,
  },
  tabPane: {
    flex: 1,
  },
  hiddenPane: {
    display: "none",
  },
  bottomTabs: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingVertical: 8,
  },
  tabButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingVertical: 4,
  },
  tabLabel: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "600",
  },
  tabLabelActive: {
    color: colors.accent,
  },
});
