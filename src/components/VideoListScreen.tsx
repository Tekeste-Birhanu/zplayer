import { memo, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import type { VideoFile } from "../data/mockMedia";
import {
  getVideoThumbnail,
  resolveMediaSize,
} from "../services/mediaLibrary";
import { colors } from "../theme";
import { formatShortDate, formatTime } from "../utils/format";
import Icon from "./Icon";
import ListHeader, { type SortMode } from "./ListHeader";

const VideoCard = memo(function VideoCard({
  video,
  columns,
  onSelect,
  onActions,
}: {
  video: VideoFile;
  columns: number;
  onSelect: (video: VideoFile) => void;
  onActions: (video: VideoFile) => void;
}) {
  const [thumbUri, setThumbUri] = useState<string | null>(
    video.thumbnailUri ?? null,
  );
  const [sizeLabel, setSizeLabel] = useState<string>(video.size);

  useEffect(() => {
    let active = true;
    if (video.thumbnailUri) {
      setThumbUri(video.thumbnailUri);
    } else if (video.uri) {
      getVideoThumbnail(video.uri).then((uri) => {
        if (active && uri) setThumbUri(uri);
      });
    }
    if (!video.size && video.uri) {
      resolveMediaSize(video.uri).then((sz) => {
        if (active && sz) setSizeLabel(sz);
      });
    } else {
      setSizeLabel(video.size);
    }
    return () => {
      active = false;
    };
  }, [video.uri, video.thumbnailUri, video.size]);

  const metaLine = sizeLabel
    ? `${sizeLabel} • ${formatShortDate(video.date)}`
    : formatShortDate(video.date);

  const cardWidthPct = `${Math.floor(100 / columns)}%` as const;

  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        { maxWidth: cardWidthPct },
        pressed && styles.pressed,
      ]}
      onPress={() => onSelect(video)}
      accessibilityRole="button"
      accessibilityLabel={`${video.name}, ${formatTime(video.duration)}`}
    >
      <View style={styles.thumb}>
        {thumbUri ? (
          <Image
            source={{ uri: thumbUri }}
            style={styles.thumbImage}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.thumbHorizon} />
        )}
        <Pressable
          style={({ pressed }) => [
            styles.moreButton,
            pressed && styles.morePressed,
          ]}
          hitSlop={10}
          onPress={(e) => {
            e.stopPropagation();
            onActions(video);
          }}
          accessibilityRole="button"
          accessibilityLabel={`More options for ${video.name}`}
        >
          <Icon name="more" size={16} color={colors.white} />
        </Pressable>
        <View style={styles.durationBadge}>
          <Text style={styles.durationText}>
            {formatTime(video.duration)}
          </Text>
        </View>
      </View>

      <View style={styles.cardBody}>
        <Text style={styles.title} numberOfLines={2}>
          {video.name}
        </Text>
        <Text style={styles.subtitle} numberOfLines={1}>
          {metaLine}
        </Text>
      </View>
    </Pressable>
  );
});

export default memo(function VideoListScreen({
  items,
  isScanning = false,
  hasMiniPlayer,
  onSelect,
  onActions,
}: {
  items: VideoFile[];
  isScanning?: boolean;
  hasMiniPlayer: boolean;
  onSelect: (video: VideoFile) => void;
  onActions: (video: VideoFile) => void;
}) {
  const { width } = useWindowDimensions();
  const numColumns = width >= 900 ? 4 : width >= 600 ? 3 : 2;
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortMode>("Date");

  const filtered = useMemo(() => {
    const result = items.filter((item) =>
      item.name.toLowerCase().includes(query.toLowerCase()),
    );
    return [...result].sort((a, b) =>
      sort === "Name"
        ? a.name.localeCompare(b.name)
        : sort === "Duration"
          ? b.duration - a.duration
          : b.date.localeCompare(a.date),
    );
  }, [items, query, sort]);

  return (
    <View style={styles.screen}>
      <ListHeader
        eyebrow="video"
        count={filtered.length}
        query={query}
        onQuery={setQuery}
        sort={sort}
        onSort={setSort}
      />

      <FlatList
        key={numColumns}
        data={filtered}
        keyExtractor={(item) => item.id}
        numColumns={numColumns}
        columnWrapperStyle={styles.columnWrapper}
        contentContainerStyle={[
          styles.listContent,
          hasMiniPlayer && { paddingBottom: 96 },
        ]}
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={7}
        removeClippedSubviews
        ListEmptyComponent={
          isScanning ? (
            <View style={styles.emptyBox}>
              <ActivityIndicator size="small" color={colors.accent} />
              <Text style={styles.emptyText}>Scanning videos…</Text>
            </View>
          ) : query.length > 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>No matches for "{query}"</Text>
              <Pressable
                style={({ pressed }) => [
                  styles.clearSearchBtn,
                  pressed && styles.pressed,
                ]}
                onPress={() => setQuery("")}
                accessibilityRole="button"
              >
                <Text style={styles.clearSearchText}>Clear search</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>No video files found on device</Text>
            </View>
          )
        }
        renderItem={({ item: video }) => (
          <VideoCard
            video={video}
            columns={numColumns}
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
    padding: 16,
    gap: 12,
  },
  columnWrapper: {
    gap: 12,
  },
  card: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    overflow: "hidden",
  },
  pressed: {
    opacity: 0.84,
    transform: [{ scale: 0.985 }],
  },
  thumb: {
    aspectRatio: 16 / 9,
    width: "100%",
    backgroundColor: colors.surfaceElevated,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  thumbImage: {
    width: "100%",
    height: "100%",
  },
  thumbHorizon: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: "45%",
    backgroundColor: colors.accentSoft,
  },
  durationBadge: {
    position: "absolute",
    right: 6,
    bottom: 6,
    backgroundColor: colors.overlayHud,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  durationText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  moreButton: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.overlayControl,
    alignItems: "center",
    justifyContent: "center",
  },
  morePressed: {
    opacity: 0.72,
    transform: [{ scale: 0.92 }],
  },
  cardBody: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 4,
    minHeight: 64,
    justifyContent: "space-between",
  },
  title: {
    color: colors.text,
    fontSize: 13,
    lineHeight: 17,
    fontWeight: "600",
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 11,
    lineHeight: 14,
  },
  emptyBox: {
    alignItems: "center",
    justifyContent: "center",
    marginTop: 56,
    gap: 12,
    paddingHorizontal: 24,
  },
  emptyText: {
    color: colors.textMuted,
    textAlign: "center",
    fontSize: 15,
  },
  clearSearchBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  clearSearchText: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: "600",
  },
});
