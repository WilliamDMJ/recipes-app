import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pressable } from '../components/Pressable';
import { PrimaryButton, SecondaryButton } from '../components/ui';
import { isValidEmail, MIN_PASSWORD, useAccount } from '../lib/account';
import { markIntroPlayed } from '../lib/intro';
import { useKitchen } from '../lib/kitchenStore';
import { firstSetupStep } from '../lib/setup';
import { useTastes } from '../lib/tastesStore';
import { makeStyles, radius, useTheme } from '../theme';

const NAME = 'Peekachef';
const LOGO = 132;
/** The logo tile's corner, as drawn in assets/logo.svg (30 of 128). */
const LOGO_RADIUS = (30 / 128) * LOGO;
/** The yellow of the logo's own scan line. */
const SCAN_YELLOW = '#FFD54A';

/**
 * Plays each time the app starts: the logo pops in, a scan line sweeps across it and the
 * name rises in letter by letter. A tap skips ahead.
 * - Not signed in yet: the logo and name slide up and log in / sign up appears.
 * - Otherwise: the app moves on by itself (to Your tastes on first launch, else home).
 */
export default function WelcomeScreen() {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const account = useAccount();
  const tastes = useTastes();
  const kitchen = useKitchen();
  const loaded = account.loaded && tastes.loaded && kitchen.loaded;
  const needsAuth = loaded && account.status === 'none';

  const [reduceMotion, setReduceMotion] = useState<boolean | null>(null);
  const [introDone, setIntroDone] = useState(false);
  const finished = introDone || reduceMotion === true;

  const [logo] = useState(() => new Animated.Value(0));
  const [scan] = useState(() => new Animated.Value(0));
  const [letters] = useState(() => NAME.split('').map(() => new Animated.Value(0)));
  const [tagline] = useState(() => new Animated.Value(0));
  /** 0: logo and name in the middle of the screen. 1: moved up, with log in / sign up below. */
  const [lift] = useState(() => new Animated.Value(0));
  /** How far the logo and name sit below their place at the top, to look centred. */
  const [offset] = useState(() => new Animated.Value(0));
  const [screenHeight, setScreenHeight] = useState(0);
  const movedOn = useRef(false);
  const [hero, setHero] = useState<{ y: number; height: number } | null>(null);

  /**
   * On to the setup questions (Your tastes, basics, appliances) if any are still to answer,
   * else home. Someone who has just signed up is new here, so they always get the questions,
   * starting from what this phone already has saved.
   */
  function next(signedUp = false) {
    // Only once: a button here also ends the wait below, and a second move would reset the next screen.
    if (movedOn.current) return;
    movedOn.current = true;
    if (signedUp) {
      tastes.restartSetup();
      kitchen.restartSetup();
      router.replace('/tastes?setup=1');
      return;
    }
    router.replace(firstSetupStep(tastes.needsSetup, kitchen.needsSetup) ?? '/');
  }

  useEffect(() => {
    markIntroPlayed();
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setReduceMotion)
      .catch(() => setReduceMotion(false));
  }, []);

  // Keep the logo and name centred on screen until they move up.
  useEffect(() => {
    if (hero && screenHeight) offset.setValue(Math.max(0, screenHeight / 2 - (hero.y + hero.height / 2)));
  }, [hero, screenHeight, offset]);

  useEffect(() => {
    if (reduceMotion === null) return;
    if (reduceMotion) {
      // No movement: show everything straight away.
      [logo, scan, ...letters, tagline].forEach((v) => v.setValue(1));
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
    ]);
    intro.start(({ finished: done }) => done && setIntroDone(true));
    return () => intro.stop();
  }, [reduceMotion, logo, scan, letters, tagline]);

  // When the animation ends: slide up to log in / sign up, or move on after a short pause.
  useEffect(() => {
    if (!finished || !loaded) return;
    if (needsAuth) {
      Animated.timing(lift, {
        toValue: 1,
        duration: reduceMotion ? 0 : 550,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }).start();
      return;
    }
    const t = setTimeout(() => next(), 450);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished, loaded, needsAuth]);

  function skip() {
    if (!loaded || finished) return;
    if (needsAuth) {
      [logo, scan, ...letters, tagline].forEach((v) => v.stopAnimation(() => v.setValue(1)));
      setIntroDone(true);
    } else next();
  }

  const rise = (v: Animated.Value, distance: number) => ({
    opacity: v,
    transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] }) }],
  });

  const heroMove = {
    opacity: hero ? 1 : 0,
    transform: [
      { translateY: Animated.multiply(offset, lift.interpolate({ inputRange: [0, 1], outputRange: [1, 0] })) },
      { scale: lift.interpolate({ inputRange: [0, 1], outputRange: [1, 0.82] }) },
    ],
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.screen}
      onLayout={(e: LayoutChangeEvent) => setScreenHeight(e.nativeEvent.layout.height)}
    >
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 28, paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
        scrollEnabled={needsAuth && finished}
        showsVerticalScrollIndicator={false}
      >
        <Pressable onPress={skip} pressedScale={1} accessible={false} style={styles.tapArea}>
          <Animated.View
            style={[styles.hero, heroMove]}
            onLayout={(e: LayoutChangeEvent) => {
              const { y, height } = e.nativeEvent.layout;
              setHero((h) => (h && h.y === y && h.height === height ? h : { y, height }));
            }}
          >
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
          </Animated.View>

          {needsAuth ? (
            <Animated.View
              style={[styles.authArea, rise(lift, 40)]}
              pointerEvents={finished ? 'auto' : 'none'}
              accessibilityElementsHidden={!finished}
              importantForAccessibility={finished ? 'auto' : 'no-hide-descendants'}
            >
              <AuthForm onDone={next} />
            </Animated.View>
          ) : null}
        </Pressable>
      </ScrollView>

      {!needsAuth ? (
        <Animated.Text style={[styles.skipHint, { bottom: insets.bottom + 28 }, rise(tagline, 6)]}>
          Tap to skip
        </Animated.Text>
      ) : null}
    </KeyboardAvoidingView>
  );
}

