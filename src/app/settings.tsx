import Constants from 'expo-constants';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { parseBackup, writeBackup } from '../db/backup';
import { usePeople } from '../db/PeopleStore';
import { TopBar } from '../ui/TopBar';
import { fonts, label, type Palette, usePalette } from '../ui/theme';

export default function SettingsScreen() {
  const palette = usePalette();
  const { people, hasSamples, restore, clearSamples } = usePeople();
  const [busy, setBusy] = useState(false);
  const real = people.filter((p) => p.source !== 'sample').length;

  const exportBackup = async () => {
    try {
      setBusy(true);
      const file = writeBackup(people.filter((p) => p.source !== 'sample'));
      await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: 'Save your Rolo backup' });
    } catch (e) {
      Alert.alert("Couldn't make a backup", String(e));
    } finally {
      setBusy(false);
    }
  };

  const restoreBackup = async () => {
    try {
      const picked = await DocumentPicker.getDocumentAsync({ type: 'application/json', copyToCacheDirectory: true });
      if (picked.canceled || !picked.assets?.[0]) return;
      setBusy(true);
      const text = await new File(picked.assets[0].uri).text();
      const added = await restore(parseBackup(text));
      Alert.alert('Backup restored', added === 0 ? 'Everyone in that file was already here.' : `Added ${added} ${added === 1 ? 'name' : 'names'}.`);
    } catch (e) {
      Alert.alert("Couldn't restore", e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: palette.ground }]} edges={['top', 'bottom']}>
      <TopBar palette={palette} title="Settings" />
      <ScrollView contentContainerStyle={styles.content}>
        <Block title="Your names" palette={palette}>
          <Text style={[styles.body, { color: palette.ink2 }]}>
            {real} {real === 1 ? 'person' : 'people'} in your rolodex. Everything stays on this phone: no account, no
            server.
          </Text>
          <Button label="Export a backup" onPress={exportBackup} disabled={busy} palette={palette} primary />
          <Button label="Restore from a backup" onPress={restoreBackup} disabled={busy} palette={palette} />
          <Text style={[styles.small, { color: palette.ink3 }]}>
            Save the backup to Files or iCloud Drive, then restore it on a new phone. Restoring only adds people; it never
            deletes anyone.
          </Text>
        </Block>

        <Block title="Siri" palette={palette}>
          <Text style={[styles.body, { color: palette.ink2 }]}>
            Say <Text style={{ color: palette.ink }}>"Hey Siri, Rolo someone."</Text> Siri asks who you met and one thing
            to remember, then files them with the time and place. Works from the Lock Screen.
          </Text>
          <Text style={[styles.small, { color: palette.ink3 }]}>
            Also: "Add a name to Rolo", "New name in Rolo". You can put "Add a Name" on the Action button from Settings
            &gt; Action Button &gt; Shortcut.
          </Text>
        </Block>

        {hasSamples && (
          <Block title="Sample names" palette={palette}>
            <Text style={[styles.body, { color: palette.ink2 }]}>
              The 40 example people are here so the rolodex has something to spin.
            </Text>
            <Button label="Clear sample names" onPress={clearSamples} palette={palette} />
          </Block>
        )}

        <Text style={[styles.version, { color: palette.ink3 }]}>Rolo {Constants.expoConfig?.version ?? ''}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Block({ title, palette, children }: { title: string; palette: Palette; children: React.ReactNode }) {
  return (
    <View style={styles.block}>
      <Text style={[styles.blockTitle, { color: palette.accent }]}>{title}</Text>
      <View style={[styles.blockCard, { backgroundColor: palette.card, shadowColor: palette.shadow }]}>{children}</View>
    </View>
  );
}

function Button(props: { label: string; onPress: () => void; palette: Palette; primary?: boolean; disabled?: boolean }) {
  const { label: text, onPress, palette, primary, disabled } = props;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        primary
          ? { backgroundColor: palette.accent }
          : { borderWidth: 1, borderColor: palette.rule, backgroundColor: palette.chrome },
        { opacity: disabled ? 0.5 : pressed ? 0.8 : 1 },
      ]}
      accessibilityRole="button"
    >
      <Text style={[styles.buttonText, { color: primary ? palette.onAccent : palette.ink }]}>{text}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 20, paddingTop: 6, gap: 26 },
  block: { gap: 8 },
  blockTitle: { ...label, fontSize: 11, letterSpacing: 1.9, paddingHorizontal: 4 },
  blockCard: {
    borderRadius: 3,
    padding: 18,
    gap: 12,
    shadowOpacity: 0.16,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
  },
  body: { fontFamily: fonts.sans, fontSize: 15, lineHeight: 22 },
  small: { fontFamily: fonts.sans, fontSize: 12.5, lineHeight: 18 },
  button: { borderRadius: 2, paddingVertical: 12, alignItems: 'center' },
  buttonText: { ...label, fontSize: 11.5, letterSpacing: 1.5 },
  version: { ...label, fontSize: 9.5, letterSpacing: 1.4, textAlign: 'center' },
});
