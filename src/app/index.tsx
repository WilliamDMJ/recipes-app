import Feather from '@expo/vector-icons/Feather';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header, IconButton, Pill, PrimaryButton, SecondaryButton, styles as ui } from '../components/ui';
import { pickPhotos, takePhoto } from '../lib/photos';
import { MissingKeyError, useStore } from '../lib/store';
import { CATEGORIES, type Category, type Ingredient, type Photo } from '../lib/types';
import { colors, radius } from '../theme';

type Filter = 'All' | Category;

export default function FridgeScreen() {
  const insets = useSafeAreaInsets();
  const store = useStore();
  // Number of photo scans running right now.
  const [scanning, setScanning] = useState(0);
  const [finding, setFinding] = useState(false);
  const [error, setError] = useState<{ message: string; needsKey: boolean } | null>(null);

  function scan(photos: Photo[]) {
    if (photos.length === 0) return;
    setScanning((n) => n + 1);
    setError(null);
    store
      .scanPhotos(photos)
      .catch((e: unknown) => setError(toError(e)))
      .finally(() => setScanning((n) => n - 1));
  }

  const unscannedPhotos = store.photos.filter((p) => !store.scannedPhotoIds.includes(p.id));

  async function addFrom(source: 'camera' | 'library') {
    try {
      setError(null);
      if (source === 'camera') {
        const photo = await takePhoto();
        if (photo) {
          store.addPhotos([photo]);
          scan([photo]);
        }
      } else {
        const photos = await pickPhotos();
        store.addPhotos(photos);
        scan(photos);
      }
    } catch (e) {
      setError(toError(e));
    }
  }

  function askForPhoto() {
    Alert.alert('Add a photo', 'Take a new photo or choose some from your library.', [
      { text: 'Take photo', onPress: () => addFrom('camera') },
      { text: 'Choose photos', onPress: () => addFrom('library') },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }

  async function findRecipes() {
    setFinding(true);
    setError(null);
    try {
      await store.findRecipes();
      router.push('/recipes');
    } catch (e) {
      setError(toError(e));
    } finally {
      setFinding(false);
    }
  }

  const settingsButton = <IconButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />;
  const startOver =
    store.photos.length > 0 || store.ingredients.length > 0 ? (
      <IconButton icon="refresh-ccw" label="Start over" onPress={store.startOver} />
    ) : undefined;

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 12 }]}>
      <View style={styles.pad}>
        <Header title="Your fridge" left={startOver} right={settingsButton} />
      </View>
      <ScrollView contentContainerStyle={[styles.pad, styles.content]} keyboardShouldPersistTaps="handled">
        {store.photos.length === 0 ? (
          <EmptyState onCamera={() => addFrom('camera')} onLibrary={() => addFrom('library')} />
        ) : (
          <PhotoRow scanning={scanning > 0} onAdd={askForPhoto} />
        )}

        {error ? (
          <View style={styles.error}>
            <Text style={styles.errorText}>{error.message}</Text>
            {error.needsKey ? (
              <Pressable accessibilityRole="link" onPress={() => router.push('/settings')}>
                <Text style={styles.link}>Open Settings</Text>
              </Pressable>
            ) : null}
            {unscannedPhotos.length > 0 && scanning === 0 ? (
              <Pressable accessibilityRole="button" onPress={() => scan(unscannedPhotos)}>
                <Text style={styles.link}>Try again</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {store.photos.length > 0 || store.ingredients.length > 0 ? <IngredientList /> : null}
      </ScrollView>

      {store.ingredients.length > 0 ? (
        <View style={[styles.pad, styles.footer, { paddingBottom: insets.bottom + 16 }]}>
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: store.assumeStaples }}
            onPress={() => store.setAssumeStaples(!store.assumeStaples)}
            style={styles.checkRow}
          >
            <View style={[styles.checkbox, store.assumeStaples && styles.checkboxOn]}>
              {store.assumeStaples ? <Feather name="check" size={14} color="#FFFFFF" /> : null}
            </View>
            <Text style={styles.muted}>Assume I have salt, oil and spices</Text>
          </Pressable>
          <PrimaryButton title="Find recipes" onPress={findRecipes} loading={finding} disabled={scanning > 0} />
        </View>
      ) : null}
    </View>
  );
}

function toError(e: unknown) {
  return {
    message: e instanceof Error ? e.message : 'Something went wrong. Please try again.',
    needsKey: e instanceof MissingKeyError,
  };
}

