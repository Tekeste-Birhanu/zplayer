import { useCallback, useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  BackHandler,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { MusicTrack } from "../data/mockMedia";
import { resolveMediaSize } from "../services/mediaLibrary";
import { colors } from "../theme";
import { formatShortDate, formatTime } from "../utils/format";
import Icon from "./Icon";
import MediaArtwork from "./MediaArtwork";
import SeekBar from "./SeekBar";

export default function MusicPlayerModal({
  visible,
  track,
  isPlaying,
  position,
  shuffled,
  error,
  onClose,
  onToggle,
  onSeek,
  onSkip,
  onStep,
  onToggleShuffle,
  onActions,
}: {
  visible: boolean;
  track: MusicTrack | null;
  isPlaying: boolean;
  position: number;
  shuffled: boolean;
  error?: string | null;
  onClose: () => void;
  onToggle: () => void;
  onSeek: (value: number) => void;
  onSkip: (seconds: number) => void;
  onStep: (direction: -1 | 1) => void;
  onToggleShuffle: () => void;
  onActions: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const [mounted, setMounted] = useState(visible && Boolean(track));
  const [sizeLabel, setSizeLabel] = useState(track?.size ?? "");
  const slideAnim = useRef(new Animated.Value(0)).current;
  const wasVisibleRef = useRef(false);
  const reduceMotionRef = useRef(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then((val) => {
        reduceMotionRef.current = val;
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    if (!track) return;
    if (track.size) {
      setSizeLabel(track.size);
    } else if (track.uri) {
      setSizeLabel("");
      resolveMediaSize(track.uri).then((sz) => {
        if (active && sz) setSizeLabel(sz);
      });
    } else {
      setSizeLabel("");
    }
    return () => {
      active = false;
    };
  }, [track]);

  const animateClose = useCallback(() => {
    if (reduceMotionRef.current) {
      slideAnim.setValue(0);
      setMounted(false);
      onClose();
      return;
    }
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 190,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        setMounted(false);
        onClose();
      }
    });
  }, [onClose, slideAnim]);

  useEffect(() => {
    const shouldShow = visible && Boolean(track);
    if (shouldShow && !wasVisibleRef.current) {
      wasVisibleRef.current = true;
      setMounted(true);
      if (reduceMotionRef.current) {
        slideAnim.setValue(1);
        return;
      }
      slideAnim.setValue(0);
      Animated.timing(slideAnim, {
        toValue: 1,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else if (!shouldShow && wasVisibleRef.current) {
      wasVisibleRef.current = false;
      if (reduceMotionRef.current) {
        slideAnim.setValue(0);
        setMounted(false);
        return;
      }
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 190,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) setMounted(false);
      });
    }
  }, [visible, track, slideAnim]);

  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      animateClose();
      return true;
    });
    return () => sub.remove();
  }, [visible, animateClose]);

  if (!mounted || !track) return null;

  const artSize = windowHeight < 680 ? 156 : windowHeight < 760 ? 188 : 212;
  const metaLine = sizeLabel
    ? `${sizeLabel} • ${formatShortDate(track.date)}`
    : formatShortDate(track.date);

  return (
    <Animated.View
      style={[
        styles.overlayRoot,
        {
          paddingTop: insets.top,
          paddingBottom: Math.max(insets.bottom, 16),
          opacity: slideAnim,
          transform: [
            {
              translateY: slideAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [windowHeight * 0.22, 0],
              }),
            },
          ],
        },
      ]}
    >
      <View style={styles.container}>
        <View style={styles.topbar}>
          <Pressable
            style={({ pressed }) => [
              styles.iconButton,
              pressed && styles.btnPressed,
            ]}
            onPress={animateClose}
            accessibilityRole="button"
            accessibilityLabel="Collapse player"
          >
            <Icon name="arrowDown" size={24} color={colors.text} />
          </Pressable>
          <Text style={styles.topbarLabel}>Now playing</Text>
          <Pressable
            style={({ pressed }) => [
              styles.iconButton,
              pressed && styles.btnPressed,
            ]}
            onPress={onActions}
            accessibilityRole="button"
            accessibilityLabel="Track options"
          >
            <Icon name="more" size={22} color={colors.text} />
          </Pressable>
        </View>

        <View style={styles.body}>
          <View style={styles.heroCard}>
            <MediaArtwork color={track.color} large size={artSize} />

            <View style={styles.heading}>
              <Text style={styles.title} numberOfLines={2}>
                {track.name}
              </Text>
              <Text style={styles.subtitle}>{metaLine}</Text>
            </View>

            {error ? (
              <View style={styles.errorBanner}>
                <Icon name="alert" size={16} color={colors.danger} />
                <Text style={styles.errorText} numberOfLines={2}>
                  {error}
                </Text>
              </View>
            ) : null}
          </View>

          <View style={styles.seekBlock}>
            <SeekBar
              value={position}
              max={track.duration}
              onChange={onSeek}
              trackHeight={6}
              thumbSize={18}
              activeColor={colors.accent}
              trackColor={colors.border}
              thumbColor={colors.accent}
              accessibilityLabel="Track position"
            />
            <View style={styles.timeRow}>
              <Text style={styles.timeText}>{formatTime(position)}</Text>
              <Text style={styles.timeText}>
                -{formatTime(track.duration - position)}
              </Text>
            </View>
          </View>

          <View style={styles.transport}>
            <Pressable
              style={({ pressed }) => [
                styles.transportBtn,
                pressed && styles.btnPressed,
              ]}
              onPress={() => onStep(-1)}
              accessibilityRole="button"
              accessibilityLabel="Previous track"
            >
              <Icon name="previous" size={24} color={colors.text} />
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.transportBtn,
                pressed && styles.btnPressed,
              ]}
              onPress={() => onSkip(-10)}
              accessibilityRole="button"
              accessibilityLabel="Back 10 seconds"
            >
              <Icon name="rewind10" size={24} color={colors.text} />
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.transportPrimary,
                pressed && styles.btnPressed,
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
                pressed && styles.btnPressed,
              ]}
              onPress={() => onSkip(10)}
              accessibilityRole="button"
              accessibilityLabel="Forward 10 seconds"
            >
              <Icon name="forward10" size={24} color={colors.text} />
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.transportBtn,
                pressed && styles.btnPressed,
              ]}
              onPress={() => onStep(1)}
              accessibilityRole="button"
              accessibilityLabel="Next track"
            >
              <Icon name="next" size={24} color={colors.text} />
            </Pressable>
          </View>

          <View style={styles.modeRow}>
            <Pressable
              style={({ pressed }) => [
                styles.modePill,
                shuffled && styles.modePillActive,
                pressed && styles.btnPressed,
              ]}
              hitSlop={4}
              onPress={onToggleShuffle}
              accessibilityRole="button"
              accessibilityState={{ selected: shuffled }}
              accessibilityLabel={
                shuffled
                  ? "Shuffle on, tap for sequential order"
                  : "In order, tap to shuffle"
              }
            >
              <Icon
                name={shuffled ? "shuffle" : "order"}
                size={18}
                color={shuffled ? colors.accent : colors.textMuted}
              />
              <Text
                style={[styles.modeText, shuffled && styles.modeTextActive]}
              >
                {shuffled ? "Shuffle" : "In order"}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Animated.View>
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
    backgroundColor: colors.bg,
  },
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  topbar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 8,
  },
  iconButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  btnPressed: {
    opacity: 0.75,
    transform: [{ scale: 0.96 }],
  },
  topbarLabel: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "500",
  },
  body: {
    flex: 1,
    justifyContent: "space-evenly",
  },
  heroCard: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 24,
    paddingVertical: 20,
    paddingHorizontal: 16,
    gap: 16,
  },
  heading: {
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
  },
  title: {
    color: colors.text,
    fontSize: 19,
    fontWeight: "600",
    textAlign: "center",
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 13,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.dangerSoft,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  errorText: {
    color: colors.danger,
    fontSize: 12,
    fontWeight: "500",
    flexShrink: 1,
  },
  seekBlock: {
    gap: 0,
  },
  timeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: -4,
  },
  timeText: {
    color: colors.textMuted,
    fontSize: 12,
    fontVariant: ["tabular-nums"],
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
    alignItems: "center",
    justifyContent: "center",
  },
  transportPrimary: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  modeRow: {
    alignItems: "center",
  },
  modePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: 18,
    minHeight: 44,
  },
  modePillActive: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.accent,
  },
  modeText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "600",
  },
  modeTextActive: {
    color: colors.accent,
  },
});
