import { StyleSheet, View } from "react-native";
import { colors } from "../theme";
import Icon from "./Icon";

export default function MediaArtwork({
  color,
  large = false,
  active = false,
  size: customSize,
}: {
  color: string;
  large?: boolean;
  active?: boolean;
  size?: number;
}) {
  const size = customSize ?? (large ? 220 : 44);
  const radius = large ? 28 : 10;

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: radius,
          borderColor: large || active ? `${color}40` : colors.border,
          backgroundColor: colors.surfaceElevated,
        },
      ]}
    >
      <Icon name="music" size={large ? 58 : 22} color={color} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    overflow: "hidden",
  },
});
