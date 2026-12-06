import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, IconButton, Text, TextInput, useTheme } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { getSettings, saveSettings } from '../../api/admin';
import ConfirmDialog from '../../components/ConfirmDialog';
import ErrorBanner from '../../components/ErrorBanner';
import LoadingView from '../../components/LoadingView';
import RoleGate from '../../components/RoleGate';
import ScreenHeader from '../../components/ScreenHeader';
import SegmentTabs from '../../components/SegmentTabs';
import useLoad from '../../hooks/useLoad';
import { LOCKED_EVENT_TYPES } from '../../utils/lockedTypes';
import { fonts } from '../../theme/theme';

// S2-23 and S2-27: Configuration (ADM-06, CAT-01). GET and PUT /admin/settings.
// Three sections (decision D37), each with its own Save: Accepted email domains, Event types
// per organisation category, and Event categories. Each Save sends only its own part.
const SECTIONS = [
  { key: 'domains', label: 'Domains' },
  { key: 'types', label: 'Event types' },
  { key: 'categories', label: 'Categories' },
];
const GROUPS = [
  { key: 'society', label: 'Societies' },
  { key: 'school', label: 'Schools' },
  { key: 'department', label: 'Departments' },
];

// A small add box used by the three sections.
function AddRow({ label, value, onChange, onAdd, testID }) {
  return (
    <View style={styles.addRow}>
      <TextInput mode="outlined" dense label={label} value={value} onChangeText={onChange} style={styles.flex} autoCapitalize="none" onSubmitEditing={onAdd} testID={`${testID}-input`} />
      <Button mode="contained-tonal" onPress={onAdd} disabled={!value.trim()} style={styles.addButton} testID={`${testID}-add`}>
        Add
      </Button>
    </View>
  );
}

// Shared Save button and messages for a section.
function SaveBar({ busy, error, notice, onSave, testID }) {
  return (
    <View>
      <ErrorBanner message={error} testID={`${testID}-error`} />
      <ErrorBanner tone="info" message={notice} testID={`${testID}-notice`} />
      <Button mode="contained" onPress={onSave} loading={busy} disabled={busy} style={styles.save} testID={`${testID}-save`}>
        Save
      </Button>
    </View>
  );
}

function useSection(save) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  async function run(part, field) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await save(part);
      setNotice('Saved.');
    } catch (e) {
      setError((e.fields && e.fields[field]) || e.message);
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, notice, run };
}

function DomainsSection({ settings, onSaved }) {
  const [list, setList] = useState(settings.allowedEmailDomains);
  const [text, setText] = useState('');
  const [local, setLocal] = useState(null);
  const section = useSection(async (part) => onSaved(await saveSettings(part)));

  const add = () => {
    const value = text.trim().toLowerCase();
    if (!value) return;
    if (list.includes(value)) setLocal('That domain is already in the list.');
    else {
      setList([...list, value]);
      setLocal(null);
    }
    setText('');
  };
  const remove = (d) => {
    if (list.length === 1) setLocal('Keep at least one domain. Sign up needs one.');
    else {
      setList(list.filter((x) => x !== d));
      setLocal(null);
    }
  };

  return (
    <View>
      <Text style={styles.help}>Only people with one of these email domains can sign up.</Text>
      {list.map((d) => (
        <View key={d} style={styles.item}>
          <Text style={styles.flex}>{d}</Text>
          <IconButton icon="close" size={18} onPress={() => remove(d)} accessibilityLabel={`Remove ${d}`} testID={`domain-remove-${d}`} />
        </View>
      ))}
      <ErrorBanner message={local} testID="domains-local" />
      <AddRow label="Add a domain, e.g. iba.edu.pk" value={text} onChange={setText} onAdd={add} testID="domain" />
      <SaveBar {...section} onSave={() => section.run({ allowedEmailDomains: list }, 'allowedEmailDomains')} testID="domains" />
    </View>
  );
}

