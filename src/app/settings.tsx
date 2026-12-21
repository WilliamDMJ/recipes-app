import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header, IconButton, PrimaryButton, styles as ui } from '../components/ui';
import { getApiKey, setApiKey } from '../lib/apiKey';
import { colors } from '../theme';

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const [key, setKey] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    getApiKey().then((k) => setKey(k ?? ''));
  }, []);

  async function save() {
    await setApiKey(key);
    setSaved(true);
    router.back();
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 12 }]}>
      <Header title="Settings" left={<IconButton icon="chevron-left" label="Back" onPress={() => router.back()} />} />
      <View style={[ui.card, styles.card]}>
        <Text style={styles.label}>Anthropic API key</Text>
        <Text style={styles.help}>
          The app uses Claude to spot the food in your photos and pick recipes. Paste an API key from the Claude
          Console. It is stored only on this phone.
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
        <Pressable accessibilityRole="link" onPress={() => Linking.openURL('https://platform.claude.com/settings/keys')}>
          <Text style={styles.link}>Get a key</Text>
        </Pressable>
      </View>
      <PrimaryButton title={saved ? 'Saved' : 'Save'} onPress={save} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 20, gap: 20 },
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
});
