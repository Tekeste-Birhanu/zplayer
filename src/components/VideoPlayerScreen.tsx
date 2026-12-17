import { useEventListener } from "expo";
import * as Brightness from "expo-brightness";
import * as ScreenOrientation from "expo-screen-orientation";
import { StatusBar } from "expo-status-bar";
import { useVideoPlayer, VideoView } from "expo-video";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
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
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const controlsAnim = useRef(new Animated.Value(1)).current;

  const videoSource = video?.uri ? video.uri : null;
  const player = useVideoPlayer(videoSource, (p) => {
    p.timeUpdateEventInterval = 0.25;
    p.volume = volume / 100;
    p.muted = volume === 0;
    if (isPlaying) p.play();
  });

  useEffect(() => {
    if (!videoSource) return;
    player.replaceAsync(videoSource).then(() => {
      if (isPlaying) player.play();
    }).catch(() => {});
  }, [videoSource, player]);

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

  useEffect(() => {
    if (visible) {
      fadeAnim.setValue(0);
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    }
  }, [visible, fadeAnim]);

  useEffect(() => {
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
            // Full horizontal swipe = up to 90s (or full duration if shorter)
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
        <View
          pointerEvents="none"
          style={[styles.viewport, styles.viewportFull]}
        >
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
                trackColor="rgba(255, 255, 255, 0.28)"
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
    backgroundColor: "#000000",
  },
  root: {
    flex: 1,
    backgroundColor: "#000000",
  },
  canvas: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#000000",
  },
  viewport: {
    width: "100%",
    backgroundColor: "#0C0D12",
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
    backgroundColor: "rgba(18, 20, 26, 0.9)",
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
    backgroundColor: "rgba(255, 255, 255, 0.24)",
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
  overlays: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 5,
    backgroundColor: "rgba(0, 0, 0, 0.38)",
  },
  pressed: {
    opacity: 0.72,
  },
  topbar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(24, 26, 32, 0.84)",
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
    backgroundColor: "rgba(24, 26, 32, 0.76)",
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
    bottom: 60,
  },
  floatingRotateBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(24, 26, 32, 0.88)",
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
