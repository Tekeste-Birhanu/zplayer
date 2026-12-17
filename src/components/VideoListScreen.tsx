import { memo, useEffect, useMemo, useState } from "react";
import { FlatList, Image, Pressable, StyleSheet, Text, View } from "react-native";
import type { VideoFile } from "../data/mockMedia";
import { getVideoThumbnail } from "../services/mediaLibrary";
import { colors } from "../theme";
import { formatShortDate, formatTime } from "../utils/format";
import Icon from "./Icon";
import ListHeader, { type SortMode } from "./ListHeader";

const VideoCard = memo(function VideoCard({
  video,
  onSelect,
  onActions,
}: {
  video: VideoFile;
  onSelect: (video: VideoFile) => void;
  onActions: (video: VideoFile) => void;
}) {
  const [thumbUri, setThumbUri] = useState<string | null>(
    video.thumbnailUri ?? null,
  );

  useEffect(() => {
    let active = true;
    if (video.thumbnailUri) {
      setThumbUri(video.thumbnailUri);
      return;
    }
    if (!video.uri) return;
    getVideoThumbnail(video.uri).then((uri) => {
      if (active && uri) setThumbUri(uri);
    });
    return () => {
      active = false;
    };
  }, [video.uri, video.thumbnailUri]);

  return (
    <Pressable
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      onPress={() => onSelect(video)}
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
          style={styles.moreButton}
          hitSlop={8}
          onPress={(e) => {
            e.stopPropagation();
            onActions(video);
          }}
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
          {video.size} • {formatShortDate(video.date)}
        </Text>
      </View>
    </Pressable>
  );
});

export default memo(function VideoListScreen({
  items,
  hasMiniPlayer,
  onSelect,
  onActions,
}: {
  items: VideoFile[];
  hasMiniPlayer: boolean;
  onSelect: (video: VideoFile) => void;
  onActions: (video: VideoFile) => void;
}) {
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
        data={filtered}
        keyExtractor={(item) => item.id}
        numColumns={2}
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
          <Text style={styles.emptyText}>No videos found.</Text>
        }
        renderItem={({ item: video }) => (
          <VideoCard
            video={video}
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
    maxWidth: "50%",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    overflow: "hidden",
  },
  pressed: {
    opacity: 0.84,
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
    backgroundColor: "rgba(255, 136, 0, 0.08)",
  },
  durationBadge: {
    position: "absolute",
    right: 6,
    bottom: 6,
    backgroundColor: "rgba(14, 15, 19, 0.82)",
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
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(14, 15, 19, 0.72)",
    alignItems: "center",
    justifyContent: "center",
  },
  cardBody: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 4,
    height: 64,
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
  emptyText: {
    color: colors.textMuted,
    textAlign: "center",
    marginTop: 48,
    fontSize: 15,
  },
});