type Mode = 'signup' | 'login';

function AuthForm({ onDone }: { onDone: (signedUp: boolean) => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const { signIn, continueAsGuest } = useAccount();
  const [mode, setMode] = useState<Mode>('signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  function submit() {
    if (!isValidEmail(email)) return setError('Please enter a valid email address.');
    if (password.length < MIN_PASSWORD) return setError(`Your password needs at least ${MIN_PASSWORD} characters.`);
    setError(null);
    // No account server yet: this only remembers the email on this phone.
    signIn(email, mode === 'signup' ? name : undefined);
    onDone(mode === 'signup');
  }

  function guest() {
    continueAsGuest();
    onDone(false);
  }

  function switchTo(m: Mode) {
    setMode(m);
    setError(null);
  }

  const inputProps = { placeholderTextColor: colors.textMuted, style: styles.input } as const;

  return (
    <View style={styles.card}>
      <View style={styles.toggle} accessibilityRole="tablist">
        {(
          [
            ['signup', 'Sign up'],
            ['login', 'Log in'],
          ] as const
        ).map(([m, label]) => (
          <Pressable
            key={m}
            accessibilityRole="tab"
            accessibilityState={{ selected: mode === m }}
            onPress={() => switchTo(m)}
            style={[styles.toggleItem, mode === m && styles.toggleItemOn]}
          >
            <Text style={[styles.toggleText, mode === m && styles.toggleTextOn]}>{label}</Text>
          </Pressable>
        ))}
      </View>

      {mode === 'signup' ? (
        <TextInput
          {...inputProps}
          value={name}
          onChangeText={setName}
          placeholder="Your name (optional)"
          accessibilityLabel="Your name"
          autoComplete="name"
          textContentType="name"
          returnKeyType="next"
        />
      ) : null}
      <TextInput
        {...inputProps}
        value={email}
        onChangeText={setEmail}
        placeholder="Email"
        accessibilityLabel="Email"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
      />
      <TextInput
        {...inputProps}
        value={password}
        onChangeText={setPassword}
        placeholder={mode === 'signup' ? `Password (${MIN_PASSWORD}+ characters)` : 'Password'}
        accessibilityLabel="Password"
        secureTextEntry
        autoCapitalize="none"
        autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
        textContentType={mode === 'signup' ? 'newPassword' : 'password'}
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}

      <PrimaryButton title={mode === 'signup' ? 'Create account' : 'Log in'} onPress={submit} />
      <SecondaryButton title="Continue without an account" onPress={guest} />
      <Text style={styles.note}>Preview: accounts aren’t connected yet, so nothing is sent anywhere.</Text>
    </View>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    content: { flexGrow: 1, paddingHorizontal: 20 },
    tapArea: { flexGrow: 1, gap: 20 },
    hero: { alignItems: 'center', gap: 18 },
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
    nameRow: { flexDirection: 'row', marginTop: 4 },
    name: { fontSize: 38, fontWeight: '800', color: colors.text, letterSpacing: 0.3 },
    tagline: { fontSize: 17, fontWeight: '600', color: colors.textMuted, textAlign: 'center', lineHeight: 24 },
    skipHint: {
      position: 'absolute',
      left: 0,
      right: 0,
      fontSize: 13,
      fontWeight: '600',
      color: colors.textMuted,
      textAlign: 'center',
    },
    authArea: { marginTop: -24 },
    card: { backgroundColor: colors.surface, borderRadius: radius.card, padding: 18, gap: 12 },
    toggle: { flexDirection: 'row', padding: 4, borderRadius: 24, backgroundColor: colors.surfaceMuted },
    toggleItem: { flex: 1, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
    toggleItemOn: { backgroundColor: colors.accent },
    toggleText: { fontSize: 15, fontWeight: '700', color: colors.textMuted },
    toggleTextOn: { color: colors.onAccent },
    input: {
      height: 50,
      borderRadius: 14,
      backgroundColor: colors.surfaceMuted,
      paddingHorizontal: 14,
      fontSize: 16,
      color: colors.text,
    },
    error: { fontSize: 14, fontWeight: '600', color: colors.warnText },
    note: { fontSize: 13, lineHeight: 18, color: colors.textMuted, textAlign: 'center' },
  }),
);
