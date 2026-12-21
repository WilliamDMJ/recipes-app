import { goBack } from '../../lib/nav';
import Feather from '@expo/vector-icons/Feather';
import { useKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, Text, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { Pressable } from '../../components/Pressable';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconButton, PrimaryButton, SecondaryButton, useUiStyles } from '../../components/ui';
import { findStepTimers, formatClock } from '../../lib/stepTimers';
import { useStore } from '../../lib/store';
import { useCookTimers, type CookTimer } from '../../lib/useCookTimers';
import { makeStyles, radius, useTheme } from '../../theme';

type Phase = 'ingredients' | 'steps' | 'done';

export default function CookScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const ui = useUiStyles();
  // The screen stays on while cooking mode is open, so you don't need to touch it with messy hands.
  useKeepAwake(undefined, { suppressDeactivateWarnings: true });

  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { suggestions } = useStore();
  const s = suggestions.find((x) => x.recipe.id === id);

  const [phase, setPhase] = useState<Phase>('ingredients');
  const [checked, setChecked] = useState<Set<number>>(new Set());
  const [index, setIndex] = useState(0);
  const list = useRef<FlatList<string>>(null);
  const timers = useCookTimers();

  const steps = s?.recipe.steps ?? [];
  const stepTimers = steps.map(findStepTimers);

  if (!s) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top + 12, paddingHorizontal: 20, gap: 16 }]}>
        <IconButton icon="chevron-left" label="Back" onPress={() => goBack()} />
        <Text style={styles.body}>This recipe is no longer available. Go back and search again.</Text>
      </View>
    );
  }

  const { recipe } = s;
  const missing = new Set(s.missing.map((m) => m.toLowerCase()));
  const last = steps.length - 1;

  const goTo = (i: number) => {
    if (i > last) {
      setPhase('done');
      return;
    }
    const next = Math.max(0, i);
    setIndex(next);
    list.current?.scrollToIndex({ index: next, animated: true });
  };

  const onSwipeEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.round(e.nativeEvent.contentOffset.x / width);
    if (i !== index) setIndex(Math.min(Math.max(i, 0), last));
  };

  const toggle = (i: number) =>
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  const close = <IconButton icon="x" label="Leave cooking mode" onPress={() => goBack()} />;

  if (phase === 'ingredients') {
    const allReady = checked.size === recipe.ingredients.length;
    return (
      <View style={[styles.screen, { paddingTop: insets.top + 8 }]}>
        <View style={styles.topBar}>
          {close}
          <Text style={styles.topTitle} numberOfLines={1}>
            {recipe.name}
          </Text>
          <View style={{ width: 44 }} />
        </View>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 24, gap: 14 }}>
          <View style={{ gap: 4 }}>
            <Text style={styles.heading} accessibilityRole="header">
              Get everything out
            </Text>
            <Text style={styles.meta}>
              Tick each one as it goes on the counter. {checked.size} of {recipe.ingredients.length} ready.
            </Text>
          </View>
          <View style={[ui.card, { paddingHorizontal: 8 }]}>
            {recipe.ingredients.map((ing, i) => {
              const on = checked.has(i);
              const isMissing = missing.has(ing.name.toLowerCase());
              return (
                <Pressable
                  key={`${ing.name}-${i}`}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={`${ing.name}, ${ing.measure}`}
                  onPress={() => toggle(i)}
                  style={({ pressed }) => [styles.checkRow, i > 0 && styles.divider, pressed && ui.pressed]}
                >
                  <View style={[styles.checkbox, on && styles.checkboxOn]}>
                    {on ? <Feather name="check" size={22} color={colors.onAccent} /> : null}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.checkName, on && styles.checkNameDone]}>{ing.name}</Text>
                    {isMissing ? <Text style={styles.missing}>Not in your fridge</Text> : null}
                  </View>
                  <Text style={styles.checkMeasure}>{ing.measure}</Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
        <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
          <PrimaryButton
            title={allReady ? 'Start cooking' : 'Start cooking anyway'}
            icon="play"
            onPress={() => setPhase('steps')}
            style={styles.bigButton}
          />
        </View>
      </View>
    );
  }

  if (phase === 'done') {
    return (
      <View
        style={[styles.screen, styles.doneScreen, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}
      >
        <View style={styles.doneIcon}>
          <Feather name="check" size={56} color={colors.onAccent} />
        </View>
        <Text style={styles.doneTitle} accessibilityRole="header">
          Enjoy your {recipe.name.toLowerCase()}!
        </Text>
        <Text style={[styles.meta, { textAlign: 'center' }]}>That was the last step.</Text>
        <View style={{ alignSelf: 'stretch', gap: 12, marginTop: 16 }}>
          <PrimaryButton title="Finish" icon="check" onPress={() => goBack()} style={styles.bigButton} />
          <SecondaryButton title="Back to the steps" icon="chevron-left" onPress={() => setPhase('steps')} />
        </View>
      </View>
    );
  }

  const others = timers.timers.filter((t) => t.step !== index);

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 8 }]}>
      <View style={styles.topBar}>
        {close}
        <Text style={styles.topTitle} accessibilityLiveRegion="polite">
          Step {index + 1} of {steps.length}
        </Text>
        <IconButton icon="list" label="Ingredients" onPress={() => setPhase('ingredients')} />
      </View>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${((index + 1) / steps.length) * 100}%` }]} />
      </View>

      {others.length > 0 ? (
        <View style={styles.timerStrip}>
          {others.map((t) => (
            <RunningTimer
              key={t.id}
              timer={t}
              left={timers.secondsLeft(t)}
              onGo={() => goTo(t.step)}
              onStop={() => timers.stop(t.id)}
            />
          ))}
        </View>
      ) : null}

      <FlatList
        ref={list}
        data={steps}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(_, i) => String(i)}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        initialScrollIndex={index}
        onMomentumScrollEnd={onSwipeEnd}
        onScrollEndDrag={onSwipeEnd}
        style={{ flex: 1 }}
        renderItem={({ item, index: i }) => (
          <ScrollView style={{ width }} contentContainerStyle={styles.stepPage}>
            <Text style={styles.stepText}>{item}</Text>
            {stepTimers[i].map((st) => {
              const t = timers.find(i, st.label);
              return (
                <StepTimerCard
                  key={st.label}
                  label={st.label}
                  seconds={st.seconds}
                  timer={t}
                  left={t ? timers.secondsLeft(t) : st.seconds}
                  onStart={() => timers.start(i, st.label, st.seconds)}
                  onPause={() => t && timers.pause(t.id)}
                  onResume={() => t && timers.resume(t.id)}
                  onStop={() => t && timers.stop(t.id)}
                />
              );
            })}
          </ScrollView>
        )}
      />

      <View style={[styles.footer, styles.navRow, { paddingBottom: insets.bottom + 16 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Previous step"
          disabled={index === 0}
          onPress={() => goTo(index - 1)}
          style={({ pressed }) => [styles.navBack, index === 0 && { opacity: 0.4 }, pressed && ui.pressed]}
        >
          <Feather name="chevron-left" size={34} color={colors.accent} />
        </Pressable>
        <PrimaryButton
          title={index === last ? 'Finish' : 'Next step'}
          icon={index === last ? 'check' : 'chevron-right'}
          onPress={() => goTo(index + 1)}
          style={[styles.bigButton, { flex: 1 }]}
        />
      </View>
    </View>
  );
}

function StepTimerCard({
  label,
  seconds,
  timer,
  left,
  onStart,
  onPause,
  onResume,
  onStop,
}: {
  label: string;
  seconds: number;
  timer?: CookTimer;
  left: number;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  const ui = useUiStyles();
  if (!timer) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Start a ${label} timer`}
        onPress={onStart}
        style={({ pressed }) => [styles.timerCard, pressed && ui.pressed]}
      >
        <Feather name="clock" size={30} color={colors.accent} />
        <View style={{ flex: 1 }}>
          <Text style={styles.timerClock}>{formatClock(seconds)}</Text>
          <Text style={styles.meta}>Tap to start a timer</Text>
        </View>
        <Feather name="play-circle" size={40} color={colors.accent} />
      </Pressable>
    );
  }

  if (timer.ringing) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label} timer is done. Tap to stop it.`}
        onPress={onStop}
        style={({ pressed }) => [styles.timerCard, styles.timerRinging, pressed && ui.pressed]}
      >
        <Feather name="bell" size={30} color={colors.onAccent} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.timerClock, { color: colors.onAccent }]}>{"Time's up!"}</Text>
          <Text style={{ color: colors.onAccent, fontSize: 15 }}>Tap to stop the alarm</Text>
        </View>
      </Pressable>
    );
  }

  const paused = !timer.endsAt;
  return (
    <View style={[styles.timerCard, styles.timerActive]}>
      <Feather name="clock" size={30} color={colors.onAccent} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.timerClock, { color: colors.onAccent }]} accessibilityLiveRegion="polite">
          {formatClock(left)}
        </Text>
        <Text style={{ color: colors.onAccent, opacity: 0.85, fontSize: 15 }}>
          {paused ? 'Paused' : `${label} timer`}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={paused ? 'Resume timer' : 'Pause timer'}
        onPress={paused ? onResume : onPause}
        hitSlop={8}
        style={({ pressed }) => [styles.timerAction, pressed && ui.pressed]}
      >
        <Feather name={paused ? 'play' : 'pause'} size={26} color={colors.accent} />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Cancel timer"
        onPress={onStop}
        hitSlop={8}
        style={({ pressed }) => [styles.timerAction, pressed && ui.pressed]}
      >
        <Feather name="x" size={26} color={colors.accent} />
      </Pressable>
    </View>
  );
}

/** Small chip for a timer from another step, so you can see the oven timer while frying. */
function RunningTimer({
  timer,
  left,
  onGo,
  onStop,
}: {
  timer: CookTimer;
  left: number;
  onGo: () => void;
  onStop: () => void;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  const ui = useUiStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        timer.ringing
          ? `Step ${timer.step + 1} timer is done. Tap to stop it.`
          : `Step ${timer.step + 1} timer, go to step`
      }
      onPress={timer.ringing ? onStop : onGo}
      style={({ pressed }) => [styles.chip, timer.ringing && styles.chipRinging, pressed && ui.pressed]}
    >
      <Feather name={timer.ringing ? 'bell' : 'clock'} size={16} color={colors.onAccent} />
      <Text style={styles.chipText}>
        Step {timer.step + 1} · {timer.ringing ? "Time's up · Stop" : formatClock(left)}
      </Text>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      gap: 12,
    },
    topTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '800', color: colors.text },
    heading: { fontSize: 26, fontWeight: '800', color: colors.text },
    meta: { fontSize: 15, color: colors.textMuted },
    body: { fontSize: 15, lineHeight: 22, color: colors.body },
    divider: { borderTopWidth: 1, borderTopColor: colors.surfaceMuted },
    checkRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      minHeight: 64,
      paddingHorizontal: 8,
      paddingVertical: 10,
    },
    checkbox: {
      width: 34,
      height: 34,
      borderRadius: 10,
      borderWidth: 2,
      borderColor: colors.accentBorder,
      alignItems: 'center',
      justifyContent: 'center',
    },
    checkboxOn: { backgroundColor: colors.accent, borderColor: colors.accent },
    checkName: { fontSize: 18, fontWeight: '700', color: colors.text },
    checkNameDone: { color: colors.textMuted, textDecorationLine: 'line-through' },
    checkMeasure: { fontSize: 16, color: colors.textMuted, maxWidth: '40%', textAlign: 'right' },
    missing: { fontSize: 13, fontWeight: '700', color: colors.warnText, marginTop: 2 },
    footer: { paddingHorizontal: 20, paddingTop: 12 },
    bigButton: { height: 72, borderRadius: 36 },
    navRow: { flexDirection: 'row', gap: 12, alignItems: 'center' },
    navBack: {
      width: 72,
      height: 72,
      borderRadius: 36,
      backgroundColor: colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    progressTrack: {
      height: 6,
      borderRadius: 3,
      backgroundColor: colors.surfaceMuted,
      marginHorizontal: 20,
      marginTop: 12,
    },
    progressFill: { height: 6, borderRadius: 3, backgroundColor: colors.accent },
    timerStrip: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 20, paddingTop: 12 },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: colors.accentDeep,
      borderRadius: radius.pill,
      paddingHorizontal: 14,
      minHeight: 40,
    },
    chipRinging: { backgroundColor: colors.alarm },
    chipText: { color: colors.onAccent, fontSize: 15, fontWeight: '800' },
    stepPage: { paddingHorizontal: 24, paddingTop: 24, paddingBottom: 24, gap: 20 },
    stepText: { fontSize: 28, lineHeight: 40, fontWeight: '600', color: colors.text },
    timerCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      padding: 18,
      minHeight: 84,
    },
    timerActive: { backgroundColor: colors.accent },
    timerRinging: { backgroundColor: colors.alarm },
    timerClock: { fontSize: 32, fontWeight: '800', color: colors.text, fontVariant: ['tabular-nums'] },
    timerAction: {
      width: 52,
      height: 52,
      borderRadius: 26,
      backgroundColor: colors.onAccent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    doneScreen: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, gap: 12 },
    doneIcon: {
      width: 112,
      height: 112,
      borderRadius: 56,
      backgroundColor: colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 8,
    },
    doneTitle: { fontSize: 28, fontWeight: '800', color: colors.text, textAlign: 'center' },
  }),
);
