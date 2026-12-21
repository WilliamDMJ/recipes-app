import Feather from '@expo/vector-icons/Feather';
import { Image } from 'expo-image';
import { Redirect, router } from 'expo-router';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ActivityIndicator, Alert, Animated, Easing, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Pressable } from '../components/Pressable';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { QuickCheck } from '../components/QuickCheck';
import { ShoppingListButton } from '../components/ShoppingListButton';
import { Header, IconButton, Pill, PrimaryButton, SecondaryButton, useUiStyles } from '../components/ui';
import { allDemoPhotos, DEMO, nextDemoPhoto } from '../lib/demo';
import { guessCategory } from '../lib/guessCategory';
import { pickPhotos, takePhoto } from '../lib/photos';
import { MissingKeyError, useStore } from '../lib/store';
import { introPlayed } from '../lib/intro';
import { useKitchen } from '../lib/kitchenStore';
import { firstSetupStep } from '../lib/setup';
import { useTastes } from '../lib/tastesStore';
import { CATEGORIES, type Category, type Ingredient, type Photo } from '../lib/types';
import { soonItems } from '../lib/useItUp';
import { makeStyles, radius, useTheme } from '../theme';

type Filter = 'All' | Category;

export default function FridgeScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const store = useStore();
  const tastes = useTastes();
  const kitchen = useKitchen();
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
      if (DEMO) {
        const photos = source === 'camera' ? [nextDemoPhoto()] : allDemoPhotos();
        store.addPhotos(photos);
        scan(photos);
        return;
      }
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
    if (DEMO) {
      addFrom('camera');
      return;
    }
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

  const settingsButton = (
    <View style={styles.topButtons}>
      <ShoppingListButton hideWhenEmpty />
      <IconButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />
    </View>
  );
  const [confirmClear, setConfirmClear] = useState(false);

  // Each app start: the welcome animation. On first launch it then asks about diet, allergies
  // and favourite food, the basics at home and the appliances, before anything else.
  if (!introPlayed()) return <Redirect href="/welcome" />;
  if (!tastes.loaded || !kitchen.loaded || !store.loaded) return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  const setupStep = firstSetupStep(tastes.needsSetup, kitchen.needsSetup);
  if (setupStep) return <Redirect href={setupStep} />;

  if (store.photos.length === 0 && store.ingredients.length === 0) {
    return (
      <Welcome
        error={error}
        onCamera={() => addFrom('camera')}
        onLibrary={() => addFrom('library')}
        settingsButton={settingsButton}
      />
    );
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 12 }]}>
      <View style={styles.pad}>
        <Header
          title="Your fridge"
          left={
            // The fridge comes back from the last visit, so this screen, not Welcome, is often the first one seen.
            <View style={styles.topButtons}>
              <IconButton icon="clock" label="Recipes you cooked before" onPress={() => router.push('/cooked')} />
              <IconButton icon="heart" label="Favorite recipes" onPress={() => router.push('/favorites')} />
            </View>
          }
          right={settingsButton}
        />
      </View>
      <ScrollView contentContainerStyle={[styles.pad, styles.content]} keyboardShouldPersistTaps="handled">
        {scanning > 0 && store.ingredients.length === 0 ? (
          <Scanning />
        ) : (
          <PhotoRow scanning={scanning > 0} onAdd={askForPhoto} onClear={() => setConfirmClear(true)} />
        )}

        {error ? (
          <ErrorBox
            error={error}
            onRetry={unscannedPhotos.length > 0 && scanning === 0 ? () => scan(unscannedPhotos) : undefined}
          />
        ) : null}

        {store.ingredients.length > 0 ? <QuickCheck /> : null}

        {store.ingredients.length > 0 ? <UseItUp /> : null}

        {store.ingredients.length > 0 || scanning === 0 ? <IngredientList /> : null}
      </ScrollView>

      {store.ingredients.length > 0 ? (
        <View style={[styles.pad, styles.footer, { paddingBottom: insets.bottom + 16 }]}>
          <PrimaryButton title="Find recipes" onPress={findRecipes} loading={finding} disabled={scanning > 0} />
        </View>
      ) : scanning > 0 ? (
        <View style={[styles.pad, styles.footer, { paddingBottom: insets.bottom + 16 }]}>
          <SecondaryButton title="Add another photo" icon="plus" onPress={askForPhoto} />
        </View>
      ) : null}

      <ClearAllSheet
        visible={confirmClear}
        onClear={() => {
          setConfirmClear(false);
          setError(null);
          store.clearAll();
        }}
        onClose={() => setConfirmClear(false)}
      />
    </View>
  );
}

