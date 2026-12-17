import { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  BackHandler,
  Dimensions,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { MusicTrack } from "../data/mockMedia";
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
  onClose: () => void;
  onToggle: () => void;
  onSeek: (value: number) => void;
  onSkip: (seconds: number) => void;
  onStep: (direction: -1 | 1) => void;
  onToggleShuffle: () => void;
  onActions: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [mounted, setMounted] = useState(visible && Boolean(track));
  const slideAnim = useRef(new Animated.Value(0)).current;
  const wasVisibleRef = useRef(false);
  const screenHeight = Dimensions.get("window").height;

  const animateClose = useCallback(() => {
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 220,
      easing: Easing.in(Easing.cubic),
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
      slideAnim.setValue(0);
      Animated.timing(slideAnim, {
        toValue: 1,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else if (!shouldShow && wasVisibleRef.current) {
      wasVisibleRef.current = false;
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 200,
        easing: Easing.in(Easing.cubic),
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
                outputRange: [screenHeight * 0.25, 0],
              }),
            },
          ],
        },
      ]}
    >
      <View style={styles.container}>
          <View style={styles.topbar}>
            <Pressable
              style={styles.iconButton}
              onPress={animateClose}
              accessibilityLabel="Collapse player"
            >
              <Icon name="arrowDown" size={24} color={colors.text} />
            </Pressable>
            <Text style={styles.topbarLabel}>Now playing</Text>
            <Pressable
              style={styles.iconButton}
              onPress={onActions}
              accessibilityLabel="Track options"
            >
              <Icon name="more" size={22} color={colors.text} />
            </Pressable>
          </View>

          <View style={styles.body}>
            <View style={styles.artStage}>
              <MediaArtwork color={track.color} large />
            </View>

            <View style={styles.heading}>
              <Text style={styles.title} numberOfLines={2}>
                {track.name}
              </Text>
              <Text style={styles.subtitle}>
                {track.size} • {formatShortDate(track.date)}
              </Text>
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
                style={styles.transportBtn}
                onPress={() => onStep(-1)}
                accessibilityLabel="Previous track"
              >
                <Icon name="previous" size={24} color={colors.text} />
              </Pressable>

              <Pressable
                style={styles.transportBtn}
                onPress={() => onSkip(-10)}
                accessibilityLabel="Back 10 seconds"
              >
                <Icon name="rewind10" size={24} color={colors.text} />
              </Pressable>

              <Pressable
                style={styles.transportPrimary}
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
                style={styles.transportBtn}
                onPress={() => onSkip(10)}
                accessibilityLabel="Forward 10 seconds"
              >
                <Icon name="forward10" size={24} color={colors.text} />
              </Pressable>

              <Pressable
                style={styles.transportBtn}
                onPress={() => onStep(1)}
                accessibilityLabel="Next track"
              >
                <Icon name="next" size={24} color={colors.text} />
              </Pressable>
            </View>

            <View style={styles.modeRow}>
              <Pressable
                style={[styles.modePill, shuffled && styles.modePillActive]}
                onPress={onToggleShuffle}
                accessibilityLabel={
                  shuffled ? "Shuffle on, tap for sequential order" : "In order, tap to shuffle"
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
    paddingBottom: 24,
  },
  topbar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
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
  artStage: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
  },
  heading: {
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
  },
  title: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "600",
    textAlign: "center",
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 13,
  },
  seekBlock: {
    gap: 0,
  },
  timeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: -6,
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
    paddingHorizontal: 16,
    height: 40,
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
