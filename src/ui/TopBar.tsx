import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fonts, label, type Palette } from './theme';

interface Props {
  palette: Palette;
  backLabel?: string;
  title?: string;
  right?: React.ReactNode;
}

/** Quiet navigation bar: a back link, an optional small-caps title, an optional action. */
export function TopBar({ palette, backLabel = 'Rolodex', title, right }: Props) {
  return (
    <View style={styles.bar}>
      <Pressable
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel={`Back to ${backLabel}`}
        style={styles.side}
      >
        <Text style={[styles.back, { color: palette.accent }]}>‹ {backLabel}</Text>
      </Pressable>
      {title ? <Text style={[styles.title, { color: palette.ink3 }]}>{title}</Text> : null}
      <View style={[styles.side, styles.right]}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 10,
  },
  side: { minWidth: 90 },
  right: { alignItems: 'flex-end' },
  back: { fontFamily: fonts.sansMedium, fontSize: 15 },
  title: { ...label, fontSize: 11, letterSpacing: 1.8 },
});
