import { View } from 'react-native';
import { ChoiceScreen } from '../components/ChoiceScreen';
import { BASICS } from '../lib/kitchen';
import { useKitchen } from '../lib/kitchenStore';
import { useTheme } from '../theme';

/** Which cupboard basics (salt, oil, flour...) are at home. Asked on first launch, and from Settings. */
export default function BasicsScreen() {
  const { colors } = useTheme();
  const { loaded, kitchen, setBasics } = useKitchen();
  // Wait for the saved choices, so the screen starts from them.
  if (!loaded) return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  return (
    <ChoiceScreen
      step="/basics"
      title="Basics at home"
      question="Do you have the basics?"
      help="Tick what’s usually in your cupboard. Recipes count these as already at home, and they won’t show up as missing."
      options={BASICS.map((b) => ({ label: b.name }))}
      selected={kitchen.basics}
      onSave={setBasics}
    />
  );
}
