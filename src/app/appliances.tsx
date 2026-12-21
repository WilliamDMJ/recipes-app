import { View } from 'react-native';
import { ChoiceScreen } from '../components/ChoiceScreen';
import { APPLIANCE_ICONS, APPLIANCES, type Appliance } from '../lib/kitchen';
import { useKitchen } from '../lib/kitchenStore';
import { useTheme } from '../theme';

/** Which appliances the kitchen has. Asked on first launch, and from Settings. */
export default function AppliancesScreen() {
  const { colors } = useTheme();
  const { loaded, kitchen, setAppliances } = useKitchen();
  // Wait for the saved choices, so the screen starts from them.
  if (!loaded) return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  return (
    <ChoiceScreen
      step="/appliances"
      title="Appliances"
      question="What do you cook with?"
      help="We’ll only suggest recipes you can make with these. A recipe that needs something you don’t have is hidden."
      options={APPLIANCES.map((a) => ({ label: a, icon: APPLIANCE_ICONS[a] }))}
      selected={kitchen.appliances}
      onSave={(list) => setAppliances(list as Appliance[])}
    />
  );
}
