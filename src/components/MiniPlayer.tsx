import { useEffect, useRef } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import type { MusicTrack } from "../data/mockMedia";
import { colors } from "../theme";
import { formatTime } from "../utils/format";
import Icon from "./Icon";
import MediaArtwork from "./MediaArtwork";

export default function MiniPlayer({
  track,
  isPlaying,
  progress,
  onOpen,
  onPrevious,
  onToggle,
  onNext,
  onDismiss,
}: {
  track: MusicTrack;
  isPlaying: boolean;
  progress: number;
  onOpen: () => void;
  onPrevious: () => void;
  onToggle: () => void;
  onNext: () => void;
  onDismiss: () => void;
}) {
  const pct =
    track.duration > 0 ? Math.min(100, (progress / track.duration) * 100) : 0;
  const enterAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduce) => {
        if (reduce) {
          enterAnim.setValue(1);
          return;
        }
        Animated.timing(enterAnim, {
          toValue: 1,
          duration: 200,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }).start();
      })
      .catch(() => {
        enterAnim.setValue(1);
      });
  }, [enterAnim]);

  return (
    <Animated.View
      style={{
        opacity: enterAnim,
        transform: [
          {
            translateY: enterAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [16, 0],
            }),
          },
        ],
      }}
    >
      <Pressable
        style={({ pressed }) => [styles.container, pressed && styles.rowPressed]}
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={`Now playing ${track.name}. Tap to open player`}
      >
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${pct}%` }]} />
        </View>

        <View style={styles.content}>
          <MediaArtwork color={track.color} active />
          <View style={styles.copy}>
            <Text style={styles.title} numberOfLines={1}>
              {track.name}
            </Text>
            <Text style={styles.meta}>
              {formatTime(progress)} / {formatTime(track.duration)}
            </Text>
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.stepButton,
              pressed && styles.btnPressed,
            ]}
            hitSlop={6}
            onPress={(e) => {
              e.stopPropagation();
              onPrevious();
            }}
            accessibilityRole="button"
            accessibilityLabel="Previous track"
          >
            <Icon name="previous" size={20} color={colors.text} />
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.playButton,
              pressed && styles.btnPressed,
            ]}
            hitSlop={4}
            onPress={(e) => {
              e.stopPropagation();
              onToggle();
            }}
            accessibilityRole="button"
            accessibilityLabel={isPlaying ? "Pause" : "Play"}
          >
            <Icon name={isPlaying ? "pause" : "play"} size={18} color={colors.bg} />
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.stepButton,
              pressed && styles.btnPressed,
            ]}
            hitSlop={6}
            onPress={(e) => {
              e.stopPropagation();
              onNext();
            }}
            accessibilityRole="button"
            accessibilityLabel="Next track"
          >
            <Icon name="next" size={20} color={colors.text} />
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.dismissButton,
              pressed && styles.btnPressed,
            ]}
            hitSlop={8}
            onPress={(e) => {
              e.stopPropagation();
              onDismiss();
            }}
            accessibilityRole="button"
            accessibilityLabel="Close mini player"
          >
            <Icon name="close" size={18} color={colors.textMuted} />
          </Pressable>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surfaceElevated,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  rowPressed: {
    opacity: 0.92,
  },
  btnPressed: {
    opacity: 0.72,
    transform: [{ scale: 0.94 }],
  },
  progressTrack: {
    height: 2,
    backgroundColor: colors.border,
    width: "100%",
  },
  progressFill: {
    height: 2,
    backgroundColor: colors.accent,
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 10,
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  title: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "600",
  },
  meta: {
    color: colors.textMuted,
    fontSize: 12,
    fontVariant: ["tabular-nums"],
  },
  playButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  stepButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  dismissButton: {
    width: 32,
    height: 36,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginRight: -4,
  },
});