function toError(e: unknown) {
  return {
    message: e instanceof Error ? e.message : 'Something went wrong. Please try again.',
    needsKey: e instanceof MissingKeyError,
  };
}

function ErrorBox({ error, onRetry }: { error: { message: string; needsKey: boolean }; onRetry?: () => void }) {
  const styles = useStyles();
  return (
    <View style={styles.error}>
      <Text style={styles.errorText}>{error.message}</Text>
      {error.needsKey ? (
        <Pressable accessibilityRole="link" onPress={() => router.push('/settings')}>
          <Text style={styles.link}>Open Settings</Text>
        </Pressable>
      ) : null}
      {onRetry ? (
        <Pressable accessibilityRole="button" onPress={onRetry}>
          <Text style={styles.link}>Try again</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function Welcome({
  error,
  onCamera,
  onLibrary,
  settingsButton,
}: {
  error: { message: string; needsKey: boolean } | null;
  onCamera: () => void;
  onLibrary: () => void;
  settingsButton: ReactNode;
}) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.screen, styles.pad, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 20 }]}>
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>
        <IconButton icon="clock" label="Recipes you cooked before" onPress={() => router.push('/cooked')} />
        <IconButton icon="heart" label="Favorite recipes" onPress={() => router.push('/favorites')} />
        {settingsButton}
      </View>
      <View style={styles.brand}>
        <Image source={require('../../assets/logo.png')} style={styles.brandLogo} accessibilityIgnoresInvertColors />
        <Text style={styles.brandName} accessibilityRole="header">
          Peekachef
        </Text>
      </View>
      <ScrollView contentContainerStyle={{ flexGrow: 1, gap: 12 }} showsVerticalScrollIndicator={false}>
        <Image
          source={require('../../assets/fridge.png')}
          style={styles.welcomeArt}
          contentFit="contain"
          accessibilityLabel="An open fridge with vegetables, eggs and milk"
        />
        <Text style={styles.headline}>What’s for dinner?{'\n'}Ask your fridge.</Text>
        <Text style={[styles.muted, { fontSize: 16, lineHeight: 24 }]}>
          Take a few photos of your fridge, freezer or cupboard. We’ll list the food and show meals you can make with
          it.
        </Text>
        {error ? <ErrorBox error={error} /> : null}
      </ScrollView>
      <View style={{ gap: 10, paddingTop: 12 }}>
        <PrimaryButton title="Take photo" icon="camera" onPress={onCamera} />
        <SecondaryButton title="Choose from photos" icon="image" onPress={onLibrary} />
        <Text style={[styles.muted, { textAlign: 'center', fontSize: 13 }]}>
          Tip: one photo per shelf gives the best results.
        </Text>
      </View>
    </View>
  );
}

