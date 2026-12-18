import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import type { Person } from '../db/types';
import { fonts, label, type Palette } from '../ui/theme';
import { CARD_HEIGHT, type Geometry, MAX_ANGLE, PERSPECTIVE, SLOT } from './geometry';
import { metaLine, tiltFor } from './sorting';

interface Props {
  person: Person;
  index: number;
  scrollY: SharedValue<number>;
  geo: Geometry;
  width: number;
  focused: boolean;
  zIndex: number;
  top: number;
  palette: Palette;
}

function DrumCardImpl({ person, index, scrollY, geo, width, focused, zIndex, top, palette }: Props) {
  const tilt = tiltFor(person.id);
  const { step, radius, limit } = geo;

  const cardStyle = useAnimatedStyle(() => {
    const d = index - scrollY.value / SLOT;
    if (Math.abs(d) > limit) return { opacity: 0, transform: [{ translateY: 10000 }] };
    const theta = d * step;
    const rad = (theta * Math.PI) / 180;
    const y = radius * Math.sin(rad);
    const z = radius * Math.cos(rad) - radius; // <= 0: further from the viewer
    const scale = PERSPECTIVE / (PERSPECTIVE - z); // RN has no translateZ, so fake depth with scale
    return {
      opacity: Math.max(0, 1 - Math.abs(theta) / MAX_ANGLE),
      transform: [
        { perspective: PERSPECTIVE },
        { translateY: y },
        { scale },
        { rotateX: `${-theta}deg` },
        { rotateZ: `${tilt}deg` },
      ],
    };
  });

  // Slivers carry the name; only cards near focus show the association and meta line.
  const detailStyle = useAnimatedStyle(() => {
    const theta = (index - scrollY.value / SLOT) * step;
    return { opacity: Math.max(0, 1 - Math.abs(theta) / 23) };
  });

  return (
    <Animated.View
      style={[
        styles.card,
        {
          width,
          top,
          zIndex,
          backgroundColor: palette.card,
          borderTopColor: palette.cardHi,
          shadowColor: palette.shadow,
          shadowOpacity: focused ? 0.34 : 0.26,
          shadowRadius: focused ? 20 : 11,
          shadowOffset: { width: 0, height: focused ? 18 : 10 },
        },
        cardStyle,
      ]}
    >
      <View style={[styles.spine, { backgroundColor: palette.accent, opacity: focused ? 1 : 0 }]} />
      <Text style={[styles.name, { color: palette.ink }]} numberOfLines={1}>
        {person.name}
      </Text>
      <Animated.View style={[styles.detail, detailStyle]}>
        {person.association ? (
          <Text style={[styles.assoc, { color: palette.ink2 }]} numberOfLines={1}>
            {person.association}
          </Text>
        ) : null}
        <Text style={[styles.meta, { color: palette.ink3 }]} numberOfLines={1}>
          {metaLine(person)}
        </Text>
      </Animated.View>
      {/* the punch hole, like a real rolodex card */}
      <View style={[styles.punch, { borderColor: palette.rule }]} />
    </Animated.View>
  );
}

export const DrumCard = memo(DrumCardImpl);

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    alignSelf: 'center',
    height: CARD_HEIGHT,
    borderRadius: 3,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingVertical: 13,
    paddingLeft: 20,
    paddingRight: 18,
    justifyContent: 'center',
    gap: 3,
    overflow: 'visible',
  },
  spine: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
    borderTopLeftRadius: 3,
    borderBottomLeftRadius: 3,
  },
  name: {
    fontFamily: fonts.serif,
    fontSize: 27,
    lineHeight: 29,
  },
  detail: { gap: 3 },
  assoc: {
    fontFamily: fonts.sans,
    fontSize: 13.5,
    lineHeight: 17,
  },
  meta: {
    ...label,
    fontSize: 10,
    letterSpacing: 1.3,
  },
  punch: {
    position: 'absolute',
    right: 14,
    bottom: 9,
    width: 16,
    height: 5,
    borderWidth: 1,
    borderTopWidth: 0,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    opacity: 0.7,
  },
});
