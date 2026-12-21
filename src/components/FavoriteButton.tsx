import Feather from '@expo/vector-icons/Feather';
import { Pressable, StyleSheet } from 'react-native';
import { colors } from '../theme';
import { styles as ui } from './ui';

/** Round heart button; filled when the recipe is saved. */
export function FavoriteButton({ saved, name, onPress }: { saved: boolean; name: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={saved ? `Remove ${name} from favorites` : `Save ${name} to favorites`}
      accessibilityState={{ selected: saved }}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [ui.iconButton, saved && styles.on, pressed && ui.pressed]}
    >
      <Feather name="heart" size={20} color={saved ? '#FFFFFF' : colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  on: { backgroundColor: colors.favorite },
});