function Scanning() {
  const styles = useStyles();
  const { photos, scannedPhotoIds } = useStore();
  const latest = photos[photos.length - 1];
  const done = photos.filter((p) => scannedPhotoIds.includes(p.id)).length;
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(progress, {
        toValue: 1,
        duration: 10000,
        easing: Easing.out(Easing.quad),
        useNativeDriver: false,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [progress]);

  return (
    <View style={{ gap: 14 }}>
      {latest ? (
        <View style={styles.scanPhoto}>
          {/* Blurred copy fills the frame, so the sharp photo on top can show whole, uncropped. */}
          <Image source={{ uri: latest.uri }} style={StyleSheet.absoluteFill} contentFit="cover" blurRadius={24} />
          <Image
            source={{ uri: latest.uri }}
            style={StyleSheet.absoluteFill}
            contentFit="contain"
            accessibilityLabel="Your latest photo"
          />
          <View style={styles.scanBadge}>
            <Text style={styles.scanBadgeText}>
              Photo {Math.min(done + 1, photos.length)} of {photos.length}
            </Text>
          </View>
        </View>
      ) : null}
      <View style={{ gap: 4 }}>
        <Text style={styles.title} accessibilityLiveRegion="polite">
          Looking for food…
        </Text>
        <Text style={styles.muted}>This usually takes about 10 seconds. You can add more photos while you wait.</Text>
      </View>
      <View style={styles.progressTrack}>
        <Animated.View
          style={[
            styles.progressBar,
            { width: progress.interpolate({ inputRange: [0, 1], outputRange: ['8%', '92%'] }) },
          ]}
        />
      </View>
      <View style={styles.chips}>
        {[84, 64, 96, 120, 80, 92, 60].map((w, i) => (
          <View key={i} style={[styles.skeleton, { width: w }]} />
        ))}
      </View>
    </View>
  );
}

function PhotoRow({ scanning, onAdd, onClear }: { scanning: boolean; onAdd: () => void; onClear: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const ui = useUiStyles();
  const { photos, ingredients, removePhoto, restoredAt } = useStore();
  const count = ingredients.length;
  const photoCount = `${photos.length} photo${photos.length === 1 ? '' : 's'}`;
  return (
    <View style={{ gap: 12 }}>
      <View style={{ gap: 4 }}>
        <View style={styles.titleRow}>
          <Text style={[styles.title, { flex: 1 }]}>
            {scanning
              ? 'Looking for food…'
              : restoredAt
                ? `${count} item${count === 1 ? '' : 's'} in your fridge`
                : `We found ${count} item${count === 1 ? '' : 's'}`}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear all photos and food"
            onPress={onClear}
            hitSlop={8}
            style={({ pressed }) => [styles.clearButton, pressed && ui.pressed]}
          >
            <Feather name="trash-2" size={15} color={colors.warnText} />
            <Text style={styles.clearButtonText}>Clear all</Text>
          </Pressable>
        </View>
        <Text style={styles.muted}>
          {restoredAt
            ? `Saved from last time${photos.length > 0 ? ` (${photoCount})` : ''}, with anything you cooked taken off. Shopped since? Add a photo.`
            : `From ${photoCount}. Add more for your freezer or cupboard.`}
        </Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
        {photos.map((photo, i) => (
          <View key={photo.id}>
            <Image
              source={{ uri: photo.uri }}
              style={styles.thumb}
              contentFit="cover"
              accessibilityLabel={`Photo ${i + 1}`}
            />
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
          {scanning ? (
            <ActivityIndicator color={colors.accent} />
          ) : (
            <Feather name="plus" size={26} color={colors.accent} />
          )}
          <Text style={styles.addThumbText}>Add photo</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

/** The food to eat first. Recipes that use it are shown first. */
function UseItUp() {
  const { colors } = useTheme();
  const styles = useStyles();
  const ui = useUiStyles();
  const { ingredients, toggleUseSoon } = useStore();
  const soon = soonItems(ingredients);
  if (soon.length === 0) return null;
  return (
    <View style={styles.soonCard}>
      <View style={ui.row}>
        <Feather name="clock" size={18} color={colors.soonText} />
        <Text style={styles.soonTitle} accessibilityRole="header">
          Use it up first
        </Text>
      </View>
      <Text style={styles.soonHint}>Recipes that use these come first.</Text>
      {soon.map((item) => (
        <View key={item.id} style={styles.soonItem}>
          <View style={{ flex: 1 }}>
            <Text style={styles.soonName}>{item.name}</Text>
            {item.useSoonNote ? <Text style={styles.soonNote}>{item.useSoonNote}</Text> : null}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${item.name} is fine, stop marking it use soon`}
            onPress={() => toggleUseSoon(item.id)}
            hitSlop={6}
            style={({ pressed }) => [styles.soonClear, pressed && ui.pressed]}
          >
            <Text style={styles.soonClearText}>It’s fine</Text>
          </Pressable>
        </View>
      ))}
    </View>
  );
}

function IngredientList() {
  const { colors } = useTheme();
  const styles = useStyles();
  const ui = useUiStyles();
  const { ingredients, removeIngredient, addIngredient, toggleUseSoon } = useStore();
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
      <View style={{ gap: 2 }}>
        <Text style={styles.sectionLabel}>Ingredients</Text>
        <Text style={[styles.muted, { fontSize: 13 }]}>Tap an item to mark it to use soon.</Text>
      </View>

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
          <Pill
            label={`All ${ingredients.length}`}
            selected={activeFilter === 'All'}
            onPress={() => setFilter('All')}
          />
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
          {activeFilter === 'All' && present.length > 1 ? (
            <Text style={styles.groupLabel}>{group.category}</Text>
          ) : null}
          <View style={styles.chips}>
            {group.items.map((item) => (
              <IngredientChip
                key={item.id}
                item={item}
                onToggleSoon={() => toggleUseSoon(item.id)}
                onRemove={() => removeIngredient(item.id)}
              />
            ))}
          </View>
        </View>
      ))}
      {search && groups.length === 0 ? <Text style={styles.muted}>Nothing matches {search}.</Text> : null}

      <Pressable
        accessibilityRole="button"
        onPress={() => setAdding(true)}
        style={({ pressed }) => [styles.addChip, pressed && ui.pressed]}
      >
        <Feather name="plus" size={16} color={colors.accent} />
        <Text style={styles.addChipText}>Add item</Text>
      </Pressable>
      <AddItemSheet
        visible={adding}
        fallbackCategory={activeFilter === 'All' ? undefined : activeFilter}
        onAdd={(name, category) => {
          addIngredient(name, category);
          setAdding(false);
        }}
        onClose={() => setAdding(false)}
      />
    </View>
  );
}

function IconButtonSmall({ icon, label, onPress }: { icon: 'x'; label: string; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={10}
      style={styles.chipX}
    >
      <Feather name={icon} size={14} color={colors.textMuted} />
    </Pressable>
  );
}

function IngredientChip({
  item,
  onToggleSoon,
  onRemove,
}: {
  item: Ingredient;
  onToggleSoon: () => void;
  onRemove: () => void;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  const ui = useUiStyles();
  return (
    <View style={[styles.chip, item.unsure && styles.chipUnsure, item.useSoon && styles.chipSoon]}>
      <Pressable
        accessibilityRole="switch"
        accessibilityLabel={`${item.name}${item.unsure ? ', not sure, see Quick check' : ''}, use soon`}
        accessibilityState={{ checked: !!item.useSoon }}
        onPress={onToggleSoon}
        style={({ pressed }) => [styles.chipMain, pressed && ui.pressed]}
      >
        {item.useSoon ? <Feather name="clock" size={15} color={colors.soonText} /> : null}
        {item.unsure ? <Feather name="help-circle" size={15} color={colors.accent} /> : null}
        <Text style={[styles.chipText, item.useSoon && { color: colors.soonText }]}>{item.name}</Text>
      </Pressable>
      <IconButtonSmall icon="x" label={`Remove ${item.name}`} onPress={onRemove} />
    </View>
  );
}

/** Asks before "Clear all", since the photos and list are gone for good after it. */
function ClearAllSheet({ visible, onClear, onClose }: { visible: boolean; onClear: () => void; onClose: () => void }) {
  const styles = useStyles();
  const ui = useUiStyles();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.sheetWrap}>
        <Pressable style={StyleSheet.absoluteFill} accessibilityLabel="Keep everything" onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
          <View style={styles.sheetHandle} />
          <Text style={styles.title} accessibilityRole="header">
            Clear your fridge?
          </Text>
          <Text style={styles.muted}>
            This removes all your photos and the food list, so you can start a new scan. Your favourites, shopping
            list and Cooked before stay.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={onClear}
            style={({ pressed }) => [styles.clearConfirm, pressed && ui.pressed]}
          >
            <Text style={styles.clearConfirmText}>Clear all</Text>
          </Pressable>
          <SecondaryButton title="Keep everything" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

function AddItemSheet({
  visible,
  fallbackCategory,
  onAdd,
  onClose,
}: {
  visible: boolean;
  fallbackCategory?: Category;
  onAdd: (name: string, category: Category) => void;
  onClose: () => void;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  const ui = useUiStyles();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  // null means "use the guess"; set when the user taps a type.
  const [picked, setPicked] = useState<Category | null>(null);
  const guess = guessCategory(name) ?? fallbackCategory ?? 'Other';
  const category = picked ?? guess;
  const trimmed = name.trim();

  function close() {
    setName('');
    setPicked(null);
    onClose();
  }

  function add() {
    if (!trimmed) return;
    onAdd(trimmed, category);
    setName('');
    setPicked(null);
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.sheetWrap}>
        <Pressable style={StyleSheet.absoluteFill} accessibilityLabel="Close" onPress={close} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
          <View style={styles.sheetHandle} />
          <View style={[ui.row, { justifyContent: 'space-between' }]}>
            <Text style={styles.title} accessibilityRole="header">
              Add an item
            </Text>
            <IconButton icon="x" label="Close" onPress={close} />
          </View>
          <Text style={styles.fieldLabel}>What is it?</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="e.g. Feta"
            placeholderTextColor={colors.textMuted}
            accessibilityLabel="What is it?"
            autoFocus
            style={styles.addInput}
            returnKeyType="done"
            onSubmitEditing={add}
          />
          <Text style={styles.fieldLabel}>Type</Text>
          <View style={styles.chips}>
            {CATEGORIES.map((c) => (
              <Pill key={c} label={c} selected={c === category} onPress={() => setPicked(c)} />
            ))}
          </View>
          {trimmed && !picked ? (
            <Text style={[styles.muted, { fontSize: 13 }]}>
              We guessed the type from the name. Tap another to change it.
            </Text>
          ) : null}
          <PrimaryButton title={trimmed ? `Add ${trimmed}` : 'Add'} onPress={add} disabled={!trimmed} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    topButtons: { flexDirection: 'row', gap: 8 },
    screen: { flex: 1, backgroundColor: colors.background },
    pad: { paddingHorizontal: 20 },
    content: { paddingTop: 18, paddingBottom: 24, gap: 20 },
    footer: { gap: 10, paddingTop: 10, backgroundColor: colors.background },
    title: { fontSize: 22, fontWeight: '800', color: colors.text },
    muted: { fontSize: 14, color: colors.textMuted, lineHeight: 20 },
    titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    clearButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 999,
      backgroundColor: colors.warnBg,
    },
    clearButtonText: { fontSize: 14, fontWeight: '700', color: colors.warnText },
    clearConfirm: {
      height: 58,
      borderRadius: 29,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.alarm,
    },
    clearConfirmText: { fontSize: 17, fontWeight: '800', color: colors.onAccent },
    sectionLabel: { fontSize: 15, fontWeight: '800', color: colors.textMuted },
    groupLabel: { fontSize: 13, fontWeight: '800', color: colors.accent, letterSpacing: 0.4 },
    brand: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      marginTop: 4,
      marginBottom: 12,
    },
    brandLogo: { width: 68, height: 68, borderRadius: 19 },
    brandName: { fontSize: 38, fontWeight: '800', color: colors.text, letterSpacing: -0.4 },
    welcomeArt: { width: '100%', height: 260 },
    headline: { fontSize: 32, lineHeight: 37, fontWeight: '800', color: colors.text },
    scanPhoto: { width: '100%', height: 320, borderRadius: 24, overflow: 'hidden', backgroundColor: colors.surfaceMuted },
    scanBadge: {
      position: 'absolute',
      left: 12,
      bottom: 12,
      backgroundColor: colors.surface,
      borderRadius: radius.pill,
      paddingHorizontal: 12,
      paddingVertical: 6,
    },
    scanBadgeText: { fontSize: 13, fontWeight: '800', color: colors.text },
    progressTrack: { height: 10, borderRadius: 5, backgroundColor: colors.surfaceMuted, overflow: 'hidden' },
    progressBar: { height: 10, borderRadius: 5, backgroundColor: colors.accent },
    skeleton: { height: 40, borderRadius: radius.pill, backgroundColor: colors.surfaceMuted },
    sheetWrap: { flex: 1, justifyContent: 'flex-end', backgroundColor: colors.overlay },
    sheet: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      paddingHorizontal: 20,
      paddingTop: 10,
      gap: 12,
    },
    sheetHandle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colors.accentBorder },
    fieldLabel: { fontSize: 14, fontWeight: '800', color: colors.textMuted },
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
      paddingRight: 6,
    },
    chipText: { fontSize: 15, fontWeight: '700', color: colors.text },
    chipMain: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 44, paddingLeft: 16 },
    chipUnsure: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.accentBorder },
    chipSoon: { backgroundColor: colors.soonBg, borderWidth: 1.5, borderColor: colors.soonBorder },
    soonCard: {
      backgroundColor: colors.soonBg,
      borderRadius: radius.card,
      borderWidth: 1.5,
      borderColor: colors.soonBorder,
      padding: 16,
      gap: 10,
    },
    soonTitle: { fontSize: 17, fontWeight: '800', color: colors.soonText },
    soonHint: { fontSize: 14, color: colors.soonText, marginTop: -4 },
    soonItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: colors.surface,
      borderRadius: 16,
      paddingVertical: 10,
      paddingLeft: 14,
      paddingRight: 8,
    },
    soonName: { fontSize: 15, fontWeight: '800', color: colors.text },
    soonNote: { fontSize: 13, color: colors.textMuted, marginTop: 1 },
    soonClear: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: radius.pill,
      backgroundColor: colors.surfaceMuted,
    },
    soonClearText: { fontSize: 13, fontWeight: '800', color: colors.accent },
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
    error: { backgroundColor: colors.warnBg, borderRadius: 16, padding: 14, gap: 6 },
    errorText: { color: colors.warnText, fontSize: 14, fontWeight: '600', lineHeight: 20 },
    link: { color: colors.accent, fontWeight: '800', fontSize: 14, paddingVertical: 4 },
  }),
);
