import { Image, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { colors } from "../theme";
import Icon from "./Icon";

export type SortMode = "Name" | "Date" | "Duration";

const SORT_MODES: SortMode[] = ["Name", "Date", "Duration"];

export default function ListHeader({
  eyebrow,
  count,
  query,
  onQuery,
  sort,
  onSort,
}: {
  eyebrow: string;
  count: number;
  query: string;
  onQuery: (value: string) => void;
  sort: SortMode;
  onSort: (value: SortMode) => void;
}) {
  const cycleSort = () => {
    const idx = SORT_MODES.indexOf(sort);
    onSort(SORT_MODES[(idx + 1) % SORT_MODES.length]);
  };

  return (
    <View style={styles.header}>
      <View style={styles.brandLine}>
        <View style={styles.brandIdentity}>
          <Image
            source={require("../../assets/brand-mark.png")}
            style={styles.brandLogo}
            resizeMode="contain"
            accessibilityIgnoresInvertColors
          />
          <Text style={styles.brandTitle}>zplayer</Text>
        </View>
        <Text style={styles.countText}>
          {count} {count === 1 ? "item" : "items"}
        </Text>
      </View>

      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Icon name="search" size={18} color={colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            value={query}
            onChangeText={onQuery}
            placeholder={`Search ${eyebrow.toLowerCase()}`}
            placeholderTextColor={colors.textDim}
            returnKeyType="search"
            accessibilityLabel={`Search ${eyebrow.toLowerCase()}`}
          />
          {query.length > 0 && (
            <Pressable
              style={({ pressed }) => [
                styles.clearBtn,
                pressed && styles.pressed,
              ]}
              onPress={() => onQuery("")}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
            >
              <Icon name="close" size={18} color={colors.textMuted} />
            </Pressable>
          )}
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.sortButton,
            pressed && styles.sortPressed,
          ]}
          onPress={cycleSort}
          accessibilityRole="button"
          accessibilityLabel={`Sort by ${sort}`}
          accessibilityHint="Cycles between Name, Date, and Duration"
        >
          <Icon name="sort" size={16} color={colors.accent} />
          <Text style={styles.sortText}>{sort}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  brandLine: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brandIdentity: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  brandLogo: {
    width: 20,
    height: 22,
  },
  brandTitle: {
    fontSize: 21,
    lineHeight: 24,
    fontWeight: "600",
    color: colors.text,
    letterSpacing: 0,
    includeFontPadding: false,
    textAlignVertical: "center",
  },
  countText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  searchBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingLeft: 12,
    paddingRight: 6,
    minHeight: 48,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontSize: 15,
    paddingVertical: 8,
  },
  clearBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  sortButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 48,
  },
  sortPressed: {
    opacity: 0.78,
    transform: [{ scale: 0.97 }],
  },
  sortText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "600",
  },
  pressed: {
    opacity: 0.72,
  },
});
