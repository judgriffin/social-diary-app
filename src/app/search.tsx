import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { usePeople } from '../db/PeopleStore';
import type { Person } from '../db/types';
import { metaLine } from '../drum/sorting';
import { fold, MON_FULL } from '../ui/format';
import { TopBar } from '../ui/TopBar';
import { fonts, label, usePalette } from '../ui/theme';

/** Everything you might remember about someone except their name, as one searchable string. */
function haystack(p: Person): string {
  const d = new Date(p.metAt);
  return fold(
    [p.name, p.association, p.notes, p.place, p.city, `${MON_FULL[d.getMonth()]} ${d.getFullYear()}`]
      .filter(Boolean)
      .join(' \u0000 ')
  );
}

/**
 * Search by anything: a name, a word from the association ("coffee"), a place ("Austin"),
 * or a month ("august"). Every word must match somewhere.
 */
export default function SearchScreen() {
  const palette = usePalette();
  const { people } = usePeople();
  const [query, setQuery] = useState('');

  const index = useMemo(() => people.map((p) => ({ p, text: haystack(p) })), [people]);

  const results = useMemo(() => {
    const words = fold(query).split(/\s+/).filter(Boolean);
    if (words.length === 0) return [];
    return index.filter(({ text }) => words.every((w) => text.includes(w))).map(({ p }) => p);
  }, [index, query]);

  // With no query, offer the places you've met the most people as starting points.
  const topCities = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of people) if (p.city) counts.set(p.city, (counts.get(p.city) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([c]) => c);
  }, [people]);

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: palette.ground }]} edges={['top']}>
      <TopBar palette={palette} />
      <View style={styles.searchWrap}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Name, place, month, or anything you noted"
          placeholderTextColor={palette.ink3}
          autoFocus
          autoCorrect={false}
          clearButtonMode="while-editing"
          returnKeyType="search"
          style={[styles.input, { color: palette.ink, backgroundColor: palette.card, borderColor: palette.rule }]}
        />
      </View>

      {query.trim() === '' ? (
        <View style={styles.hints}>
          <Text style={[styles.hintTitle, { color: palette.ink3 }]}>Can't remember the name? Start with where.</Text>
          <View style={styles.chips}>
            {topCities.map((c) => (
              <Pressable
                key={c}
                onPress={() => setQuery(c)}
                style={[styles.chip, { borderColor: palette.rule, backgroundColor: palette.chrome }]}
                accessibilityRole="button"
              >
                <Text style={[styles.chipText, { color: palette.ink2 }]}>{c}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(p) => p.id}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <Text style={[styles.count, { color: palette.ink3 }]}>
              {results.length === 0 ? 'No one yet' : `${results.length} ${results.length === 1 ? 'person' : 'people'}`}
            </Text>
          }
          renderItem={({ item }) => (
            <Pressable
              onPress={() => router.push({ pathname: '/person/[id]', params: { id: item.id } })}
              style={({ pressed }) => [
                styles.row,
                { backgroundColor: palette.card, shadowColor: palette.shadow, opacity: pressed ? 0.7 : 1 },
              ]}
              accessibilityRole="button"
            >
              <Text style={[styles.name, { color: palette.ink }]} numberOfLines={1}>
                {item.name}
              </Text>
              {item.association ? (
                <Text style={[styles.assoc, { color: palette.ink2 }]} numberOfLines={1}>
                  {item.association}
                </Text>
              ) : null}
              <Text style={[styles.meta, { color: palette.ink3 }]} numberOfLines={1}>
                {metaLine(item)}
              </Text>
            </Pressable>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  searchWrap: { paddingHorizontal: 20, paddingBottom: 12 },
  input: {
    fontFamily: fonts.sans,
    fontSize: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 3,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  hints: { paddingHorizontal: 20, paddingTop: 10, gap: 14 },
  hintTitle: { ...label, fontSize: 10.5, letterSpacing: 1.4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderRadius: 2, paddingVertical: 8, paddingHorizontal: 12 },
  chipText: { fontFamily: fonts.sansMedium, fontSize: 14 },
  list: { paddingHorizontal: 20, paddingBottom: 40, gap: 10 },
  count: { ...label, fontSize: 10.5, letterSpacing: 1.4, marginBottom: 4 },
  row: {
    borderRadius: 3,
    paddingVertical: 12,
    paddingHorizontal: 18,
    gap: 3,
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 5 },
  },
  name: { fontFamily: fonts.serif, fontSize: 24 },
  assoc: { fontFamily: fonts.sans, fontSize: 13.5 },
  meta: { ...label, fontSize: 9.5, letterSpacing: 1.3 },
});
