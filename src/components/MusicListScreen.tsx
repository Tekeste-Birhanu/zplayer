import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Animated, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import type { MusicTrack } from "../data/mockMedia";
import { colors } from "../theme";
import { formatTime } from "../utils/format";
import Icon from "./Icon";
import ListHeader, { type SortMode } from "./ListHeader";
import MediaArtwork from "./MediaArtwork";

function EqualizerBars({ playing }: { playing: boolean }) {
  const b1 = useRef(new Animated.Value(0.6)).current;
  const b2 = useRef(new Animated.Value(1)).current;
  const b3 = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    if (!playing) {
      b1.stopAnimation();
      b2.stopAnimation();
      b3.stopAnimation();
      Animated.parallel([
        Animated.timing(b1, { toValue: 0.4, duration: 180, useNativeDriver: true }),
        Animated.timing(b2, { toValue: 0.55, duration: 180, useNativeDriver: true }),
        Animated.timing(b3, { toValue: 0.35, duration: 180, useNativeDriver: true }),
      ]).start();
      return;
    }

    const pulse = (val: Animated.Value, min: number, max: number, dur: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(val, { toValue: max, duration: dur, useNativeDriver: true }),
          Animated.timing(val, { toValue: min, duration: dur, useNativeDriver: true }),
        ]),
      );

    const a1 = pulse(b1, 0.35, 0.95, 320);
    const a2 = pulse(b2, 0.45, 1.0, 260);
    const a3 = pulse(b3, 0.3, 0.85, 380);
    a1.start();
    a2.start();
    a3.start();
    return () => {
      a1.stop();
      a2.stop();
      a3.stop();
    };
  }, [playing, b1, b2, b3]);

  return (
    <View style={styles.eqWrap}>
      <Animated.View style={[styles.eqBar, { transform: [{ scaleY: b1 }] }]} />
      <Animated.View style={[styles.eqBar, { transform: [{ scaleY: b2 }] }]} />
      <Animated.View style={[styles.eqBar, { transform: [{ scaleY: b3 }] }]} />
    </View>
  );
}

const ROW_HEIGHT = 64;

const MusicRow = memo(function MusicRow({
  track,
  active,
  isPlaying,
  onSelect,
  onActions,
}: {
  track: MusicTrack;
  active: boolean;
  isPlaying: boolean;
  onSelect: (track: MusicTrack) => void;
  onActions: (track: MusicTrack) => void;
}) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.row,
        active && styles.rowActive,
        pressed && styles.pressed,
      ]}
      onPress={() => onSelect(track)}
    >
      <MediaArtwork color={track.color} size={44} active={active} />

      <View style={styles.rowCopy}>
        <Text
          style={[styles.title, active && styles.titleActive]}
          numberOfLines={1}
        >
          {track.name}
        </Text>
        <Text style={styles.subtitle} numberOfLines={1}>
          {formatTime(track.duration)}
        </Text>
      </View>

      {active && <EqualizerBars playing={isPlaying} />}

      <Pressable
        style={styles.moreButton}
        hitSlop={{ top: 4, bottom: 4, left: 8, right: 8 }}
        onPress={() => onActions(track)}
        accessibilityLabel={`More options for ${track.name}`}
      >
        <Icon name="more" size={18} color={colors.textMuted} />
      </Pressable>
    </Pressable>
  );
});

export default memo(function MusicListScreen({
  items,
  sort,
  onSort,
  activeId,
  isPlaying,
  hasMiniPlayer,
  onSelect,
  onActions,
}: {
  items: MusicTrack[];
  sort: SortMode;
  onSort: (mode: SortMode) => void;
  activeId: string | null;
  isPlaying: boolean;
  hasMiniPlayer: boolean;
  onSelect: (track: MusicTrack) => void;
  onActions: (track: MusicTrack) => void;
}) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    if (!query) return items;
    const q = query.toLowerCase();
    return items.filter((item) => item.name.toLowerCase().includes(q));
  }, [items, query]);

  return (
    <View style={styles.screen}>
      <ListHeader
        eyebrow="music"
        count={filtered.length}
        query={query}
        onQuery={setQuery}
        sort={sort}
        onSort={onSort}
      />

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.listContent,
          hasMiniPlayer && { paddingBottom: 96 },
        ]}
        initialNumToRender={12}
        maxToRenderPerBatch={12}
        windowSize={7}
        removeClippedSubviews
        getItemLayout={useCallback(
          (_: ArrayLike<MusicTrack> | null | undefined, index: number) => ({
            length: ROW_HEIGHT,
            offset: ROW_HEIGHT * index,
            index,
          }),
          [],
        )}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No tracks found.</Text>
        }
        renderItem={({ item: track }) => (
          <MusicRow
            track={track}
            active={activeId === track.id}
            isPlaying={isPlaying}
            onSelect={onSelect}
            onActions={onActions}
          />
        )}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  listContent: {
    paddingVertical: 4,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 64,
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  rowActive: {
    backgroundColor: "rgba(255, 136, 0, 0.12)",
  },
  pressed: {
    opacity: 0.75,
  },
  rowCopy: {
    flex: 1,
    gap: 2,
  },
  title: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "600",
  },
  titleActive: {
    color: colors.accent,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 12,
    fontVariant: ["tabular-nums"],
  },
  eqWrap: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 3,
    height: 18,
    paddingHorizontal: 2,
  },
  eqBar: {
    width: 3,
    height: 18,
    borderRadius: 2,
    backgroundColor: colors.accent,
  },
  moreButton: {
    width: 36,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    marginRight: -6,
  },
  emptyText: {
    color: colors.textMuted,
    textAlign: "center",
    marginTop: 48,
    fontSize: 15,
  },
});
