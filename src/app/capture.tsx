import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { whereAmI, type Here } from '../capture/location';
import { newId } from '../db/id';
import { usePeople } from '../db/PeopleStore';
import type { NewPerson } from '../db/types';
import { fonts, label, usePalette } from '../ui/theme';

interface Draft {
  key: string;
  name: string;
  association: string;
}

const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Capture: a name and one line, with time and place filled in automatically.
 * Opens from the + button or rolo://capture?name=...&note=... (for Shortcuts / Action button).
 * "Someone else" adds more people to the same meet; they share an event id.
 */
export default function CaptureScreen() {
  const palette = usePalette();
  const { add } = usePeople();
  const params = useLocalSearchParams<{ name?: string; note?: string }>();
  const [metAt] = useState(() => new Date());
  const [here, setHere] = useState<Here | null | undefined>(undefined);
  const [drafts, setDrafts] = useState<Draft[]>([
    { key: newId(), name: params.name ?? '', association: params.note ?? '' },
  ]);
  const [saving, setSaving] = useState(false);
  const lastNameInput = useRef<ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    let live = true;
    whereAmI().then((h) => live && setHere(h));
    return () => {
      live = false;
    };
  }, []);

  const update = (key: string, patch: Partial<Draft>) =>
    setDrafts((ds) => ds.map((d) => (d.key === key ? { ...d, ...patch } : d)));

  const filled = drafts.filter((d) => d.name.trim());

  const save = async () => {
    if (filled.length === 0 || saving) return;
    setSaving(true);
    const eventId = filled.length > 1 ? newId() : null;
    const batch: NewPerson[] = filled.map((d) => ({
      id: newId(),
      name: d.name.trim(),
      association: d.association.trim(),
      metAt: metAt.getTime(),
      place: here?.place ?? null,
      city: here?.city ?? null,
      lat: here?.lat ?? null,
      lng: here?.lng ?? null,
      eventId,
      source: 'app',
    }));
    await add(batch);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.back();
  };

  const when = `${DAY[metAt.getDay()]}, ${MON[metAt.getMonth()]} ${metAt.getDate()}`;
  const where =
    here === undefined ? 'Finding where you are…' : here ? [here.place, here.city].filter(Boolean).join(', ') : 'Location off';

  return (
    <KeyboardAvoidingView behavior="padding" style={[styles.screen, { backgroundColor: palette.ground }]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={[styles.meta, { color: palette.ink3 }]} numberOfLines={1}>
          {where}  ·  {when}
        </Text>

        {drafts.map((d, i) => (
          <View
            key={d.key}
            style={[styles.card, { backgroundColor: palette.card, shadowColor: palette.shadow }]}
          >
            <View style={[styles.spine, { backgroundColor: palette.accent }]} />
            <TextInput
              ref={i === drafts.length - 1 ? lastNameInput : undefined}
              value={d.name}
              onChangeText={(name) => update(d.key, { name })}
              placeholder={i === 0 ? 'Who did you meet?' : 'And who else?'}
              placeholderTextColor={palette.ink3}
              style={[styles.name, { color: palette.ink }]}
              autoFocus={i === 0 && !params.name}
              autoCapitalize="words"
              autoCorrect={false}
              textContentType="name"
              returnKeyType="next"
            />
            <TextInput
              value={d.association}
              onChangeText={(association) => update(d.key, { association })}
              placeholder="One thing to remember"
              placeholderTextColor={palette.ink3}
              style={[styles.assoc, { color: palette.ink2 }]}
              returnKeyType="done"
              onSubmitEditing={save}
            />
          </View>
        ))}

        <Pressable
          onPress={() => {
            setDrafts((ds) => [...ds, { key: newId(), name: '', association: '' }]);
            setTimeout(() => lastNameInput.current?.focus(), 50);
          }}
          hitSlop={8}
          accessibilityRole="button"
        >
          <Text style={[styles.more, { color: palette.accent }]}>+ Someone else here</Text>
        </Pressable>
      </ScrollView>

      <View style={styles.actions}>
        <Pressable onPress={() => router.back()} hitSlop={8} accessibilityRole="button">
          <Text style={[styles.cancel, { color: palette.ink3 }]}>Cancel</Text>
        </Pressable>
        <Pressable
          onPress={save}
          disabled={filled.length === 0 || saving}
          style={[styles.save, { backgroundColor: palette.accent, opacity: filled.length === 0 ? 0.4 : 1 }]}
          accessibilityRole="button"
        >
          <Text style={[styles.saveText, { color: palette.onAccent }]}>
            {filled.length > 1 ? `File ${filled.length} names` : 'File it'}
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 20, paddingTop: 28, gap: 14 },
  meta: { ...label, fontSize: 10, letterSpacing: 1.3 },
  card: {
    borderRadius: 3,
    paddingVertical: 14,
    paddingLeft: 20,
    paddingRight: 18,
    gap: 4,
    shadowOpacity: 0.22,
    shadowRadius: 11,
    shadowOffset: { width: 0, height: 8 },
  },
  spine: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 3 },
  name: { fontFamily: fonts.serif, fontSize: 30, paddingVertical: 2 },
  assoc: { fontFamily: fonts.sans, fontSize: 15, paddingVertical: 4 },
  more: { ...label, fontSize: 11, letterSpacing: 1.4, paddingVertical: 6 },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 28,
  },
  cancel: { ...label, fontSize: 11, letterSpacing: 1.4 },
  save: { paddingVertical: 12, paddingHorizontal: 22, borderRadius: 2 },
  saveText: { ...label, fontSize: 12, letterSpacing: 1.6 },
});