function TypesSection({ settings, onSaved }) {
  const [types, setTypes] = useState(settings.eventTypes);
  const [text, setText] = useState({ society: '', school: '', department: '' });
  const [local, setLocal] = useState(null);
  const section = useSection(async (part) => onSaved(await saveSettings(part)));

  const add = (group) => {
    const value = text[group].trim();
    if (!value) return;
    if (types[group].some((t) => t.toLowerCase() === value.toLowerCase())) setLocal(`${value} is already in the list.`);
    else {
      setTypes({ ...types, [group]: [...types[group], value] });
      setLocal(null);
    }
    setText({ ...text, [group]: '' });
  };
  const remove = (group, t) => {
    if (types[group].length === 1) setLocal('Keep at least one event type in each list.');
    else {
      setTypes({ ...types, [group]: types[group].filter((x) => x !== t) });
      setLocal(null);
    }
  };

  return (
    <View>
      <Text style={styles.help}>Types shown when an organiser creates an event. Types with a lock need extra fields and cannot be renamed or removed.</Text>
      {GROUPS.map((g) => (
        <View key={g.key} style={styles.group}>
          <Text style={styles.groupTitle}>{g.label}</Text>
          {types[g.key].map((t) => (
            <View key={t} style={styles.item}>
              <Text style={styles.flex}>{t}</Text>
              {LOCKED_EVENT_TYPES.includes(t) ? (
                <MaterialCommunityIcons name="lock-outline" size={18} style={styles.lock} accessibilityLabel={`${t} is locked`} testID={`type-lock-${t}`} />
              ) : (
                <IconButton icon="close" size={18} onPress={() => remove(g.key, t)} accessibilityLabel={`Remove ${t}`} testID={`type-remove-${g.key}-${t}`} />
              )}
            </View>
          ))}
          <AddRow label="Add a type" value={text[g.key]} onChange={(v) => setText({ ...text, [g.key]: v })} onAdd={() => add(g.key)} testID={`type-${g.key}`} />
        </View>
      ))}
      <ErrorBanner message={local} testID="types-local" />
      <SaveBar {...section} onSave={() => section.run({ eventTypes: types }, 'eventTypes')} testID="types" />
    </View>
  );
}

