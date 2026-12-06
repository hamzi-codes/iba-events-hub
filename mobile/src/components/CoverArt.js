import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Rect, Stop, Path } from 'react-native-svg';

// Cover art for events and banners: simple shapes on a gradient, one design per kind of event
// (our own artwork, no photos). The kind comes from the event's first category.
const GRADIENTS = {
  tech: ['#0E2A63', '#2F6BE0'],
  career: ['#F5A623', '#F08A24'],
  sports: ['#0B7A6B', '#19B8A2'],
  arts: ['#1B4FB8', '#7A9BF2'],
};

const KIND_BY_CATEGORY = {
  tech: 'tech',
  academic: 'tech',
  business: 'career',
  career: 'career',
  sports: 'sports',
  'health-and-wellbeing': 'sports',
  cultural: 'arts',
  'social-impact': 'arts',
};

export function coverKind(categories) {
  const first = (categories || [])[0];
  return KIND_BY_CATEGORY[first?.key] || 'arts';
}

export function coverColors(kind) {
  return GRADIENTS[kind] || GRADIENTS.arts;
}

const NODES = [[60, 60], [150, 110], [240, 50], [330, 120], [280, 200], [130, 190], [60, 170]];
const LINKS = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 1], [5, 6], [6, 1]];

export default function CoverArt({ kind = 'arts', style, radius = 0 }) {
  const [from, to] = coverColors(kind);
  const id = `cover-${kind}`;
  return (
    <View style={[{ overflow: 'hidden', borderRadius: radius }, style]} accessibilityElementsHidden importantForAccessibility="no">
      <Svg width="100%" height="100%" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={from} />
            <Stop offset="1" stopColor={to} />
          </LinearGradient>
        </Defs>
        <Rect width="400" height="240" fill={`url(#${id})`} />
        {kind === 'tech' && (
          <>
            {LINKS.map(([a, b]) => (
              <Line key={`${a}-${b}`} x1={NODES[a][0]} y1={NODES[a][1]} x2={NODES[b][0]} y2={NODES[b][1]} stroke="#fff" strokeOpacity="0.28" strokeWidth="2" />
            ))}
            {NODES.map(([x, y], i) => (
              <Circle key={i} cx={x} cy={y} r={i === 2 ? 12 : 9} fill={i === 2 ? '#F5A623' : '#fff'} fillOpacity={i === 2 ? 1 : 0.55} />
            ))}
          </>
        )}
        {kind === 'career' && (
          <>
            {[0, 1, 2, 3, 4].map((i) => (
              <Rect key={i} x={50 + i * 60} y={190 - (i + 1) * 30} width="46" height={(i + 1) * 30 + 20} rx="8" fill="#fff" fillOpacity={0.18 + i * 0.07} />
            ))}
            <Circle cx="318" cy="52" r="20" fill="#0E2A63" fillOpacity="0.85" />
          </>
        )}
        {kind === 'sports' && (
          <>
            {[150, 105, 60].map((r, i) => (
              <Circle key={r} cx="300" cy="150" r={r} fill="none" stroke="#fff" strokeOpacity={0.18 + i * 0.1} strokeWidth="3" />
            ))}
            <Circle cx="110" cy="80" r="26" fill="#F5A623" />
            <Path d="M92 70c12 6 24 6 36 0M92 90c12-6 24-6 36 0" stroke="#fff" strokeOpacity="0.8" strokeWidth="3" fill="none" />
          </>
        )}
        {kind === 'arts' && (
          <>
            <Circle cx="120" cy="120" r="78" fill="#fff" fillOpacity="0.16" />
            <Circle cx="230" cy="100" r="62" fill="#F5A623" fillOpacity="0.85" />
            <Circle cx="300" cy="170" r="70" fill="#0E2A63" fillOpacity="0.35" />
          </>
        )}
      </Svg>
    </View>
  );
}
