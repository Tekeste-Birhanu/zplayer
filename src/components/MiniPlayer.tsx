import { useEffect, useRef } from "react";
import { Animated, Easing, Pressable, StyleSheet, Text, View } from "react-native";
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
}: {
  track: MusicTrack;
  isPlaying: boolean;
  progress: number;
  onOpen: () => void;
  onPrevious: () => void;
  onToggle: () => void;
  onNext: () => void;
}) {
  const pct = track.duration > 0 ? Math.min(100, (progress / track.duration) * 100) : 0;
  const enterAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(enterAnim, {
      toValue: 1,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [enterAnim]);

  return (
    <Animated.View
      style={{
        opacity: enterAnim,
        transform: [
          {
            translateY: enterAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [20, 0],
            }),
          },
        ],
      }}
    >
      <Pressable style={styles.container} onPress={onOpen}>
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
          style={styles.stepButton}
          onPress={(e) => {
            e.stopPropagation();
            onPrevious();
          }}
          accessibilityLabel="Previous track"
        >
          <Icon name="previous" size={20} color={colors.text} />
        </Pressable>

        <Pressable
          style={styles.playButton}
          onPress={(e) => {
            e.stopPropagation();
            onToggle();
          }}
          accessibilityLabel={isPlaying ? "Pause" : "Play"}
        >
          <Icon name={isPlaying ? "pause" : "play"} size={18} color={colors.bg} />
        </Pressable>

        <Pressable
          style={styles.stepButton}
          onPress={(e) => {
            e.stopPropagation();
            onNext();
          }}
          accessibilityLabel="Next track"
        >
          <Icon name="next" size={20} color={colors.text} />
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
    gap: 12,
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
});
