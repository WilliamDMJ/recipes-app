import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PrimaryButton } from '../components/ui';
import { makeStyles } from '../theme';

const NAME = 'Peekachef';
const LOGO = 132;
/** The logo tile's corner, as drawn in assets/logo.svg (30 of 128). */
const LOGO_RADIUS = (30 / 128) * LOGO;
/** The yellow of the logo's own scan line. */
const SCAN_YELLOW = '#FFD54A';

/**
 * First-launch welcome: the logo pops in, a scan line sweeps across it, the name rises in
 * letter by letter, then "Get started" leads to the tastes screen.
 */
export default function WelcomeScreen() {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const [reduceMotion, setReduceMotion] = useState<boolean | null>(null);

  const [logo] = useState(() => new Animated.Value(0));
  const [scan] = useState(() => new Animated.Value(0));
  const [letters] = useState(() => NAME.split('').map(() => new Animated.Value(0)));
  const [tagline] = useState(() => new Animated.Value(0));
  const [button] = useState(() => new Animated.Value(0));

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setReduceMotion)
      .catch(() => setReduceMotion(false));
  }, []);

  useEffect(() => {
    if (reduceMotion === null) return;
    const all = [logo, scan, ...letters, tagline, button];
    if (reduceMotion) {
      // No movement: show everything straight away.
      all.forEach((v) => v.setValue(1));
      return;
    }
    const fade = (v: Animated.Value, duration = 380) =>
      Animated.timing(v, { toValue: 1, duration, easing: Easing.out(Easing.cubic), useNativeDriver: true });

    const intro = Animated.sequence([
      Animated.timing(logo, { toValue: 1, duration: 650, easing: Easing.out(Easing.back(1.6)), useNativeDriver: true }),
      Animated.parallel([
        Animated.timing(scan, { toValue: 1, duration: 800, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.sequence([Animated.delay(300), Animated.stagger(50, letters.map((v) => fade(v, 320)))]),
      ]),
      fade(tagline),
      fade(button, 300),
    ]);
    intro.start();
    return () => intro.stop();
  }, [reduceMotion, logo, scan, letters, tagline, button]);

  const rise = (v: Animated.Value, distance: number) => ({
    opacity: v,
    transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] }) }],
  });

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}>
      <View style={styles.middle}>
        <Animated.View
          style={{
            opacity: logo.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1], extrapolate: 'clamp' }),
            transform: [
              { scale: logo.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) },
              { rotate: logo.interpolate({ inputRange: [0, 1], outputRange: ['-12deg', '0deg'] }) },
            ],
          }}
        >
          <View style={styles.logoBox}>
            <Image
              source={require('../../assets/logo.png')}
              style={styles.logo}
              accessibilityIgnoresInvertColors
              accessibilityLabel="Peekachef logo"
            />
            {/* A scan line that sweeps across the logo, from the fridge side to the plate side. */}
            <Animated.View
              pointerEvents="none"
              style={[
                styles.scanLine,
                {
                  opacity: scan.interpolate({ inputRange: [0, 0.1, 0.85, 1], outputRange: [0, 1, 1, 0] }),
                  transform: [{ translateX: scan.interpolate({ inputRange: [0, 1], outputRange: [-8, LOGO] }) }],
                },
              ]}
            />
          </View>
        </Animated.View>

        <View style={styles.nameRow} accessible accessibilityRole="header" accessibilityLabel={NAME}>
          {NAME.split('').map((ch, i) => (
            <Animated.Text key={i} style={[styles.name, rise(letters[i], 18)]}>
              {ch}
            </Animated.Text>
          ))}
        </View>

        <Animated.View style={rise(tagline, 10)}>
          <Text style={styles.tagline}>Peek in your fridge.{'\n'}Cook something good.</Text>
        </Animated.View>
      </View>

      <Animated.View style={[styles.bottom, rise(button, 12)]}>
        <PrimaryButton title="Get started" icon="arrow-right" onPress={() => router.replace('/tastes?setup=1')} />
      </Animated.View>
    </View>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 20 },
    middle: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 22 },
    logoBox: {
      width: LOGO,
      height: LOGO,
      borderRadius: LOGO_RADIUS,
      overflow: 'hidden',
      shadowColor: '#000',
      shadowOpacity: 0.18,
      shadowRadius: 18,
      shadowOffset: { width: 0, height: 8 },
      elevation: 8,
    },
    logo: { width: LOGO, height: LOGO },
    scanLine: {
      position: 'absolute',
      left: 0,
      top: 0,
      bottom: 0,
      width: 6,
      borderRadius: 3,
      backgroundColor: SCAN_YELLOW,
      shadowColor: SCAN_YELLOW,
      shadowOpacity: 0.9,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 0 },
    },
    nameRow: { flexDirection: 'row', marginTop: 6 },
    name: { fontSize: 38, fontWeight: '800', color: colors.text, letterSpacing: 0.3 },
    tagline: { fontSize: 17, fontWeight: '600', color: colors.textMuted, textAlign: 'center', lineHeight: 24 },
    bottom: { width: '100%' },
  }),
);
