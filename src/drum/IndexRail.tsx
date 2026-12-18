import { type ComponentRef, useRef } from 'react';
import { type GestureResponderEvent, type LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';

import { fonts, type Palette } from '../ui/theme';
import type { RailKey } from './sorting';

interface Props {
  keys: RailKey[];
  activeIndex: number; // index into keys
  palette: Palette;
  onSeek: (personIndex: number) => void;
}

/** Physical rolodexes had alphabet tabs. Tap or drag to throw yourself across the stack. */
export function IndexRail({ keys, activeIndex, palette, onSeek }: Props) {
  const column = useRef<ComponentRef<typeof View>>(null);
  const centers = useRef<number[]>([]);
  const origin = useRef(0);
  const last = useRef(-1);

  const seek = (pageY: number) => {
    const y = pageY - origin.current;
    let best = -1;
    let bestD = Infinity;
    centers.current.forEach((c, i) => {
      const d = Math.abs(y - c);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    if (best >= 0 && best !== last.current) {
      last.current = best;
      onSeek(keys[best].index);
    }
  };

  const onGrant = (e: GestureResponderEvent) => {
    const pageY = e.nativeEvent.pageY;
    last.current = -1;
    column.current?.measureInWindow((_x, y) => {
      origin.current = y;
      seek(pageY);
    });
  };

  return (
    <View
      style={styles.rail}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={onGrant}
      onResponderMove={(e) => seek(e.nativeEvent.pageY)}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View ref={column}>
        {keys.map((k, i) => (
          <View
            key={`${k.label}-${k.index}`}
            onLayout={(e: LayoutChangeEvent) => {
              const { y, height } = e.nativeEvent.layout;
              centers.current[i] = y + height / 2;
            }}
            style={[styles.tab, i === activeIndex && { backgroundColor: palette.accentSoft }]}
          >
            <Text style={[styles.label, { color: i === activeIndex ? palette.accent : palette.ink3 }]}>
              {k.label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  rail: {
    position: 'absolute',
    right: 6,
    top: 0,
    bottom: 0,
    width: 42,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
  },
  tab: {
    paddingHorizontal: 4,
    borderRadius: 2,
    alignItems: 'center',
  },
  label: {
    fontFamily: fonts.sansSemi,
    fontSize: 9,
    lineHeight: 12.5,
    letterSpacing: 0.6,
    fontVariant: ['tabular-nums'],
  },
});
