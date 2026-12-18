import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { usePeople } from '../db/PeopleStore';
import type { Person } from '../db/types';
import { Drum } from '../drum/Drum';
import { sectionLabel, SORTS, type SortMode, sortPeople } from '../drum/sorting';
import { Icon } from '../ui/Icon';
import { fonts, label, usePalette } from '../ui/theme';

export default function RolodexScreen() {
  const palette = usePalette();
  const { people, hasSamples, lastAddedId, clearSamples } = usePeople();
  const [mode, setMode] = useState<SortMode>('recent');
  const [focused, setFocused] = useState<Person | null>(null);

  const order = useMemo(() => sortPeople(people, mode), [people, mode]);
  // Keep the focused person across re-sorts; jump to someone you just added.
  const [anchorAddedId, setAnchorAddedId] = useState<string | null>(null);
  const anchorId = lastAddedId && lastAddedId !== anchorAddedId ? lastAddedId : (focused?.id ?? null);

  const onFocus = useCallback(
    (p: Person) => {
      setFocused(p);
      if (lastAddedId) setAnchorAddedId(lastAddedId);
    },
    [lastAddedId]
  );

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: palette.ground }]} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <View style={styles.bar}>
          <Text style={[styles.wordmark, { color: palette.ink }]}>
            Ro<Text style={{ fontFamily: fonts.serifItalic, color: palette.accent }}>l</Text>o
          </Text>
          <View style={styles.barRight}>
            <Text style={[styles.count, { color: palette.ink3 }]}>
              {people.length} {people.length === 1 ? 'name' : 'names'}
            </Text>
            <Pressable onPress={() => router.push('/search')} hitSlop={8} accessibilityRole="button" accessibilityLabel="Search">
              <Icon name="magnifyingglass" glyph="⌕" color={palette.ink2} />
            </Pressable>
            <Pressable onPress={() => router.push('/settings')} hitSlop={8} accessibilityRole="button" accessibilityLabel="Settings">
              <Icon name="gearshape" glyph="⚙︎" color={palette.ink2} />
            </Pressable>
            <Pressable
              onPress={() => router.push('/capture')}
              style={({ pressed }) => [styles.add, { backgroundColor: palette.accent, opacity: pressed ? 0.8 : 1 }]}
              accessibilityRole="button"
              accessibilityLabel="Add a name"
              hitSlop={8}
            >
              <Text style={[styles.addText, { color: palette.onAccent }]}>+</Text>
            </Pressable>
          </View>
        </View>

        <View style={[styles.sorts, { borderColor: palette.rule, backgroundColor: palette.chrome }]}>
          {SORTS.map((s) => {
            const on = s.mode === mode;
            return (
              <Pressable
                key={s.mode}
                onPress={() => setMode(s.mode)}
                style={[styles.sort, on && { backgroundColor: palette.accent }]}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
              >
                <Text style={[styles.sortText, { color: on ? palette.onAccent : palette.ink3 }]}>{s.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {order.length > 0 ? (
        <Drum
          order={order}
          mode={mode}
          palette={palette}
          anchorId={anchorId}
          onFocus={onFocus}
          onOpen={(p) => router.push({ pathname: '/person/[id]', params: { id: p.id } })}
        />
      ) : (
        <View style={styles.empty}>
          <Text style={[styles.emptyTitle, { color: palette.ink }]}>Every name starts here.</Text>
          <Text style={[styles.emptyBody, { color: palette.ink2 }]}>
            Tap + or say "Hey Siri, Rolo someone" the next time you meet someone.
          </Text>
        </View>
      )}

      <View style={styles.footer}>
        <Text style={[styles.section, { color: palette.accent }]} numberOfLines={1}>
          {focused ? sectionLabel(focused, mode) : ''}
        </Text>
        {hasSamples ? (
          <Pressable onPress={clearSamples} hitSlop={8} accessibilityRole="button">
            <Text style={[styles.hint, { color: palette.ink3 }]}>Clear sample names</Text>
          </Pressable>
        ) : (
          <Text style={[styles.hint, { color: palette.ink3 }]}>Tap a card to open it</Text>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { paddingTop: 14, paddingHorizontal: 20, paddingBottom: 12, gap: 14, zIndex: 60 },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  barRight: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  wordmark: { fontFamily: fonts.serif, fontSize: 31, lineHeight: 34 },
  count: { ...label, fontSize: 10.5, letterSpacing: 1.6, fontVariant: ['tabular-nums'] },
  add: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  addText: { fontFamily: fonts.sans, fontSize: 22, lineHeight: 24, marginTop: -1 },
  sorts: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    gap: 6,
    padding: 3,
    borderWidth: 1,
    borderRadius: 2,
  },
  sort: { paddingVertical: 7, paddingHorizontal: 13, borderRadius: 1 },
  sortText: { ...label, fontSize: 11, letterSpacing: 1.4 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40, gap: 10 },
  emptyTitle: { fontFamily: fonts.serif, fontSize: 28, textAlign: 'center' },
  emptyBody: { fontFamily: fonts.sans, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  footer: {
    paddingTop: 12,
    paddingHorizontal: 20,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 12,
  },
  section: { ...label, fontSize: 11, letterSpacing: 2, flexShrink: 1 },
  hint: { fontFamily: fonts.sans, fontSize: 10.5, letterSpacing: 0.6 },
});
