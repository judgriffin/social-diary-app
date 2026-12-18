import { type SFSymbol, SymbolView } from 'expo-symbols';
import { Text } from 'react-native';

interface Props {
  name: SFSymbol;
  /** Shown where SF Symbols aren't available (web preview). */
  glyph: string;
  color: string;
  size?: number;
}

export function Icon({ name, glyph, color, size = 20 }: Props) {
  return (
    <SymbolView
      name={name}
      size={size}
      tintColor={color}
      weight="regular"
      fallback={<Text style={{ color, fontSize: size * 0.9, lineHeight: size }}>{glyph}</Text>}
    />
  );
}
