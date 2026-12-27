import { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { colors } from "../theme";

function LaunchEqualizer({ active }: { active: boolean }) {
  const b1 = useRef(new Animated.Value(0.45)).current;
  const b2 = useRef(new Animated.Value(0.9)).current;
  const b3 = useRef(new Animated.Value(0.6)).current;
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setReduceMotion)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!active || reduceMotion) {
      b1.stopAnimation();
      b2.stopAnimation();
      b3.stopAnimation();
      b1.setValue(0.5);
      b2.setValue(0.95);
      b3.setValue(0.65);
      return;
    }

    const pulse = (val: Animated.Value, min: number, max: number, dur: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(val, {
            toValue: max,
            duration: dur,
            useNativeDriver: true,
          }),
          Animated.timing(val, {
            toValue: min,
            duration: dur,
            useNativeDriver: true,
          }),
        ]),
      );

    const a1 = pulse(b1, 0.35, 0.9, 340);
    const a2 = pulse(b2, 0.45, 1.0, 280);
    const a3 = pulse(b3, 0.3, 0.85, 390);
    a1.start();
    a2.start();
    a3.start();
    return () => {
      a1.stop();
      a2.stop();
      a3.stop();
    };
  }, [active, reduceMotion, b1, b2, b3]);

  return (
    <View style={styles.eqWrap}>
      <Animated.View style={[styles.eqBar, { transform: [{ scaleY: b1 }] }]} />
      <Animated.View style={[styles.eqBar, { transform: [{ scaleY: b2 }] }]} />
      <Animated.View style={[styles.eqBar, { transform: [{ scaleY: b3 }] }]} />
    </View>
  );
}

export default function LaunchScreen({
  ready,
  permissionDenied,
  statusText,
  onRequestPermission,
}: {
  ready: boolean;
  permissionDenied: boolean;
  statusText: string;
  onRequestPermission: () => void;
}) {
  const [mounted, setMounted] = useState(true);
  const exitAnim = useRef(new Animated.Value(1)).current;
  const reduceMotionRef = useRef(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then((val) => {
        reduceMotionRef.current = val;
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!ready || !mounted) return;
    if (reduceMotionRef.current) {
      setMounted(false);
      return;
    }
    Animated.timing(exitAnim, {
      toValue: 0,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) setMounted(false);
    });
  }, [ready, mounted, exitAnim]);

  if (!mounted) return null;

  return (
    <Animated.View
      style={[
        styles.overlay,
        {
          opacity: exitAnim,
          transform: [
            {
              scale: exitAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [1.03, 1],
              }),
            },
          ],
        },
      ]}
      pointerEvents={ready ? "none" : "auto"}
    >
      <View style={styles.center}>
        <View style={styles.logoCard}>
          <Image
            source={require("../../assets/brand-mark.png")}
            style={styles.logo}
            resizeMode="contain"
            accessibilityIgnoresInvertColors
          />
        </View>

        <Text style={styles.brand}>zplayer</Text>

        {permissionDenied ? (
          <View style={styles.permissionBox}>
            <Text style={styles.permissionMsg}>
              Allow access to your device's audio and video files to load your
              library offline.
            </Text>
            <Pressable
              style={({ pressed }) => [
                styles.permissionBtn,
                pressed && styles.btnPressed,
              ]}
              onPress={onRequestPermission}
              accessibilityRole="button"
              accessibilityLabel="Allow media access"
            >
              <Text style={styles.permissionBtnText}>Allow media access</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.loadingRow}>
            <LaunchEqualizer active={!ready} />
            <Text style={styles.status}>{statusText}</Text>
          </View>
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 50,
    backgroundColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  center: {
    alignItems: "center",
    gap: 16,
    maxWidth: 320,
    width: "100%",
  },
  logoCard: {
    width: 76,
    height: 76,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  logo: {
    width: 36,
    height: 40,
  },
  brand: {
    color: colors.text,
    fontSize: 26,
    fontWeight: "600",
    letterSpacing: 0,
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 4,
  },
  eqWrap: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 3,
    height: 16,
  },
  eqBar: {
    width: 3,
    height: 16,
    borderRadius: 2,
    backgroundColor: colors.accent,
  },
  status: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: "500",
  },
  permissionBox: {
    alignItems: "center",
    gap: 16,
    marginTop: 4,
  },
  permissionMsg: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  permissionBtn: {
    backgroundColor: colors.accent,
    paddingHorizontal: 24,
    minHeight: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  btnPressed: {
    opacity: 0.82,
    transform: [{ scale: 0.97 }],
  },
  permissionBtnText: {
    color: colors.bg,
    fontSize: 15,
    fontWeight: "600",
  },
});
