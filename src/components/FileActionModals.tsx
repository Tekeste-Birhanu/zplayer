import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "../theme";
import Icon from "./Icon";

export type ActionTarget = {
  id: string;
  kind: "music" | "video";
  name: string;
  baseName: string;
  extension: string;
};

type Stage = "menu" | "rename" | "delete";

const INVALID_FILENAME_CHARS = /[\\/:*?"<>|]/;

export default function FileActionModals({
  target,
  onClose,
  onRename,
  onDelete,
}: {
  target: ActionTarget | null;
  onClose: () => void;
  onRename: (target: ActionTarget, name: string) => void;
  onDelete: (target: ActionTarget) => void;
}) {
  const insets = useSafeAreaInsets();
  const [stage, setStage] = useState<Stage>("menu");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const enterAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (target) {
      setStage("menu");
      setName(target.baseName);
      setError(null);
      enterAnim.setValue(0);
      Animated.timing(enterAnim, {
        toValue: 1,
        duration: 200,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    }
  }, [target, enterAnim]);

  if (!target) return null;

  const trimmed = name.trim();
  const hasInvalidChars = INVALID_FILENAME_CHARS.test(trimmed);

  const save = () => {
    if (!trimmed) return;
    if (hasInvalidChars) {
      setError('Filename cannot contain \\ / : * ? " < > |');
      return;
    }
    onRename(target, trimmed);
    onClose();
  };

  return (
    <Modal
      visible={Boolean(target)}
      transparent
      animationType="fade"
      statusBarTranslucent
      supportedOrientations={["portrait", "landscape"]}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.kav}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <Pressable style={styles.scrim} onPress={onClose}>
        {stage === "menu" && (
          <Animated.View
            style={[
              styles.sheet,
              {
                paddingBottom: Math.max(insets.bottom, 16) + 8,
                transform: [
                  {
                    translateY: enterAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [80, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            <Pressable onPress={(e) => e.stopPropagation()} style={styles.sheetInner}>
            <View style={styles.handle} />
            <Text style={styles.sheetTitle} numberOfLines={2}>
              {target.name}
            </Text>

            <Pressable
              style={({ pressed }) => [
                styles.sheetAction,
                pressed && styles.btnPressed,
              ]}
              onPress={() => setStage("rename")}
              accessibilityRole="button"
            >
              <Icon name="rename" size={20} color={colors.text} />
              <Text style={styles.sheetActionText}>Rename</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.sheetAction,
                styles.sheetDanger,
                pressed && styles.btnPressed,
              ]}
              onPress={() => setStage("delete")}
              accessibilityRole="button"
            >
              <Icon name="trash" size={20} color={colors.danger} />
              <Text style={[styles.sheetActionText, { color: colors.danger }]}>
                Delete
              </Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.sheetCancel,
                pressed && styles.btnPressed,
              ]}
              onPress={onClose}
              accessibilityRole="button"
            >
              <Text style={styles.sheetCancelText}>Cancel</Text>
            </Pressable>
            </Pressable>
          </Animated.View>
        )}

        {stage === "rename" && (
          <Pressable style={styles.dialog} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.dialogTitle}>Rename file</Text>
            <Text style={styles.fieldLabel}>Filename</Text>

            <View style={styles.renameRow}>
              <TextInput
                style={styles.renameInput}
                autoFocus
                value={name}
                onChangeText={(text) => {
                  setName(text);
                  if (error) setError(null);
                }}
                onSubmitEditing={save}
                placeholder="Enter filename"
                placeholderTextColor={colors.textDim}
              />
              {target.extension ? (
                <View style={styles.extPill}>
                  <Text style={styles.extText}>{target.extension}</Text>
                </View>
              ) : null}
            </View>

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <View style={styles.dialogActions}>
              <Pressable
                style={({ pressed }) => [
                  styles.btnSecondary,
                  pressed && styles.btnPressed,
                ]}
                onPress={onClose}
                accessibilityRole="button"
              >
                <Text style={styles.btnSecondaryText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [
                  styles.btnPrimary,
                  !trimmed && styles.btnDisabled,
                  pressed && trimmed && styles.btnPressed,
                ]}
                disabled={!trimmed}
                onPress={save}
                accessibilityRole="button"
              >
                <Text style={styles.btnPrimaryText}>Save</Text>
              </Pressable>
            </View>
          </Pressable>
        )}

        {stage === "delete" && (
          <Pressable style={styles.dialog} onPress={(e) => e.stopPropagation()}>
            <View style={styles.deleteBadge}>
              <Icon name="trash" size={24} color={colors.danger} />
            </View>
            <Text style={styles.dialogTitle}>Delete this file?</Text>
            <Text style={styles.deleteBody}>
              <Text style={styles.deleteFileName}>{target.name}</Text> will be
              permanently removed from this device. This cannot be undone.
            </Text>

            <View style={styles.dialogActions}>
              <Pressable
                style={({ pressed }) => [
                  styles.btnSecondary,
                  pressed && styles.btnPressed,
                ]}
                onPress={onClose}
                accessibilityRole="button"
              >
                <Text style={styles.btnSecondaryText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [
                  styles.btnDanger,
                  pressed && styles.btnPressed,
                ]}
                onPress={() => {
                  onDelete(target);
                  onClose();
                }}
                accessibilityRole="button"
              >
                <Text style={styles.btnDangerText}>Delete</Text>
              </Pressable>
            </View>
          </Pressable>
        )}
      </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  kav: {
    flex: 1,
  },
  scrim: {
    flex: 1,
    backgroundColor: colors.scrim,
    justifyContent: "flex-end",
  },
  btnPressed: {
    opacity: 0.78,
    transform: [{ scale: 0.97 }],
  },
  sheet: {
    width: "100%",
    maxWidth: 420,
    alignSelf: "center",
    backgroundColor: colors.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 24,
  },
  sheetInner: {
    gap: 10,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: "center",
    marginBottom: 6,
  },
  sheetTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 6,
  },
  sheetAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.surfaceElevated,
    borderRadius: 12,
    padding: 14,
  },
  sheetDanger: {
    backgroundColor: colors.dangerSoft,
  },
  sheetActionText: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "600",
  },
  sheetCancel: {
    marginTop: 4,
    alignItems: "center",
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sheetCancelText: {
    color: colors.textMuted,
    fontSize: 15,
    fontWeight: "600",
  },
  dialog: {
    width: "90%",
    maxWidth: 400,
    alignSelf: "center",
    marginBottom: "auto",
    marginTop: "auto",
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    gap: 12,
  },
  dialogTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "600",
  },
  fieldLabel: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "600",
  },
  renameRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingLeft: 12,
    paddingRight: 8,
    height: 46,
    gap: 8,
  },
  renameInput: {
    flex: 1,
    color: colors.text,
    fontSize: 15,
  },
  extPill: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  extText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "600",
  },
  errorText: {
    color: colors.danger,
    fontSize: 12,
    fontWeight: "500",
  },
  deleteBadge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.dangerSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  deleteBody: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
  deleteFileName: {
    color: colors.text,
    fontWeight: "600",
  },
  dialogActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    marginTop: 6,
  },
  btnSecondary: {
    paddingHorizontal: 16,
    minHeight: 44,
    justifyContent: "center",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  btnSecondaryText: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: "600",
  },
  btnPrimary: {
    paddingHorizontal: 18,
    minHeight: 44,
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: colors.accent,
  },
  btnPrimaryText: {
    color: colors.bg,
    fontSize: 14,
    fontWeight: "600",
  },
  btnDanger: {
    paddingHorizontal: 18,
    minHeight: 44,
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: colors.danger,
  },
  btnDangerText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: "600",
  },
  btnDisabled: {
    opacity: 0.45,
  },
});
