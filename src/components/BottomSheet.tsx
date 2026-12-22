import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { makeStyles } from '../theme';
import { Pressable } from './Pressable';
import { IconButton } from './ui';

/**
 * A small panel that slides up from the bottom. The screen behind stays
 * bright (William's choice), so a line and a soft shadow set the panel apart. Tapping outside closes it.
 */
export function BottomSheet({
  visible,
  title,
  eyebrow,
  hint,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  /** Small green line above the title, like "Question 1 of 2". */
  eyebrow?: string;
  /** Quiet line under the title. */
  hint?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.wrap}>
        <Pressable style={StyleSheet.absoluteFill} accessibilityLabel="Close" onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
          <View style={styles.handle} />
          <View style={styles.top}>
            <View style={{ flex: 1, gap: 4 }}>
              {eyebrow ? (
                <Text style={styles.eyebrow} accessibilityLiveRegion="polite">
                  {eyebrow}
                </Text>
              ) : null}
              <Text style={styles.title} accessibilityRole="header">
                {title}
              </Text>
              {hint ? <Text style={styles.hint}>{hint}</Text> : null}
            </View>
            <IconButton icon="x" label="Close" onPress={onClose} />
          </View>
          <ScrollView style={styles.scroll} contentContainerStyle={{ gap: 10 }} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    wrap: { flex: 1, justifyContent: 'flex-end' },
    sheet: {
      maxHeight: '85%',
      // The page colour, so the white buttons and rows inside stand out.
      backgroundColor: colors.background,
      borderWidth: 1.5,
      borderBottomWidth: 0,
      borderColor: colors.accentBorder,
      boxShadow: `0 -6px 24px ${colors.overlay}`,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      paddingHorizontal: 20,
      paddingTop: 10,
      gap: 14,
    },
    scroll: { flexGrow: 0, flexShrink: 1 },
    handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colors.accentBorder },
    top: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
    eyebrow: { fontSize: 14, fontWeight: '700', color: colors.accentDark },
    title: { fontSize: 22, fontWeight: '800', color: colors.text },
    hint: { fontSize: 15, lineHeight: 21, color: colors.textMuted },
  }),
);
