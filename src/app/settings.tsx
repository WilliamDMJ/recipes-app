import { goBack } from '../lib/nav';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Pressable } from '../components/Pressable';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header, IconButton, Pill, PrimaryButton, useUiStyles } from '../components/ui';
import { useAccount } from '../lib/account';
import { getApiKey, setApiKey } from '../lib/apiKey';
import { describeList } from '../lib/kitchen';
import { useKitchen } from '../lib/kitchenStore';
import { describeTastes } from '../lib/tastes';
import { useTastes } from '../lib/tastesStore';
import { makeStyles, useTheme, type ThemeMode } from '../theme';

const THEMES: { mode: ThemeMode; label: string }[] = [
  { mode: 'system', label: 'Automatic' },
  { mode: 'light', label: 'Light' },
  { mode: 'dark', label: 'Dark' },
];

export default function SettingsScreen() {
  const { colors, mode, setMode } = useTheme();
  const styles = useStyles();
  const ui = useUiStyles();
  const insets = useSafeAreaInsets();
  const [key, setKey] = useState('');
  const [saved, setSaved] = useState(false);
  const { kitchen } = useKitchen();
  const { tastes } = useTastes();
  const account = useAccount();

  useEffect(() => {
    // Don't overwrite a key typed before the saved one finished loading.
    getApiKey().then((k) => setKey((typed) => typed || (k ?? '')));
  }, []);

  async function save() {
    await setApiKey(key);
    setSaved(true);
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 12 }]}>
      <Header title="Settings" left={<IconButton icon="chevron-left" label="Back" onPress={() => goBack()} />} />
      <ScrollView
        contentContainerStyle={{ gap: 16, paddingBottom: insets.bottom + 20 }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[ui.card, styles.card]}>
          <Text style={styles.label}>Account</Text>
          <Text style={styles.help}>
            {account.status === 'signedIn'
              ? `Signed in as ${account.name ? `${account.name} (${account.email})` : account.email}.`
              : 'You’re using Peekachef without an account.'}{' '}
            Accounts aren’t connected yet, so everything stays on this phone.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              account.signOut();
              // Close the screens underneath too, so going back doesn't return to the app after logging out.
              if (router.canDismiss()) router.dismissAll();
              router.replace('/welcome');
            }}
            hitSlop={8}
            style={{ alignSelf: 'flex-start' }}
          >
            <Text style={styles.link}>{account.status === 'signedIn' ? 'Log out' : 'Log in or sign up'}</Text>
          </Pressable>
        </View>

        <View style={[ui.card, styles.card]}>
          <Text style={styles.label}>Claude API key</Text>
          <Text style={styles.help}>
            Used to spot the food in your photos and pick recipes. It stays on this phone.
          </Text>
          <TextInput
            value={key}
            onChangeText={(t) => {
              setKey(t);
              setSaved(false);
            }}
            placeholder="sk-ant-…"
            placeholderTextColor={colors.textMuted}
            accessibilityLabel="Anthropic API key"
            autoCapitalize="none"
            autoCorrect={false}
            secureTextEntry
            style={styles.input}
          />
          <Pressable
            accessibilityRole="link"
            onPress={() => Linking.openURL('https://platform.claude.com/settings/keys')}
          >
            <Text style={styles.link}>Get a key</Text>
          </Pressable>
          <PrimaryButton title={saved ? 'Saved' : 'Save key'} onPress={save} />
        </View>

        <LinkCard title="Your tastes" summary={describeTastes(tastes)} onPress={() => router.push('/tastes')} />

        <LinkCard
          title="Appliances"
          summary={describeList(kitchen.appliances, 'None ticked')}
          onPress={() => router.push('/appliances')}
        />

        <LinkCard
          title="Basics at home"
          summary={describeList(kitchen.basics, 'None ticked: recipes list salt, oil and the rest as missing')}
          onPress={() => router.push('/basics')}
        />

        <View style={[ui.card, styles.card]}>
          <Text style={styles.label}>Appearance</Text>
          <Text style={styles.help}>Automatic follows your phone’s light or dark setting.</Text>
          <View style={styles.pills} accessibilityRole="radiogroup" accessibilityLabel="Appearance">
            {THEMES.map((t) => (
              <Pill key={t.mode} label={t.label} selected={mode === t.mode} onPress={() => setMode(t.mode)} />
            ))}
          </View>
        </View>

        <View style={[ui.card, styles.card]}>
          <Pressable
            accessibilityRole="link"
            onPress={() => Linking.openURL('https://www.themealdb.com')}
            style={styles.linkRow}
          >
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.toggleTitle}>Recipes and photos</Text>
              <Text style={styles.help}>From TheMealDB</Text>
            </View>
          </Pressable>
          <View style={{ gap: 2 }}>
            <Text style={styles.toggleTitle}>Privacy</Text>
            <Text style={styles.help}>
              Photos are only sent to Claude to find the food. Nothing is saved on a server.
            </Text>
          </View>
        </View>
        <Text style={[styles.help, { textAlign: 'center' }]}>Peekachef · version 0.1</Text>
      </ScrollView>
    </View>
  );
}

/** A Settings card that opens another screen, showing a short summary of what is set there. */
function LinkCard({ title, summary, onPress }: { title: string; summary: string; onPress: () => void }) {
  const styles = useStyles();
  const ui = useUiStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}: ${summary}. Edit`}
      onPress={onPress}
      style={({ pressed }) => [ui.card, styles.card, pressed && ui.pressed]}
    >
      <View style={styles.linkRow}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.label}>{title}</Text>
          <Text style={styles.help}>{summary}</Text>
        </View>
        <Text style={styles.link}>Edit</Text>
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 20, gap: 16 },
    card: { padding: 18, gap: 10 },
    label: { fontSize: 16, fontWeight: '800', color: colors.text },
    help: { fontSize: 14, lineHeight: 20, color: colors.textMuted },
    input: {
      height: 50,
      borderRadius: 14,
      backgroundColor: colors.background,
      paddingHorizontal: 14,
      fontSize: 16,
      color: colors.text,
    },
    link: { color: colors.accent, fontWeight: '800', fontSize: 14, paddingVertical: 8 },
    toggleTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
    pills: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 6,
      alignSelf: 'flex-start',
      padding: 4,
      borderRadius: 24,
      backgroundColor: colors.background,
    },
    linkRow: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  }),
);