function CategoriesSection({ settings, onSaved }) {
  const theme = useTheme();
  const [list, setList] = useState(settings.eventCategories); // every saved one, removed included
  const [text, setText] = useState('');
  const [editing, setEditing] = useState(null); // key being renamed
  const [draft, setDraft] = useState('');
  const [toRemove, setToRemove] = useState(null);
  const [local, setLocal] = useState(null);
  // After Save the server's list replaces ours, so new categories now have their keys.
  const section = useSection(async (part) => {
    const next = await saveSettings(part);
    setList(next.eventCategories);
    onSaved(next);
  });
  const active = list.filter((c) => c.isActive);
  const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
  const tag = (c) => c.key || `new:${c.name}`;

  const add = () => {
    const name = text.trim();
    if (name.length < 2 || name.length > 30) return setLocal('A category name must have 2 to 30 characters.');
    if (active.some((c) => same(c.name, name))) return setLocal('That category name already exists.');
    if (active.length >= 20) return setLocal('There can be at most 20 active categories. Remove one first.');
    const removed = list.find((c) => !c.isActive && same(c.name, name));
    // Adding a removed name again brings the old category back, with its events.
    setList(removed ? list.map((c) => (c === removed ? { ...c, isActive: true } : c)) : [...list, { name, isActive: true, eventCount: 0 }]);
    setText('');
    return setLocal(null);
  };

  const rename = (c) => {
    const name = draft.trim();
    if (name.length < 2 || name.length > 30) return setLocal('A category name must have 2 to 30 characters.');
    if (active.some((x) => x !== c && same(x.name, name))) return setLocal('That category name already exists.');
    setList(list.map((x) => (x === c ? { ...x, name } : x)));
    setEditing(null);
    return setLocal(null);
  };

  const remove = () => {
    setList(toRemove.key ? list.map((c) => (c === toRemove ? { ...c, isActive: false } : c)) : list.filter((c) => c !== toRemove));
    setToRemove(null);
  };

  const body = () => ({ eventCategories: list.map((c) => ({ ...(c.key ? { key: c.key } : {}), name: c.name, isActive: c.isActive })) });

  return (
    <View>
      <Text style={styles.help}>Topics students can filter by, such as Tech or Sports. Changes apply when you tap Save.</Text>
      {active.map((c) => (
        <View key={tag(c)} style={styles.item}>
          {editing === tag(c) ? (
            <>
              <TextInput mode="outlined" dense value={draft} onChangeText={setDraft} style={styles.flex} autoFocus testID="category-rename-input" />
              <IconButton icon="check" size={18} onPress={() => rename(c)} accessibilityLabel="Save name" testID="category-rename-ok" />
              <IconButton icon="close" size={18} onPress={() => setEditing(null)} accessibilityLabel="Cancel rename" />
            </>
          ) : (
            <>
              <View style={styles.flex}>
                <Text>{c.name}</Text>
                <Text style={{ color: theme.colors.onSurfaceVariant, fontSize: 12 }}>{`${c.eventCount} event${c.eventCount === 1 ? '' : 's'}`}</Text>
              </View>
              <IconButton
                icon="pencil-outline"
                size={18}
                onPress={() => {
                  setEditing(tag(c));
                  setDraft(c.name);
                }}
                accessibilityLabel={`Rename ${c.name}`}
                testID={`category-rename-${c.key || c.name}`}
              />
              <IconButton icon="delete-outline" size={18} onPress={() => setToRemove(c)} accessibilityLabel={`Remove ${c.name}`} testID={`category-remove-${c.key || c.name}`} />
            </>
          )}
        </View>
      ))}
      <Text style={[styles.count, { color: theme.colors.onSurfaceVariant }]}>{`${active.length} of 20 active`}</Text>
      <ErrorBanner message={local} testID="categories-local" />
      <AddRow label="New category (2 to 30 characters)" value={text} onChange={setText} onAdd={add} testID="category" />
      <SaveBar {...section} onSave={() => section.run(body(), 'eventCategories')} testID="categories" />
      <ConfirmDialog
        visible={Boolean(toRemove)}
        title={toRemove ? `Remove ${toRemove.name}?` : ''}
        message="Events keep this category but students will no longer see it. You can add it again later."
        confirmLabel="Remove"
        cancelLabel="Keep it"
        onConfirm={remove}
        onDismiss={() => setToRemove(null)}
      />
    </View>
  );
}

function Content({ navigation }) {
  const theme = useTheme();
  const { data, error, loading, reload } = useLoad(getSettings, []);
  const [settings, setSettings] = useState(null);
  const [section, setSection] = useState('domains');

  useEffect(() => {
    if (data) setSettings(data);
  }, [data]);

  return (
    <View style={[styles.flex, { backgroundColor: theme.colors.background }]}>
      <ScreenHeader title="Configuration" onBack={() => navigation.goBack()} />
      {loading || (!settings && !error) ? (
        <LoadingView message="Loading settings" />
      ) : (
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <ErrorBanner message={error?.message} onRetry={error ? reload : undefined} testID="config-error" />
          {settings ? (
            <>
              <SegmentTabs options={SECTIONS} value={section} onChange={setSection} testIDPrefix="config-tab" />
              <View style={styles.body}>
                {section === 'domains' ? <DomainsSection settings={settings} onSaved={setSettings} /> : null}
                {section === 'types' ? <TypesSection settings={settings} onSaved={setSettings} /> : null}
                {section === 'categories' ? <CategoriesSection settings={settings} onSaved={setSettings} /> : null}
              </View>
            </>
          ) : null}
        </ScrollView>
      )}
    </View>
  );
}

export default function ConfigurationScreen(props) {
  return (
    <RoleGate roles={['admin']}>
      <Content {...props} />
    </RoleGate>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 16, paddingBottom: 40 },
  body: { marginTop: 12 },
  help: { marginBottom: 10 },
  item: { flexDirection: 'row', alignItems: 'center', paddingVertical: 2 },
  lock: { marginHorizontal: 12 },
  group: { marginBottom: 12 },
  groupTitle: { fontFamily: fonts.bold, marginTop: 6, marginBottom: 4 },
  addRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  addButton: { marginLeft: 8 },
  count: { fontSize: 12, marginTop: 4 },
  save: { marginTop: 16 },
});
