import * as Haptics from 'expo-haptics';
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { type GestureResponderEvent, type LayoutChangeEvent, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import type { Person } from '../db/types';
import type { Palette } from '../ui/theme';
import { DrumCard } from './DrumCard';
import { CARD_HEIGHT, geometry, MAX_CARD_WIDTH, SLOT } from './geometry';
import { IndexRail } from './IndexRail';
import { railKeys, type SortMode } from './sorting';

interface Props {
  order: Person[];
  mode: SortMode;
  palette: Palette;
  /** The person to keep in focus when `order` changes (re-sort, new card). */
  anchorId: string | null;
  onFocus: (person: Person) => void;
  /** Tapping the focused card opens it. */
  onOpen: (person: Person) => void;
}

/**
 * A rolodex drum: cards sit on a cylinder and scroll drives rotation.
 * An invisible snapping ScrollView drives the angle; the cards live in a separate,
 * non-interactive stage behind it. Ported from the HTML prototype.
 */
export function Drum({ order, mode, palette, anchorId, onFocus, onOpen }: Props) {
  const reduceMotion = useReducedMotion();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const geo = useMemo(() => geometry(size.height, reduceMotion), [size.height, reduceMotion]);

  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const scrollY = useSharedValue(0);
  const [focus, setFocus] = useState(0);
  const focusRef = useRef(0);

  const count = order.length;
  const keys = useMemo(() => railKeys(order, mode), [order, mode]);

  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollY.value = e.contentOffset.y;
    },
  });

  // The reaction below runs on the UI thread and can call back with a stale closure right after
  // a re-sort, so read the latest order and callback through refs.
  const orderRef = useRef(order);
  orderRef.current = order;
  const onFocusRef = useRef(onFocus);
  onFocusRef.current = onFocus;

  const handleFocus = useCallback((index: number) => {
    focusRef.current = index;
    setFocus(index);
    const person = orderRef.current[index];
    if (person) onFocusRef.current(person);
    // The soft tick as each card lands is what makes it feel physical.
    Haptics.selectionAsync();
  }, []);

  useAnimatedReaction(
    () => Math.min(Math.max(Math.round(scrollY.value / SLOT), 0), Math.max(count - 1, 0)),
    (current, previous) => {
      if (previous !== null && current !== previous) scheduleOnRN(handleFocus, current);
    },
    [count, handleFocus]
  );

  const scrollToIndex = useCallback(
    (index: number, animated = false) => {
      const y = index * SLOT;
      scrollRef.current?.scrollTo({ y, animated });
      if (!animated) {
        scrollY.value = y;
        focusRef.current = index;
        setFocus(index);
        const person = orderRef.current[index];
        if (person) onFocusRef.current(person);
      }
    },
    [scrollRef, scrollY]
  );

  // Sort switching (or a new card) keeps the person you're looking at in focus.
  useLayoutEffect(() => {
    if (count === 0 || size.height === 0) return;
    const i = anchorId ? order.findIndex((p) => p.id === anchorId) : -1;
    scrollToIndex(i >= 0 ? i : Math.min(focusRef.current, count - 1));
    // Only when the order itself changes, not on every focus move.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order, size.height]);

  // Tap the card in focus to open it; tap another card to bring it into focus.
  const onTap = (e: GestureResponderEvent) => {
    // locationY is relative to the full-height tap target; the web preview only has offsetY.
    const y = e.nativeEvent.locationY ?? (e.nativeEvent as unknown as { offsetY?: number }).offsetY ?? -1;
    const index = Math.floor(y / SLOT);
    if (index < 0 || index >= count) return;
    if (index === focusRef.current) onOpen(order[index]);
    else scrollToIndex(index, true);
  };

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize({ width, height });
  };

  const pad = Math.max(0, (size.height - SLOT) / 2);
  const cardWidth = Math.min(MAX_CARD_WIDTH, size.width - 92);
  const cardTop = size.height / 2 - CARD_HEIGHT / 2;

  // Only mount cards that can be visible, plus a margin for fast flings.
  const span = Math.ceil(geo.limit) + 4;
  const from = Math.max(0, focus - span);
  const to = Math.min(count - 1, focus + span);
  const visible: number[] = [];
  for (let i = from; i <= to; i++) visible.push(i);
  // Paint far cards first so nearer ones sit on top.
  visible.sort((a, b) => Math.abs(b - focus) - Math.abs(a - focus));

  let activeKey = 0;
  keys.forEach((k, i) => {
    if (k.index <= focus) activeKey = i;
  });

  return (
    <View style={styles.root} onLayout={onLayout}>
      {size.height > 0 && (
        <>
          {/* read-position tick: the drum's read line (the rail marks the right side) */}
          <View pointerEvents="none" style={[styles.ticks, { top: size.height / 2 - 1, width: cardWidth }]}>
            <View style={[styles.tick, { left: -26, backgroundColor: palette.accent }]} />
          </View>

          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            {visible.map((i) => (
              <DrumCard
                key={order[i].id}
                person={order[i]}
                index={i}
                scrollY={scrollY}
                geo={geo}
                width={cardWidth}
                top={cardTop}
                focused={i === focus}
                zIndex={900 - Math.abs(i - focus)}
                palette={palette}
              />
            ))}
          </View>

          <Animated.ScrollView
            ref={scrollRef}
            style={StyleSheet.absoluteFill}
            contentContainerStyle={{ paddingTop: pad, paddingBottom: pad }}
            onScroll={onScroll}
            scrollEventThrottle={16}
            snapToInterval={SLOT}
            decelerationRate="fast"
            showsVerticalScrollIndicator={false}
            accessibilityLabel="Rolodex"
          >
            <Pressable
              onPress={onTap}
              style={{ height: count * SLOT }}
              accessibilityRole="button"
              accessibilityLabel={order[focus] ? `Open ${order[focus].name}` : undefined}
            />
          </Animated.ScrollView>

          <IndexRail
            keys={keys}
            activeIndex={activeKey}
            palette={palette}
            onSeek={(index) => scrollToIndex(index)}
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  ticks: { position: 'absolute', alignSelf: 'center', height: 0, zIndex: 5 },
  tick: { position: 'absolute', top: -1, width: 16, height: 2, opacity: 0.55 },
});
