import { useRef, useState, type ComponentRef } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeIn, FadeInDown, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { ScalePressable } from '@/components/scale-pressable';
import { toast } from '@/components/toast';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { confirmDestructive } from '@/lib/confirm';
import { haptics } from '@/lib/haptics';
import {
  addItem,
  addList,
  clearDone,
  ITEM_MAX,
  LIST_EMOJIS,
  MAX_LIST_ITEMS,
  removeItem,
  removeList,
  setItemDone,
  type ListItemView,
  type ListView,
} from '@/lib/lists';

const failed = () => toast.error('Could not save. Check your connection.');

/** Slim bar under the header: the list with things still to do; tap to open it. */
export function ListBar({ lists, onPress }: { lists: ListView[]; onPress: (listId: string) => void }) {
  const theme = useTheme();
  const withOpen = lists.filter((l) => l.open.length);
  const first = withOpen[0];
  if (!first) return null;
  const more = withOpen.length - 1;
  return (
    <Animated.View entering={FadeInDown.springify().damping(18)}>
      <Pressable
        onPress={() => onPress(first.id)}
        accessibilityRole="button"
        accessibilityLabel={`${first.title}, ${first.open.length} to do. Open list`}
        style={[styles.bar, { backgroundColor: theme.glassCard, borderColor: theme.glassBorder }]}>
        <Text style={styles.barEmoji}>{first.emoji}</Text>
        <Text style={[styles.barTitle, { color: theme.text }]} numberOfLines={1}>
          {first.title}
          <Text style={{ color: theme.textSecondary, fontWeight: '400' }}>
            {' · '}
            {first.open
              .slice(0, 3)
              .map((i) => i.text)
              .join(', ')}
          </Text>
        </Text>
        <View style={[styles.barPill, { backgroundColor: theme.glassStrong }]}>
          <Text style={[styles.barCount, { color: theme.accent }]}>{first.open.length} to do</Text>
        </View>
        {more > 0 ? <Text style={[styles.more, { color: theme.textSecondary }]}>+{more}</Text> : null}
      </Pressable>
    </Animated.View>
  );
}

/**
 * All shared lists of a chat: the overview, one list (tick / add / remove items) and
 * the form for a new list. Both people see every change live.
 */
export function ListsSheet({ chatId, myUid, lists, nameOf, startListId, startAdding, onClose }: {
  chatId: string;
  myUid: string;
  lists: ListView[];
  nameOf: (uid: string) => string;
  startListId?: string | null;
  startAdding?: boolean;
  onClose: () => void;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [openId, setOpenId] = useState<string | null>(startListId ?? (lists.length === 1 && !startAdding ? lists[0].id : null));
  const [adding, setAdding] = useState(!!startAdding || lists.length === 0);
  const open = lists.find((l) => l.id === openId) ?? null;

  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <Animated.View entering={FadeIn.duration(150)} style={StyleSheet.absoluteFill}>
        <Pressable style={[StyleSheet.absoluteFill, styles.backdrop]} onPress={onClose} accessibilityLabel="Close" />
      </Animated.View>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'web' ? undefined : 'padding'}
        style={styles.kav}
        pointerEvents="box-none">
        <Animated.View
          entering={FadeIn.duration(180)}
          style={[styles.sheet, { backgroundColor: theme.card, paddingBottom: Math.max(insets.bottom, 16) }]}>
          <View style={[styles.grabber, { backgroundColor: theme.separator }]} />
          {adding ? (
            <NewList
              chatId={chatId}
              myUid={myUid}
              onCancel={lists.length ? () => setAdding(false) : onClose}
              onCreated={(id) => {
                setAdding(false);
                setOpenId(id);
              }}
            />
          ) : open ? (
            <OneList
              chatId={chatId}
              myUid={myUid}
              list={open}
              nameOf={nameOf}
              onBack={() => setOpenId(null)}
              onDeleted={() => {
                setOpenId(null);
                if (lists.length <= 1) onClose();
              }}
            />
          ) : (
            <Overview lists={lists} onOpen={setOpenId} onAdd={() => setAdding(true)} />
          )}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function Overview({ lists, onOpen, onAdd }: { lists: ListView[]; onOpen: (id: string) => void; onAdd: () => void }) {
  const theme = useTheme();
  return (
    <>
      <View style={styles.titleRow}>
        <Text style={[styles.title, { color: theme.text }]}>Shared Lists</Text>
        <Pressable onPress={onAdd} hitSlop={8} accessibilityRole="button" accessibilityLabel="New list">
          <Icon name="plus.circle.fill" size={26} color={theme.accent} fallback="＋" />
        </Pressable>
      </View>
      <ScrollView style={styles.scroll}>
        {lists.map((l) => (
          <Pressable
            key={l.id}
            onPress={() => {
              haptics.selection();
              onOpen(l.id);
            }}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.listRow,
              { borderBottomColor: theme.separator, opacity: pressed ? 0.7 : 1 },
            ]}>
            <Text style={styles.rowEmoji}>{l.emoji}</Text>
            <View style={styles.flex}>
              <Text style={[styles.rowTitle, { color: theme.text }]} numberOfLines={1}>
                {l.title}
              </Text>
              <Text style={[styles.rowSub, { color: theme.textSecondary }]} numberOfLines={1}>
                {l.open.length ? `${l.open.length} to do` : 'All done ✓'}
                {l.done.length ? ` · ${l.done.length} done` : ''}
              </Text>
            </View>
            <Icon name="chevron.right" size={14} color={theme.textSecondary} fallback="›" />
          </Pressable>
        ))}
      </ScrollView>
    </>
  );
}

