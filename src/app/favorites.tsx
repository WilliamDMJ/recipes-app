import { goBack } from '../lib/nav';
import Feather from '@expo/vector-icons/Feather';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { Pressable } from '../components/Pressable';
import { ScreenEnter } from '../components/ScreenEnter';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FavoriteButton } from '../components/FavoriteButton';
import { Header, IconButton, useUiStyles } from '../components/ui';
import { useFavorites, type Favorite } from '../lib/favorites';
import { makeStyles, useTheme } from '../theme';

export default function FavoritesScreen() {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { favorites } = useFavorites();

  return (
    <ScreenEnter>
      <View style={[styles.screen, { paddingTop: insets.top + 12 }]}>
        <View style={styles.pad}>
          <Header title="Favorites" left={<IconButton icon="chevron-left" label="Back" onPress={() => goBack()} />} />
        </View>
        <FlatList
          data={favorites}
          keyExtractor={(f) => f.recipe.id}
          contentContainerStyle={[styles.pad, { paddingTop: 16, paddingBottom: insets.bottom + 24, gap: 12 }]}
          ListEmptyComponent={<Empty />}
          renderItem={({ item }) => <FavoriteRow favorite={item} />}
        />
      </View>
    </ScreenEnter>
  );
}

function FavoriteRow({ favorite: f }: { favorite: Favorite }) {
  const styles = useStyles();
  const ui = useUiStyles();
  const { removeFavorite } = useFavorites();
  return (
    <View style={[ui.card, styles.row]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${f.recipe.name}, ${f.minutes} minutes`}
        onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: f.recipe.id } })}
        style={({ pressed }) => [styles.open, pressed && ui.pressed]}
      >
        <Image
          source={{ uri: f.recipe.imageUrl }}
          style={styles.thumb}
          contentFit="cover"
          transition={200}
          accessibilityLabel={`Photo of ${f.recipe.name}`}
        />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={styles.name} numberOfLines={2}>
            {f.recipe.name}
          </Text>
          <Text style={styles.meta}>
            {f.minutes} min · {f.difficulty}
            {f.recipe.cuisine && f.recipe.cuisine !== 'Unknown' ? ` · ${f.recipe.cuisine}` : ''}
          </Text>
        </View>
      </Pressable>
      <FavoriteButton saved name={f.recipe.name} onPress={() => removeFavorite(f.recipe.id)} />
    </View>
  );
}

function Empty() {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.empty}>
      <Feather name="heart" size={36} color={colors.accentBorder} />
      <Text style={styles.emptyTitle}>No favorites yet</Text>
      <Text style={styles.emptyText}>Tap the heart on a recipe to save it here, so you can cook it again.</Text>
    </View>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    pad: { paddingHorizontal: 20 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, paddingRight: 14 },
    open: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14 },
    thumb: { width: 84, height: 84, borderRadius: 16, backgroundColor: colors.surfaceMuted },
    name: { fontSize: 16, fontWeight: '800', color: colors.text },
    meta: { fontSize: 14, color: colors.textMuted },
    empty: { alignItems: 'center', gap: 8, marginTop: 60, paddingHorizontal: 20 },
    emptyTitle: { fontSize: 18, fontWeight: '800', color: colors.text },
    emptyText: { fontSize: 15, color: colors.textMuted, textAlign: 'center', lineHeight: 22 },
  }),
);
