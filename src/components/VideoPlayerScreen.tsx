import { useEventListener } from "expo";
import * as Brightness from "expo-brightness";
import * as ScreenOrientation from "expo-screen-orientation";
import { StatusBar } from "expo-status-bar";
import { useVideoPlayer, VideoView } from "expo-video";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  BackHandler,
  Easing,
  type LayoutChangeEvent,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { VideoFile } from "../data/mockMedia";
import { colors } from "../theme";
import { formatTime } from "../utils/format";
import Icon from "./Icon";
import SeekBar from "./SeekBar";

type VideoPlayerProps = {
  visible: boolean;
  video: VideoFile | null;
  isPlaying: boolean;
  position: number;
  volume: number;
  onClose: () => void;
  onToggle: () => void;
  onSeek: (value: number) => void;
  onSkip: (seconds: number) => void;
  onStep: (direction: -1 | 1) => void;
  onVolume: (value: number) => void;
  onActions: () => void;
};

type GestureHud =
  | { kind: "brightness" | "volume"; value: number }
  | { kind: "seek"; position: number; delta: number };

function VideoPlayerContent({
  visible,
  video,
  isPlaying,
  position,
  volume,
  onClose,
  onToggle,
  onSeek,
  onSkip,
  onStep,
  onVolume,
  onActions,
}: VideoPlayerProps) {
  const insets = useSafeAreaInsets();
  const [controls, setControls] = useState(true);
  const [landscape, setLandscape] = useState(false);
  const [brightness, setBrightness] = useState(70);
  const [hud, setHud] = useState<GestureHud | null>(null);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const controlsAnim = useRef(new Animated.Value(1)).current;
  const reduceMotionRef = useRef(false);

  const videoSource = video?.uri ? video.uri : null;
  const loadedUriRef = useRef<string | null>(videoSource);

  const player = useVideoPlayer(videoSource, (p) => {
    p.timeUpdateEventInterval = 0.25;
    p.volume = volume / 100;
    p.muted = volume === 0;
    if (isPlaying) p.play();
  });

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then((val) => {
        reduceMotionRef.current = val;
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setPlaybackError(null);
    if (!videoSource) {
      loadedUriRef.current = null;
      return;
    }
    if (loadedUriRef.current === videoSource) return;
    loadedUriRef.current = videoSource;
    player
      .replaceAsync(videoSource)
      .then(() => {
        if (isPlaying) player.play();
      })
      .catch(() => {
        setPlaybackError("Unable to play this video format.");
      });
  }, [videoSource, player, isPlaying]);

  useEffect(() => {
    if (!videoSource) return;
    if (isPlaying) {
      player.play();
    } else {
      player.pause();
    }
  }, [isPlaying, videoSource, player]);

  useEffect(() => {
    if (!videoSource) return;
    player.volume = Math.max(0, Math.min(1, volume / 100));
    player.muted = volume === 0;
  }, [volume, videoSource, player]);

  useEventListener(player, "timeUpdate", ({ currentTime }) => {
    if (videoSource) {
      onSeekRef.current(currentTime);
    }
  });

  useEventListener(player, "playToEnd", () => {
    if (videoSource) {
      onStep(1);
    }
  });

  useEventListener(player, "statusChange", ({ status, error }) => {
    if (status === "error") {
      setPlaybackError(error?.message || "Unable to play this video file.");
    } else if (status === "readyToPlay") {
      setPlaybackError(null);
    }
  });

  useEffect(() => {
    if (visible) {
      if (reduceMotionRef.current) {
        fadeAnim.setValue(1);
        return;
      }
      fadeAnim.setValue(0);
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 200,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    }
  }, [visible, fadeAnim]);

  useEffect(() => {
    if (reduceMotionRef.current) {
      controlsAnim.setValue(controls ? 1 : 0);
      return;
    }
    Animated.timing(controlsAnim, {
      toValue: controls ? 1 : 0,
      duration: 180,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [controls, controlsAnim]);

  const canvasXRef = useRef(0);
  const canvasWidthRef = useRef(0);
  const canvasHeightRef = useRef(0);
  const volumeRef = useRef(volume);
  const brightnessRef = useRef(brightness);
  const positionRef = useRef(position);
  const durationRef = useRef(video?.duration ?? 0);
  const startValueRef = useRef(0);
  const gestureModeRef = useRef<"tap" | "brightness" | "volume" | "seek">("tap");
  const hudTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastBrightnessEmitRef = useRef(0);
  const lastVolumeEmitRef = useRef(0);
  const lastSeekEmitRef = useRef(0);
  const onSeekRef = useRef(onSeek);
  const onVolumeRef = useRef(onVolume);

  volumeRef.current = volume;
  brightnessRef.current = brightness;
  positionRef.current = position;
  durationRef.current = video?.duration ?? 0;
  onSeekRef.current = onSeek;
  onVolumeRef.current = onVolume;

  const handleSeek = useCallback(
    (nextSeconds: number) => {
      if (videoSource) {
        player.currentTime = nextSeconds;
      }
      onSeekRef.current(nextSeconds);
    },
    [player, videoSource],
  );

  const handleSkip = useCallback(
    (seconds: number) => {
      if (videoSource) {
        const dur = Math.max(1, video?.duration ?? player.duration ?? 0);
        const next = Math.max(0, Math.min(dur, player.currentTime + seconds));
        player.currentTime = next;
        onSeekRef.current(next);
      } else {
        onSkip(seconds);
      }
    },
    [player, videoSource, video?.duration, onSkip],
  );

  const clearHudTimer = useCallback(() => {
    if (hudTimerRef.current) {
      clearTimeout(hudTimerRef.current);
      hudTimerRef.current = null;
    }
  }, []);

  const scheduleHudHide = useCallback(() => {
    clearHudTimer();
    hudTimerRef.current = setTimeout(() => {
      setHud(null);
    }, 700);
  }, [clearHudTimer]);

  useEffect(() => {
    if (!visible) return;
    Brightness.getBrightnessAsync()
      .then((val) => {
        if (val >= 0 && val <= 1) {
          setBrightness(Math.round(val * 100));
        }
      })
      .catch(() => {});
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [visible, onClose]);

  useEffect(() => {
    if (!visible) {
      setLandscape(false);
      setHud(null);
      clearHudTimer();
      Brightness.restoreSystemBrightnessAsync().catch(() => {});
      ScreenOrientation.lockAsync(
        ScreenOrientation.OrientationLock.PORTRAIT_UP,
      ).catch(() => {});
    }
    return () => {
      clearHudTimer();
      Brightness.restoreSystemBrightnessAsync().catch(() => {});
      ScreenOrientation.lockAsync(
        ScreenOrientation.OrientationLock.PORTRAIT_UP,
      ).catch(() => {});
    };
  }, [visible, clearHudTimer]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, gs) =>
          Math.abs(gs.dy) > 10 || Math.abs(gs.dx) > 10,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          clearHudTimer();
          gestureModeRef.current = "tap";
        },
        onPanResponderMove: (_, gs) => {
          if (gestureModeRef.current === "tap") {
            const absX = Math.abs(gs.dx);
            const absY = Math.abs(gs.dy);
            if (absX > 12 && absX > absY * 1.2) {
              gestureModeRef.current = "seek";
              startValueRef.current = positionRef.current;
            } else if (absY > 12 && absY > absX * 1.2) {
              const localX = gs.x0 - canvasXRef.current;
              const isLeft = localX < canvasWidthRef.current / 2;
              gestureModeRef.current = isLeft ? "brightness" : "volume";
              startValueRef.current = isLeft
                ? brightnessRef.current
                : volumeRef.current;
            } else {
              return;
            }
          }

          const now = Date.now();

          if (gestureModeRef.current === "seek") {
            const totalDuration = Math.max(1, durationRef.current);
            const scrubSpan = Math.min(totalDuration, 90);
            const w = Math.max(200, canvasWidthRef.current);
            const deltaSec = Math.round((gs.dx / w) * scrubSpan);
            const nextPos = Math.max(
              0,
              Math.min(totalDuration, startValueRef.current + deltaSec),
            );
            setHud({
              kind: "seek",
              position: nextPos,
              delta: Math.round(nextPos - startValueRef.current),
            });
            if (now - lastSeekEmitRef.current >= 40) {
              lastSeekEmitRef.current = now;
              handleSeek(nextPos);
            }
            return;
          }

          const dragRange = Math.max(160, canvasHeightRef.current * 0.5);
          const delta = Math.round((-gs.dy / dragRange) * 100);
          const next = Math.max(0, Math.min(100, startValueRef.current + delta));

          if (gestureModeRef.current === "brightness") {
            setBrightness(next);
            setHud({ kind: "brightness", value: next });
            if (now - lastBrightnessEmitRef.current >= 50) {
              lastBrightnessEmitRef.current = now;
              Brightness.setBrightnessAsync(next / 100).catch(() => {});
            }
          } else {
            setHud({ kind: "volume", value: next });
            if (now - lastVolumeEmitRef.current >= 32) {
              lastVolumeEmitRef.current = now;
              onVolumeRef.current(next);
            }
          }
        },
        onPanResponderRelease: (_, gs) => {
          if (
            gestureModeRef.current === "tap" &&
            Math.abs(gs.dx) < 8 &&
            Math.abs(gs.dy) < 8
          ) {
            setControls((v) => !v);
            return;
          }

          if (gestureModeRef.current === "seek") {
            const totalDuration = Math.max(1, durationRef.current);
            const scrubSpan = Math.min(totalDuration, 90);
            const w = Math.max(200, canvasWidthRef.current);
            const deltaSec = Math.round((gs.dx / w) * scrubSpan);
            const nextPos = Math.max(
              0,
              Math.min(totalDuration, startValueRef.current + deltaSec),
            );
            handleSeek(nextPos);
          } else if (gestureModeRef.current === "brightness") {
            Brightness.setBrightnessAsync(brightnessRef.current / 100).catch(
              () => {},
            );
          } else if (gestureModeRef.current === "volume") {
            const dragRange = Math.max(160, canvasHeightRef.current * 0.5);
            const delta = Math.round((-gs.dy / dragRange) * 100);
            const next = Math.max(
              0,
              Math.min(100, startValueRef.current + delta),
            );
            onVolumeRef.current(next);
          }

          scheduleHudHide();
        },
        onPanResponderTerminate: () => {
          if (gestureModeRef.current !== "tap") {
            scheduleHudHide();
          }
        },
      }),
    [clearHudTimer, handleSeek, scheduleHudHide],
  );

  const handleCanvasLayout = (e: LayoutChangeEvent) => {
    canvasXRef.current = e.nativeEvent.layout.x;
    canvasWidthRef.current = e.nativeEvent.layout.width;
    canvasHeightRef.current = e.nativeEvent.layout.height;
  };

  const toggleOrientation = async () => {
    const next = !landscape;
    setLandscape(next);
    try {
      await ScreenOrientation.lockAsync(
        next
          ? ScreenOrientation.OrientationLock.LANDSCAPE
          : ScreenOrientation.OrientationLock.PORTRAIT_UP,
      );
    } catch {
      // Ignore on platforms where orientation lock is unsupported (e.g., web)
    }
  };

  if (!video) return null;

  const horizontalInset = Math.max(insets.left, insets.right) + 20;
  const topInset = insets.top + 12;
  const bottomInset = Math.max(insets.bottom, 12) + 8;

  return (
    <Animated.View style={[styles.root, { opacity: fadeAnim }]}>
      <StatusBar hidden={landscape} style="light" />
      <View style={styles.canvas}>
        <View pointerEvents="none" style={[styles.viewport, styles.viewportFull]}>
          {videoSource ? (
            <VideoView
              player={player}
              style={styles.videoView}
              contentFit="contain"
              nativeControls={false}
              allowsPictureInPicture={false}
            />
          ) : null}
        </View>

        <View
          style={styles.gestureLayer}
          onLayout={handleCanvasLayout}
          {...panResponder.panHandlers}
        />

        {hud && (
          <View style={styles.hudPill} pointerEvents="none">
            {hud.kind === "seek" ? (
              <Text style={styles.seekHudText}>
                {formatTime(hud.position)}{" "}
                <Text style={styles.seekHudDelta}>
                  ({hud.delta >= 0 ? "+" : ""}
                  {hud.delta}s)
                </Text>
              </Text>
            ) : (
              <>
                <Icon
                  name={
                    hud.kind === "brightness"
                      ? "brightness"
                      : hud.value > 0
                        ? "speaker"
                        : "volumeOff"
                  }
                  size={20}
                  color={colors.white}
                />
                <View style={styles.hudTrack}>
                  <View style={[styles.hudFill, { width: `${hud.value}%` }]} />
                </View>
                <Text style={styles.hudText}>{hud.value}%</Text>
              </>
            )}
          </View>
        )}

        {playbackError && (
          <View style={styles.errorCard}>
            <Icon name="alert" size={24} color={colors.danger} />
            <Text style={styles.errorTitle}>Cannot play video</Text>
            <Text style={styles.errorMsg}>{playbackError}</Text>
            <View style={styles.errorActions}>
              <Pressable
                style={({ pressed }) => [
                  styles.errorBtn,
                  pressed && styles.pressed,
                ]}
                onPress={onClose}
                accessibilityRole="button"
              >
                <Text style={styles.errorBtnText}>Close</Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [
                  styles.errorBtnPrimary,
                  pressed && styles.pressed,
                ]}
                onPress={() => onStep(1)}
                accessibilityRole="button"
              >
                <Text style={styles.errorBtnPrimaryText}>Next video</Text>
              </Pressable>
            </View>
          </View>
        )}

        <Animated.View
          style={[
            styles.overlays,
            {
              opacity: controlsAnim,
              paddingLeft: horizontalInset,
              paddingRight: horizontalInset,
              paddingTop: topInset,
              paddingBottom: bottomInset,
            },
          ]}
          pointerEvents={controls ? "box-none" : "none"}
        >
          {/* Top Bar */}
          <View style={styles.topbar}>
            <Pressable
              style={({ pressed }) => [
                styles.iconBtn,
                pressed && styles.pressed,
              ]}
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Back"
            >
              <Icon name="back" size={20} color={colors.white} />
            </Pressable>

            <Text style={styles.videoTitle} numberOfLines={1}>
              {video.name}
            </Text>

            <Pressable
              style={({ pressed }) => [
                styles.iconBtn,
                pressed && styles.pressed,
              ]}
              onPress={onActions}
              accessibilityRole="button"
              accessibilityLabel="Video options"
            >
              <Icon name="more" size={20} color={colors.white} />
            </Pressable>
          </View>

          {/* Center Transport Controls */}
          <View style={styles.centerStage} pointerEvents="box-none">
            <View style={styles.transport}>
              <Pressable
                style={({ pressed }) => [
                  styles.transportBtn,
                  pressed && styles.pressed,
                ]}
                onPress={() => onStep(-1)}
                accessibilityRole="button"
                accessibilityLabel="Previous video"
              >
                <Icon name="previous" size={24} color={colors.white} />
              </Pressable>

              <Pressable
                style={({ pressed }) => [
                  styles.transportBtn,
                  pressed && styles.pressed,
                ]}
                onPress={() => handleSkip(-10)}
                accessibilityRole="button"
                accessibilityLabel="Back 10 seconds"
              >
                <Icon name="rewind10" size={24} color={colors.white} />
              </Pressable>

              <Pressable
                style={({ pressed }) => [
                  styles.playPrimary,
                  pressed && styles.pressed,
                ]}
                onPress={onToggle}
                accessibilityRole="button"
                accessibilityLabel={isPlaying ? "Pause" : "Play"}
              >
                <Icon
                  name={isPlaying ? "pause" : "play"}
                  size={28}
                  color={colors.bg}
                />
              </Pressable>

              <Pressable
                style={({ pressed }) => [
                  styles.transportBtn,
                  pressed && styles.pressed,
                ]}
                onPress={() => handleSkip(10)}
                accessibilityRole="button"
                accessibilityLabel="Forward 10 seconds"
              >
                <Icon name="forward10" size={24} color={colors.white} />
              </Pressable>

              <Pressable
                style={({ pressed }) => [
                  styles.transportBtn,
                  pressed && styles.pressed,
                ]}
                onPress={() => onStep(1)}
                accessibilityRole="button"
                accessibilityLabel="Next video"
              >
                <Icon name="next" size={24} color={colors.white} />
              </Pressable>
            </View>
          </View>

          {/* Bottom VLC-style Horizontal Progress Bar + Floating Orientation Button */}
          <View style={styles.bottomDock}>
            <View style={styles.floatingRow} pointerEvents="box-none">
              <Pressable
                style={({ pressed }) => [
                  styles.floatingRotateBtn,
                  landscape && styles.floatingRotateBtnActive,
                  pressed && styles.pressed,
                ]}
                onPress={toggleOrientation}
                accessibilityRole="button"
                accessibilityLabel={
                  landscape ? "Switch to portrait" : "Switch to landscape"
                }
              >
                <Icon
                  name="rotate"
                  size={20}
                  color={landscape ? colors.bg : colors.white}
                />
              </Pressable>
            </View>

            <View style={styles.timeHeader}>
              <Text style={styles.timeText}>{formatTime(position)}</Text>
              <Text style={[styles.timeText, styles.timeRight]}>
                {formatTime(video.duration)}
              </Text>
            </View>

            <SeekBar
              value={position}
              max={video.duration}
              onChange={handleSeek}
              trackHeight={4}
              thumbSize={16}
              activeColor={colors.accent}
              trackColor={colors.overlayTrack}
              thumbColor={colors.accent}
              accessibilityLabel="Video position"
            />
          </View>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

export default function VideoPlayerScreen(props: VideoPlayerProps) {
  if (!props.visible || !props.video) return null;

  return (
    <View style={styles.overlayRoot}>
      <VideoPlayerContent {...props} />
    </View>
  );
}

const styles = StyleSheet.create({
  overlayRoot: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 20,
    backgroundColor: colors.black,
  },
  root: {
    flex: 1,
    backgroundColor: colors.black,
  },
  canvas: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.black,
  },
  viewport: {
    width: "100%",
    backgroundColor: colors.videoBg,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  viewportFull: {
    flex: 1,
    width: "100%",
    height: "100%",
  },
  videoView: {
    width: "100%",
    height: "100%",
  },
  gestureLayer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1,
    backgroundColor: "transparent",
  },
  hudPill: {
    position: "absolute",
    top: "24%",
    zIndex: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.overlayHud,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  hudTrack: {
    width: 96,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.overlayTrack,
    overflow: "hidden",
  },
  hudFill: {
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.accent,
  },
  hudText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: "600",
    width: 34,
    textAlign: "right",
    fontVariant: ["tabular-nums"],
  },
  seekHudText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  seekHudDelta: {
    color: colors.accent,
    fontWeight: "600",
  },
  errorCard: {
    position: "absolute",
    zIndex: 12,
    width: "82%",
    maxWidth: 340,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
    gap: 8,
  },
  errorTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "600",
  },
  errorMsg: {
    color: colors.textMuted,
    fontSize: 13,
    textAlign: "center",
  },
  errorActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 8,
  },
  errorBtn: {
    paddingHorizontal: 16,
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: "center",
  },
  errorBtnText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "600",
  },
  errorBtnPrimary: {
    paddingHorizontal: 16,
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: colors.accent,
    justifyContent: "center",
  },
  errorBtnPrimaryText: {
    color: colors.bg,
    fontSize: 13,
    fontWeight: "600",
  },
  overlays: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 5,
    backgroundColor: colors.overlayScrim,
  },
  pressed: {
    opacity: 0.72,
    transform: [{ scale: 0.96 }],
  },
  topbar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.overlayControl,
    alignItems: "center",
    justifyContent: "center",
  },
  videoTitle: {
    flex: 1,
    color: colors.white,
    fontSize: 16,
    fontWeight: "600",
  },
  centerStage: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  transport: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
  },
  transportBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.overlayTransport,
    alignItems: "center",
    justifyContent: "center",
  },
  playPrimary: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  bottomDock: {
    position: "relative",
    gap: 0,
  },
  floatingRow: {
    position: "absolute",
    right: 0,
    bottom: 64,
  },
  floatingRotateBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.overlayControl,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  floatingRotateBtnActive: {
    backgroundColor: colors.white,
    borderColor: colors.white,
  },
  timeHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: -4,
  },
  timeText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: "500",
    fontVariant: ["tabular-nums"],
  },
  timeRight: {
    textAlign: "right",
  },
});