function EmptyState({ onCamera, onLibrary }: { onCamera: () => void; onLibrary: () => void }) {
  return (
    <View style={[ui.card, styles.empty]}>
      <View style={styles.emptyIcon}>
        <Feather name="camera" size={34} color={colors.accent} />
      </View>
      <Text style={styles.title}>Snap your fridge</Text>
      <Text style={[styles.muted, { textAlign: 'center' }]}>
        Take a few photos of your shelves, door, freezer or cupboard. We will list the food and suggest meals you can
        make.
      </Text>
      <View style={{ alignSelf: 'stretch', gap: 10, marginTop: 8 }}>
        <PrimaryButton title="Take photo" icon="camera" onPress={onCamera} />
        <SecondaryButton title="Choose photos" icon="image" onPress={onLibrary} />
      </View>
    </View>
  );
}

function PhotoRow({ scanning, onAdd }: { scanning: boolean; onAdd: () => void }) {
  const { photos, ingredients, removePhoto } = useStore();
  const count = ingredients.length;
  return (
    <View style={{ gap: 12 }}>
      <View style={{ gap: 4 }}>
        <Text style={styles.title}>
          {scanning ? 'Looking for food…' : `We found ${count} item${count === 1 ? '' : 's'}`}
        </Text>
        <Text style={styles.muted}>
          From {photos.length} photo{photos.length === 1 ? '' : 's'}. Add more for your freezer or cupboard.
        </Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
        {photos.map((photo, i) => (
          <View key={photo.id}>
            <Image source={{ uri: photo.uri }} style={styles.thumb} contentFit="cover" accessibilityLabel={`Photo ${i + 1}`} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Remove photo ${i + 1}`}
              onPress={() => removePhoto(photo.id)}
              hitSlop={8}
              style={styles.thumbRemove}
            >
              <Feather name="x" size={14} color={colors.text} />
            </Pressable>
          </View>
        ))}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add another photo"
          onPress={onAdd}
          style={({ pressed }) => [styles.thumb, styles.addThumb, pressed && ui.pressed]}
        >
          {scanning ? <ActivityIndicator color={colors.accent} /> : <Feather name="plus" size={26} color={colors.accent} />}
          <Text style={styles.addThumbText}>Add photo</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

function IngredientList() {
  const { ingredients, removeIngredient, addIngredient } = useStore();
  const [filter, setFilter] = useState<Filter>('All');
  const [search, setSearch] = useState('');
  const [adding, setAdding] = useState(false);

  const present = CATEGORIES.filter((c) => ingredients.some((i) => i.category === c));
  // If the selected category has emptied out, go back to All.
  const activeFilter: Filter = filter !== 'All' && !present.includes(filter) ? 'All' : filter;

  const groups = useMemo(() => {
    const q = search.trim().toLowerCase();
    const visible = ingredients.filter(
      (i) => (activeFilter === 'All' || i.category === activeFilter) && (!q || i.name.toLowerCase().includes(q)),
    );
    return CATEGORIES.map((category) => ({ category, items: visible.filter((i) => i.category === category) })).filter(
      (g) => g.items.length > 0,
    );
  }, [ingredients, activeFilter, search]);

  return (
    <View style={{ gap: 12 }}>
      <Text style={styles.sectionLabel}>Ingredients</Text>

      {ingredients.length > 6 ? (
        <View style={styles.search}>
          <Feather name="search" size={18} color={colors.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search your ingredients"
            placeholderTextColor={colors.textMuted}
            accessibilityLabel="Search your ingredients"
            style={styles.searchInput}
            returnKeyType="search"
          />
          {search ? <IconButtonSmall icon="x" label="Clear search" onPress={() => setSearch('')} /> : null}
        </View>
      ) : null}

      {present.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          <Pill label={`All ${ingredients.length}`} selected={activeFilter === 'All'} onPress={() => setFilter('All')} />
          {present.map((c) => (
            <Pill
              key={c}
              label={`${c} ${ingredients.filter((i) => i.category === c).length}`}
              selected={activeFilter === c}
              onPress={() => setFilter(c)}
            />
          ))}
        </ScrollView>
      ) : null}

      {groups.map((group) => (
        <View key={group.category} style={{ gap: 8 }}>
          {activeFilter === 'All' && present.length > 1 ? <Text style={styles.groupLabel}>{group.category}</Text> : null}
          <View style={styles.chips}>
            {group.items.map((item) => (
              <IngredientChip key={item.id} item={item} onRemove={() => removeIngredient(item.id)} />
            ))}
          </View>
        </View>
      ))}
      {search && groups.length === 0 ? <Text style={styles.muted}>Nothing matches {search}.</Text> : null}

      {adding ? (
        <AddIngredient
          initialCategory={activeFilter === 'All' ? 'Other' : activeFilter}
          onAdd={(name, category) => {
            addIngredient(name, category);
            setAdding(false);
          }}
          onCancel={() => setAdding(false)}
        />
      ) : (
        <Pressable
          accessibilityRole="button"
          onPress={() => setAdding(true)}
          style={({ pressed }) => [styles.addChip, pressed && ui.pressed]}
        >
          <Feather name="plus" size={16} color={colors.accent} />
          <Text style={styles.addChipText}>Add item</Text>
        </Pressable>
      )}
    </View>
  );
}

function IconButtonSmall({ icon, label, onPress }: { icon: 'x'; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={10} style={styles.chipX}>
      <Feather name={icon} size={14} color={colors.textMuted} />
    </Pressable>
  );
}

function IngredientChip({ item, onRemove }: { item: Ingredient; onRemove: () => void }) {
  return (
    <View style={styles.chip}>
      <Text style={styles.chipText}>{item.name}</Text>
      <IconButtonSmall icon="x" label={`Remove ${item.name}`} onPress={onRemove} />
    </View>
  );
}

function AddIngredient({
  initialCategory,
  onAdd,
  onCancel,
}: {
  initialCategory: Category;
  onAdd: (name: string, category: Category) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<Category>(initialCategory);
  return (
    <View style={[ui.card, { padding: 14, gap: 12 }]}>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder="e.g. Feta"
        placeholderTextColor={colors.textMuted}
        accessibilityLabel="Ingredient name"
        autoFocus
        style={styles.addInput}
        returnKeyType="done"
        onSubmitEditing={() => name.trim() && onAdd(name, category)}
      />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {CATEGORIES.map((c) => (
          <Pill key={c} label={c} selected={c === category} onPress={() => setCategory(c)} />
        ))}
      </ScrollView>
      <View style={[ui.row, { justifyContent: 'flex-end', gap: 16 }]}>
        <Pressable accessibilityRole="button" onPress={onCancel} style={{ padding: 10 }}>
          <Text style={styles.muted}>Cancel</Text>
        </Pressable>
        <PrimaryButton
          title="Add"
          onPress={() => onAdd(name, category)}
          disabled={!name.trim()}
          style={{ height: 44, borderRadius: 22 }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  pad: { paddingHorizontal: 20 },
  content: { paddingTop: 18, paddingBottom: 24, gap: 20 },
  footer: { gap: 10, paddingTop: 10, backgroundColor: colors.background },
  title: { fontSize: 22, fontWeight: '800', color: colors.text },
  muted: { fontSize: 14, color: colors.textMuted, lineHeight: 20 },
  sectionLabel: { fontSize: 15, fontWeight: '800', color: colors.textMuted },
  groupLabel: { fontSize: 13, fontWeight: '800', color: colors.accent, letterSpacing: 0.4 },
  empty: { padding: 24, alignItems: 'center', gap: 10 },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  thumb: { width: 78, height: 96, borderRadius: 16, backgroundColor: colors.surfaceMuted },
  thumbRemove: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addThumb: {
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.accentBorder,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  addThumbText: { fontSize: 12, fontWeight: '700', color: colors.accent },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    paddingHorizontal: 16,
  },
  searchInput: { flex: 1, fontSize: 16, color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    paddingLeft: 16,
    paddingRight: 6,
  },
  chipText: { fontSize: 15, fontWeight: '700', color: colors.text },
  chipX: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addChip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 44,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.accentBorder,
    paddingHorizontal: 16,
  },
  addChipText: { fontSize: 15, fontWeight: '700', color: colors.accent },
  addInput: {
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.background,
    paddingHorizontal: 14,
    fontSize: 16,
    color: colors.text,
  },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxOn: { backgroundColor: colors.accent },
  error: { backgroundColor: colors.warnBg, borderRadius: 16, padding: 14, gap: 6 },
  errorText: { color: colors.warnText, fontSize: 14, fontWeight: '600', lineHeight: 20 },
  link: { color: colors.accent, fontWeight: '800', fontSize: 14, paddingVertical: 4 },
});