function NewList({ chatId, myUid, onCancel, onCreated }: {
  chatId: string;
  myUid: string;
  onCancel: () => void;
  onCreated: (id: string) => void;
}) {
  const theme = useTheme();
  const [title, setTitle] = useState('');
  const [emoji, setEmoji] = useState(LIST_EMOJIS[0]);
  const [busy, setBusy] = useState(false);

  async function create() {
    if (!title.trim()) return toast.error('Give the list a name.');
    setBusy(true);
    try {
      const id = await addList(chatId, myUid, title, emoji);
      haptics.success();
      onCreated(id);
    } catch {
      failed();
      setBusy(false);
    }
  }

  return (
    <>
      <View style={styles.titleRow}>
        <Text style={[styles.title, { color: theme.text }]}>New list</Text>
        <Pressable onPress={onCancel} hitSlop={8} accessibilityRole="button">
          <Text style={[styles.link, { color: theme.accent }]}>Cancel</Text>
        </Pressable>
      </View>
      <TextInput
        autoFocus
        value={title}
        onChangeText={setTitle}
        placeholder="Groceries, Places to go, Movies…"
        placeholderTextColor={theme.textSecondary}
        maxLength={40}
        returnKeyType="done"
        onSubmitEditing={create}
        style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
      />
      <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {LIST_EMOJIS.map((e) => (
          <Pressable
            key={e}
            onPress={() => {
              haptics.selection();
              setEmoji(e);
            }}
            accessibilityLabel={`Emoji ${e}`}
            style={[styles.emojiChip, e === emoji && { backgroundColor: `${theme.accent}33`, borderColor: theme.accent }]}>
            <Text style={styles.emoji}>{e}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <ScalePressable
        onPress={create}
        disabled={busy}
        accessibilityRole="button"
        style={[styles.confirm, { backgroundColor: theme.accent, opacity: busy ? 0.6 : 1 }]}>
        <Text style={styles.confirmText}>{emoji} Create List</Text>
      </ScalePressable>
    </>
  );
}

function OneList({ chatId, myUid, list, nameOf, onBack, onDeleted }: {
  chatId: string;
  myUid: string;
  list: ListView;
  nameOf: (uid: string) => string;
  onBack: () => void;
  onDeleted: () => void;
}) {
  const theme = useTheme();
  const [text, setText] = useState('');
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const full = list.open.length + list.done.length >= MAX_LIST_ITEMS;

  function add() {
    const value = text.trim();
    if (!value) return;
    if (full) return toast.error(`A list can hold ${MAX_LIST_ITEMS} items.`);
    haptics.light();
    setText('');
    addItem(chatId, list.id, myUid, value).catch(failed);
    input.current?.focus();
  }

  function toggle(item: ListItemView) {
    haptics.selection();
    setItemDone(chatId, list.id, item.id, item.doneBy ? null : myUid).catch(failed);
  }

  function askDelete() {
    confirmDestructive({
      title: `Delete “${list.title}”?`,
      message: 'The list and its items are removed for both of you.',
      confirmLabel: 'Delete',
      onConfirm: () => {
        removeList(chatId, list.id).then(() => {
          toast.success('List deleted', 'trash.fill');
          onDeleted();
        }, failed);
      },
    });
  }

  return (
    <>
      <View style={styles.titleRow}>
        <Pressable onPress={onBack} hitSlop={8} accessibilityRole="button" accessibilityLabel="All lists" style={styles.back}>
          <Icon name="chevron.left" size={16} color={theme.accent} fallback="‹" />
        </Pressable>
        <Text style={[styles.title, styles.flex, { color: theme.text }]} numberOfLines={1}>
          {list.emoji} {list.title}
        </Text>
        <Pressable onPress={askDelete} hitSlop={8} accessibilityRole="button" accessibilityLabel="Delete list">
          <Icon name="trash" size={19} color={theme.danger} fallback="🗑" />
        </Pressable>
      </View>

      <ScrollView style={styles.scroll} keyboardShouldPersistTaps="handled">
        {list.open.length === 0 && list.done.length === 0 ? (
          <Text style={[styles.empty, { color: theme.textSecondary }]}>Nothing here yet. Add the first item below.</Text>
        ) : null}
        {list.open.map((item) => (
          <ItemRow key={item.id} item={item} myUid={myUid} nameOf={nameOf} onToggle={() => toggle(item)}
            onRemove={() => removeItem(chatId, list.id, item.id).catch(failed)} />
        ))}
        {list.done.length ? (
          <View style={styles.doneHeader}>
            <Text style={[styles.doneTitle, { color: theme.textSecondary }]}>DONE · {list.done.length}</Text>
            <Pressable
              onPress={() => clearDone(chatId, list).then(() => toast.success('Cleared'), failed)}
              hitSlop={8}
              accessibilityRole="button">
              <Text style={[styles.link, { color: theme.accent }]}>Clear</Text>
            </Pressable>
          </View>
        ) : null}
        {list.done.map((item) => (
          <ItemRow key={item.id} item={item} myUid={myUid} nameOf={nameOf} onToggle={() => toggle(item)}
            onRemove={() => removeItem(chatId, list.id, item.id).catch(failed)} />
        ))}
      </ScrollView>

      <View style={[styles.addRow, { backgroundColor: theme.backgroundElement }]}>
        <TextInput
          ref={input}
          value={text}
          onChangeText={setText}
          placeholder="Add an item"
          placeholderTextColor={theme.textSecondary}
          maxLength={ITEM_MAX}
          returnKeyType="done"
          submitBehavior="submit"
          onSubmitEditing={add}
          style={[styles.addInput, { color: theme.text }]}
        />
        <Pressable onPress={add} disabled={!text.trim()} hitSlop={8} accessibilityRole="button" accessibilityLabel="Add item">
          <Icon name="plus.circle.fill" size={28} color={text.trim() ? theme.accent : theme.textSecondary} fallback="＋" />
        </Pressable>
      </View>
    </>
  );
}

function ItemRow({ item, myUid, nameOf, onToggle, onRemove }: {
  item: ListItemView;
  myUid: string;
  nameOf: (uid: string) => string;
  onToggle: () => void;
  onRemove: () => void;
}) {
  const theme = useTheme();
  const done = !!item.doneBy;
  const who = done
    ? `Done by ${item.doneBy === myUid ? 'you' : nameOf(item.doneBy!)}`
    : item.by !== myUid
      ? `Added by ${nameOf(item.by)}`
      : null;
  return (
    <Animated.View layout={LinearTransition.duration(180)} style={[styles.item, { borderBottomColor: theme.separator }]}>
      <Pressable
        onPress={onToggle}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        accessibilityLabel={item.text}
        style={styles.itemMain}>
        <Icon
          name={done ? 'checkmark.circle.fill' : 'circle'}
          size={24}
          color={done ? theme.success : theme.textSecondary}
          fallback={done ? '✓' : '○'}
        />
        <View style={styles.flex}>
          <Text
            style={[styles.itemText, { color: done ? theme.textSecondary : theme.text }, done && styles.struck]}>
            {item.text}
          </Text>
          {who ? <Text style={[styles.itemWho, { color: theme.textSecondary }]}>{who}</Text> : null}
        </View>
      </Pressable>
      <Pressable onPress={onRemove} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Remove ${item.text}`}>
        <Icon name="xmark" size={13} color={theme.textSecondary} fallback="✕" />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 12,
    marginTop: 6,
    paddingHorizontal: 12,
    height: 40,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
  },
  barEmoji: { fontSize: 18 },
  barTitle: { flex: 1, fontSize: 14, fontWeight: '600' },
  barPill: { paddingHorizontal: 10, height: 24, borderRadius: 12, justifyContent: 'center' },
  barCount: { fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] },
  more: { fontSize: 12, fontWeight: '600' },
  backdrop: { backgroundColor: 'rgba(0,0,0,0.4)' },
  kav: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 16,
    paddingTop: 8,
    gap: 12,
    maxHeight: '85%',
  },
  grabber: { alignSelf: 'center', width: 38, height: 5, borderRadius: 3 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  title: { fontSize: 20, fontWeight: '700' },
  back: { paddingRight: 2 },
  link: { fontSize: 16, fontWeight: '600' },
  scroll: { flexGrow: 0 },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowEmoji: { fontSize: 28 },
  rowTitle: { fontSize: 16, fontWeight: '600' },
  rowSub: { fontSize: 12, marginTop: 1 },
  input: {
    fontSize: 17,
    height: 48,
    borderRadius: Radius.md,
    paddingHorizontal: 14,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}),
  },
  chips: { gap: 8 },
  emojiChip: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  emoji: { fontSize: 24 },
  confirm: { height: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  confirmText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  empty: { fontSize: 14, textAlign: 'center', paddingVertical: 18 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  itemMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  itemText: { fontSize: 16 },
  struck: { textDecorationLine: 'line-through' },
  itemWho: { fontSize: 11, marginTop: 1 },
  doneHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, marginBottom: 2 },
  doneTitle: { fontSize: 12, fontWeight: '700', letterSpacing: 0.3 },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 48, borderRadius: Radius.md, paddingLeft: 14, paddingRight: 10 },
  addInput: {
    flex: 1,
    fontSize: 16,
    height: 48,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}),
  },
});
