import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { colors } from "../theme";

export type IconName =
  | "alert"
  | "arrowDown"
  | "back"
  | "brightness"
  | "close"
  | "forward10"
  | "more"
  | "music"
  | "next"
  | "order"
  | "pause"
  | "play"
  | "previous"
  | "rename"
  | "rewind10"
  | "rotate"
  | "search"
  | "shuffle"
  | "sort"
  | "speaker"
  | "trash"
  | "video"
  | "volumeOff";

export default function Icon({
  name,
  size = 20,
  color = colors.text,
}: {
  name: IconName;
  size?: number;
  color?: string;
}) {
  switch (name) {
    case "alert":
      return <Ionicons name="alert-circle-outline" size={size} color={color} />;
    case "arrowDown":
      return <Ionicons name="chevron-down" size={size} color={color} />;
    case "back":
      return <Ionicons name="chevron-back" size={size} color={color} />;
    case "brightness":
      return <Ionicons name="sunny-outline" size={size} color={color} />;
    case "close":
      return <Ionicons name="close-circle" size={size} color={color} />;
    case "forward10":
      return <MaterialCommunityIcons name="fast-forward-10" size={size} color={color} />;
    case "rewind10":
      return <MaterialCommunityIcons name="rewind-10" size={size} color={color} />;
    case "rotate":
      return <MaterialCommunityIcons name="screen-rotation" size={size} color={color} />;
    case "more":
      return <Ionicons name="ellipsis-vertical" size={size} color={color} />;
    case "music":
      return <Ionicons name="musical-notes" size={size} color={color} />;
    case "next":
      return <Ionicons name="play-skip-forward" size={size} color={color} />;
    case "order":
      return <Ionicons name="list-outline" size={size} color={color} />;
    case "previous":
      return <Ionicons name="play-skip-back" size={size} color={color} />;
    case "pause":
      return <Ionicons name="pause" size={size} color={color} />;
    case "play":
      return <Ionicons name="play" size={size} color={color} />;
    case "rename":
      return <Ionicons name="pencil-outline" size={size} color={color} />;
    case "search":
      return <Ionicons name="search" size={size} color={color} />;
    case "shuffle":
      return <Ionicons name="shuffle" size={size} color={color} />;
    case "sort":
      return <Ionicons name="swap-vertical" size={size} color={color} />;
    case "speaker":
      return <Ionicons name="volume-high" size={size} color={color} />;
    case "volumeOff":
      return <Ionicons name="volume-mute" size={size} color={color} />;
    case "trash":
      return <Ionicons name="trash-outline" size={size} color={color} />;
    case "video":
      return <Ionicons name="film-outline" size={size} color={color} />;
  }
}
