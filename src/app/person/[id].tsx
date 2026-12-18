import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { usePeople } from '../../db/PeopleStore';
import type { Person } from '../../db/types';
import { cityOf } from '../../drum/sorting';
import { ago, fold, longDate } from '../../ui/format';
import { TopBar } from '../../ui/TopBar';
import { fonts, label, type Palette, usePalette } from '../../ui/theme';

/**
 * One person's card, opened by tapping the focused card on the drum.
 * Shows who you met alongside them and who else you've met at the same place:
 * retrieval by when and where, since you can't search for a name you've forgotten.
 */
export default function PersonScreen() {
  const palette = usePalette();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { people, byId, update, remove } = usePeople();
  const person = byId.get(id);
  const [editing, setEditing] = useState(false);

  const alongside = useMemo(
    () => (person?.eventId ? people.filter((p) => p.eventId === person.eventId && p.id !== person.id) : []),
    [people, person]
  );

  const samePlace = useMemo(() => {
    if (!person?.place) return [];
    const key = fold(person.place);
    const skip = new Set([person.id, ...alongside.map((p) => p.id)]);
    return people.filter((p) => !skip.has(p.id) && p.place && fold(p.place) === key).slice(0, 8);
  }, [people, person, alongside]);

  if (!person) {
    return (
      <SafeAreaView style={[styles.screen, { backgroundColor: palette.ground }]}>
        <TopBar palette={palette} />
        <Text style={[styles.missing, { color: palette.ink2 }]}>This card isn't in your rolodex any more.</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: palette.ground }]} edges={['top', 'bottom']}>
      <TopBar
        palette={palette}
        right={
          editing ? null : (
            <Pressable onPress={() => setEditing(true)} hitSlop={10} accessibilityRole="button">
              <Text style={[styles.action, { color: palette.accent }]}>Edit</Text>
            </Pressable>
          )
        }
      />
      {editing ? (
        <EditCard
          person={person}
          palette={palette}
          onCancel={() => setEditing(false)}
          onSave={async (patch) => {
            await update(person.id, patch);
            setEditing(false);
          }}
          onDelete={() =>
            Alert.alert(`Remove ${person.name}?`, 'This deletes the card from this phone.', [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Remove',
                style: 'destructive',
                onPress: async () => {
                  router.back();
                  await remove(person.id);
                },
              },
            ])
          }
        />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={[styles.card, { backgroundColor: palette.card, shadowColor: palette.shadow }]}>
            <View style={[styles.spine, { backgroundColor: palette.accent }]} />
            <Text style={[styles.name, { color: palette.ink }]}>{person.name}</Text>
            {person.association ? (
              <Text style={[styles.assoc, { color: palette.ink2 }]}>{person.association}</Text>
            ) : null}
            <View style={[styles.rule, { backgroundColor: palette.rule }]} />
            <Text style={[styles.meta, { color: palette.ink3 }]}>
              {[person.place, person.city].filter(Boolean).join(', ') || 'Place not saved'}
            </Text>
            <Text style={[styles.meta, { color: palette.ink3 }]}>
              {longDate(person.metAt)}  ·  {ago(person.metAt)}
            </Text>
          </View>

          <Pressable onPress={() => setEditing(true)} accessibilityRole="button">
            {person.notes ? (
              <Text style={[styles.notes, { color: palette.ink }]}>{person.notes}</Text>
            ) : (
              <Text style={[styles.notes, { color: palette.ink3 }]}>Add notes: family, what you talked about, what to ask next time.</Text>
            )}
          </Pressable>

          {alongside.length > 0 && (
            <Section title="Met alongside" palette={palette} people={alongside} />
          )}
          {samePlace.length > 0 && (
            <Section title={`Also met at ${person.place}`} palette={palette} people={samePlace} />
          )}

          {person.source === 'siri' ? (
            <Text style={[styles.footnote, { color: palette.ink3 }]}>Saved with Siri</Text>
          ) : null}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function Section({ title, people, palette }: { title: string; people: Person[]; palette: Palette }) {
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: palette.accent }]}>{title}</Text>
      {people.map((p) => (
        <Pressable
          key={p.id}
          onPress={() => router.push({ pathname: '/person/[id]', params: { id: p.id } })}
          style={({ pressed }) => [styles.row, { borderColor: palette.rule, opacity: pressed ? 0.6 : 1 }]}
          accessibilityRole="button"
        >
          <Text style={[styles.rowName, { color: palette.ink }]} numberOfLines={1}>
            {p.name}
          </Text>
          <Text style={[styles.rowAssoc, { color: palette.ink2 }]} numberOfLines={1}>
            {p.association || cityOf(p)}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

interface EditProps {
  person: Person;
  palette: Palette;
  onCancel: () => void;
  onSave: (patch: { name: string; association: string; notes: string; place: string | null; city: string | null }) => void;
  onDelete: () => void;
}

function EditCard({ person, palette, onCancel, onSave, onDelete }: EditProps) {
  const [name, setName] = useState(person.name);
  const [association, setAssociation] = useState(person.association);
  const [notes, setNotes] = useState(person.notes);
  const [place, setPlace] = useState(person.place ?? '');
  const [city, setCity] = useState(person.city ?? '');

  const field = (labelText: string, value: string, set: (v: string) => void, extra?: object) => (
    <View style={styles.field}>
      <Text style={[styles.fieldLabel, { color: palette.ink3 }]}>{labelText}</Text>
      <TextInput
        value={value}
        onChangeText={set}
        style={[styles.input, { color: palette.ink, borderColor: palette.rule, backgroundColor: palette.card }]}
        placeholderTextColor={palette.ink3}
        {...extra}
      />
    </View>
  );

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {field('Name', name, setName, { autoCapitalize: 'words', autoCorrect: false, style: [styles.input, styles.inputName, { color: palette.ink, borderColor: palette.rule, backgroundColor: palette.card }] })}
        {field('One thing to remember', association, setAssociation)}
        {field('Place', place, setPlace, { placeholder: 'Venue or neighbourhood' })}
        {field('City', city, setCity)}
        {field('Notes', notes, setNotes, {
          multiline: true,
          placeholder: 'Family, what you talked about, what to ask next time',
          style: [styles.input, styles.inputNotes, { color: palette.ink, borderColor: palette.rule, backgroundColor: palette.card }],
        })}

        <View style={styles.editActions}>
          <Pressable onPress={onCancel} hitSlop={8} accessibilityRole="button">
            <Text style={[styles.action, { color: palette.ink3 }]}>Cancel</Text>
          </Pressable>
          <Pressable
            onPress={() =>
              name.trim() &&
              onSave({
                name: name.trim(),
                association: association.trim(),
                notes: notes.trim(),
                place: place.trim() || null,
                city: city.trim() || null,
              })
            }
            style={[styles.save, { backgroundColor: palette.accent, opacity: name.trim() ? 1 : 0.4 }]}
            accessibilityRole="button"
          >
            <Text style={[styles.saveText, { color: palette.onAccent }]}>Save</Text>
          </Pressable>
        </View>

        <Pressable onPress={onDelete} hitSlop={8} style={styles.delete} accessibilityRole="button">
          <Text style={[styles.deleteText, { color: palette.ink3 }]}>Remove this card</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 20, paddingTop: 6, gap: 22 },
  missing: { fontFamily: fonts.sans, fontSize: 15, padding: 20 },
  action: { fontFamily: fonts.sansMedium, fontSize: 15 },
  card: {
    borderRadius: 3,
    paddingVertical: 22,
    paddingLeft: 24,
    paddingRight: 20,
    gap: 6,
    shadowOpacity: 0.26,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 14 },
  },
  spine: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 3 },
  name: { fontFamily: fonts.serif, fontSize: 42, lineHeight: 46 },
  assoc: { fontFamily: fonts.sans, fontSize: 17, lineHeight: 23 },
  rule: { height: StyleSheet.hairlineWidth, marginVertical: 8 },
  meta: { ...label, fontSize: 10.5, letterSpacing: 1.4, lineHeight: 16 },
  notes: { fontFamily: fonts.sans, fontSize: 15, lineHeight: 22, paddingHorizontal: 4 },
  section: { gap: 2 },
  sectionTitle: { ...label, fontSize: 11, letterSpacing: 1.9, marginBottom: 6, paddingHorizontal: 4 },
  row: { paddingVertical: 10, paddingHorizontal: 4, borderTopWidth: StyleSheet.hairlineWidth, gap: 2 },
  rowName: { fontFamily: fonts.serif, fontSize: 22 },
  rowAssoc: { fontFamily: fonts.sans, fontSize: 13 },
  footnote: { ...label, fontSize: 9.5, letterSpacing: 1.4, textAlign: 'center', marginTop: 10 },
  field: { gap: 6 },
  fieldLabel: { ...label, fontSize: 10, letterSpacing: 1.4 },
  input: {
    fontFamily: fonts.sans,
    fontSize: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 3,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  inputName: { fontFamily: fonts.serif, fontSize: 26, paddingVertical: 6 },
  inputNotes: { minHeight: 120, textAlignVertical: 'top' },
  editActions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  save: { paddingVertical: 12, paddingHorizontal: 26, borderRadius: 2 },
  saveText: { ...label, fontSize: 12, letterSpacing: 1.6 },
  delete: { alignSelf: 'center', paddingVertical: 10 },
  deleteText: { fontFamily: fonts.sans, fontSize: 13, textDecorationLine: 'underline' },
});
