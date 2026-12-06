import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, Text, useTheme } from 'react-native-paper';

import { followOrganisation, unfollowOrganisation } from '../../api/alerts';
import { getCategories, getOrganisations } from '../../api/browse';
import ErrorBanner from '../../components/ErrorBanner';
import LoadingView from '../../components/LoadingView';
import ScreenHeader from '../../components/ScreenHeader';
import useLoad from '../../hooks/useLoad';
import useBottomInset from '../../utils/useBottomInset';
import { fonts } from '../../theme/theme';

// S2-10: Follow organisations, shown once after the first login (NOT-01).
// Organisations are grouped by category. Tap to follow or unfollow, then Continue or Skip.
// The app remembers on the phone that it was shown (the caller saves that when onDone runs).
async function loadAll() {
  const categories = await getCategories();
  const lists = await Promise.all(categories.map((c) => getOrganisations({ category: c.key })));
  return categories.map((c, i) => ({ ...c, organisations: lists[i] }));
}

export default function FollowOrganisationsScreen({ onDone }) {
  const bottomInset = useBottomInset();
  const theme = useTheme();
  const { data, error, loading, reload } = useLoad(loadAll, []);
  const [followed, setFollowed] = useState({}); // id -> true/false, what the person chose here
  const [problem, setProblem] = useState(null);

  const isOn = (o) => (followed[o.id] !== undefined ? followed[o.id] : Boolean(o.isFollowing));

  async function toggle(o) {
    const next = !isOn(o);
    setProblem(null);
    setFollowed((f) => ({ ...f, [o.id]: next }));
    try {
      if (next) await followOrganisation(o.id);
      else await unfollowOrganisation(o.id);
    } catch (e) {
      setFollowed((f) => ({ ...f, [o.id]: !next }));
      setProblem(e.message);
    }
  }

  return (
    <View style={[styles.flex, { backgroundColor: theme.colors.background }]}>
      <ScreenHeader title="Follow organisations" />
      {loading ? (
        <LoadingView message="Loading organisations" />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.intro}>Follow the societies, schools and departments you care about. We will tell you when they add a new event.</Text>
          <ErrorBanner message={error?.message || problem} onRetry={error ? reload : undefined} testID="follow-screen-error" />
          {(data || []).map((c) => (
            <View key={c.key}>
              <Text style={styles.heading}>{c.label}</Text>
              {c.organisations.map((o) => (
                <Button
                  key={o.id}
                  mode={isOn(o) ? 'contained-tonal' : 'outlined'}
                  icon={isOn(o) ? 'star' : 'star-outline'}
                  onPress={() => toggle(o)}
                  style={styles.org}
                  contentStyle={styles.orgContent}
                  testID={`follow-${o.id}`}
                >
                  {o.name}
                </Button>
              ))}
            </View>
          ))}
        </ScrollView>
      )}
      <View style={[styles.footer, { borderTopColor: theme.colors.outline, paddingBottom: 12 + bottomInset }]}>
        <Button onPress={onDone} testID="follow-skip">
          Skip
        </Button>
        <Button mode="contained" onPress={onDone} testID="follow-continue">
          Continue
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 16, paddingBottom: 24 },
  intro: { marginBottom: 12 },
  heading: { fontSize: 18, fontFamily: fonts.bold, marginTop: 12, marginBottom: 8 },
  org: { marginBottom: 8 },
  orgContent: { justifyContent: 'flex-start' },
  footer: { flexDirection: 'row', justifyContent: 'space-between', padding: 12, borderTopWidth: 1 },
});
