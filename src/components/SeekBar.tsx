import { type ComponentRef, useEffect, useRef, useState } from "react";
import {
  Animated,
  type GestureResponderEvent,
  type LayoutChangeEvent,
  StyleSheet,
  View,
} from "react-native";
import { colors } from "../theme";

export default function SeekBar({
  value,
  max,
  onChange,
  trackHeight = 5,
  thumbSize = 18,
  activeColor = colors.accent,
  trackColor = "rgba(255, 255, 255, 0.24)",
  thumbColor = colors.accent,
  accessibilityLabel,
}: {
  value: number;
  max: number;
  onChange: (next: number) => void;
  trackHeight?: number;
  thumbSize?: number;
  activeColor?: string;
  trackColor?: string;
  thumbColor?: string;
  accessibilityLabel?: string;
}) {
  const [width, setWidth] = useState(0);
  const [dragging, setDragging] = useState(false);

  const barRef = useRef<ComponentRef<typeof View>>(null);
  const pageXRef = useRef(0);
  const widthRef = useRef(0);
  const draggingRef = useRef(false);
  const lastEmitRef = useRef(0);
  const ratioAnim = useRef(new Animated.Value(0)).current;

  const safeMax = Math.max(1, max);
  const propRatio = Math.max(0, Math.min(1, value / safeMax));
  const activeThumb = dragging ? thumbSize + 4 : thumbSize;

  useEffect(() => {
    if (!draggingRef.current) {
      ratioAnim.setValue(propRatio);
    }
  }, [propRatio, ratioAnim]);

  const applyPageX = (pageX: number, forceEmit = false) => {
    const w = widthRef.current;
    if (w <= 0) return;
    const localX = Math.max(0, Math.min(w, pageX - pageXRef.current));
    const nextRatio = localX / w;
    ratioAnim.setValue(nextRatio);

    const now = Date.now();
    if (forceEmit || now - lastEmitRef.current >= 32) {
      lastEmitRef.current = now;
      onChange(nextRatio * safeMax);
    }
  };

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    widthRef.current = w;
    setWidth(w);
    barRef.current?.measureInWindow((x) => {
      pageXRef.current = x;
    });
  };

  const handleGrant = (e: GestureResponderEvent) => {
    const pageX = e.nativeEvent.pageX;
    draggingRef.current = true;
    setDragging(true);
    barRef.current?.measureInWindow((x, _y, measuredWidth) => {
      pageXRef.current = x;
      if (measuredWidth > 0) {
        widthRef.current = measuredWidth;
      }
      applyPageX(pageX, true);
    });
  };

  const handleMove = (e: GestureResponderEvent) => {
    applyPageX(e.nativeEvent.pageX);
  };

  const handleRelease = (e: GestureResponderEvent) => {
    applyPageX(e.nativeEvent.pageX, true);
    draggingRef.current = false;
    setDragging(false);
  };

  const handleTerminate = () => {
    draggingRef.current = false;
    setDragging(false);
  };

  return (
    <View
      ref={barRef}
      style={styles.touchArea}
      onLayout={handleLayout}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={handleGrant}
      onResponderMove={handleMove}
      onResponderRelease={handleRelease}
      onResponderTerminate={handleTerminate}
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{
        min: 0,
        max: Math.round(safeMax),
        now: Math.round(value),
      }}
    >
      <View
        style={[
          styles.track,
          {
            height: trackHeight,
            borderRadius: trackHeight / 2,
            backgroundColor: trackColor,
          },
        ]}
      >
        {width > 0 && (
          <Animated.View
            style={[
              styles.fill,
              {
                width,
                height: trackHeight,
                borderRadius: trackHeight / 2,
                backgroundColor: activeColor,
                transform: [
                  {
                    translateX: ratioAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [-width / 2, 0],
                    }),
                  },
                  {
                    scaleX: ratioAnim,
                  },
                ],
              },
            ]}
          />
        )}
      </View>

      {width > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.thumb,
            {
              width: activeThumb,
              height: activeThumb,
              borderRadius: activeThumb / 2,
              backgroundColor: thumbColor,
              transform: [
                {
                  translateX: ratioAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, Math.max(0, width - activeThumb)],
                  }),
                },
              ],
            },
          ]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  touchArea: {
    width: "100%",
    height: 48,
    justifyContent: "center",
  },
  track: {
    width: "100%",
    overflow: "hidden",
  },
  fill: {
    position: "absolute",
    left: 0,
    top: 0,
  },
  thumb: {
    position: "absolute",
    left: 0,
    elevation: 3,
    shadowColor: "#000000",
    shadowOpacity: 0.35,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
  },
});
