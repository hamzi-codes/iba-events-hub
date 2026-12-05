// Event categories (SB2-48, doc 6.14). One app-wide list of topics kept in
// settings.eventCategories as { key, name, isActive }. Not the same thing as the
// organisation category (society, school, department).

const Setting = require('../models/Setting');

const MAX_PER_EVENT = 3;
const MAX_ACTIVE = 20;

// Seed list (D35), all active
const SEED_CATEGORIES = [
  'Tech',
  'Business',
  'Career',
  'Academic',
  'Sports',
  'Cultural',
  'Social Impact',
  'Health and Wellbeing',
].map((name) => ({ key: slugify(name), name, isActive: true }));

// "Health and Wellbeing" -> "health-and-wellbeing", "Social Impact" -> "social-impact"
function slugify(name) {
  return String(name)
    .trim()
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// The active categories in the admin's order, as [{ key, name }].
// Read once per request and pass the result to serializeEvent. Never cache it
// across requests: on serverless each request may run on a different instance.
async function loadActiveCategories() {
  const setting = await Setting.findOne().select('eventCategories').lean();
  return ((setting && setting.eventCategories) || [])
    .filter((c) => c.isActive)
    .map((c) => ({ key: c.key, name: c.name }));
}

// Keys stored on an event -> [{ key, name }] in settings order, active only.
// A key that was removed later stays in the database but is dropped here.
function categoriesForEvent(keys, activeCategories) {
  const have = new Set(keys || []);
  return (activeCategories || []).filter((c) => have.has(c.key));
}

// Checks the value from a request body against the active list (doc 6.14).
// Returns { keys } or { error }. Pass onlyShape to skip nothing: drafts check the
// same two things, valid keys and the limit of 3.
function validateEventCategories(value, activeCategories) {
  if (!Array.isArray(value) || value.some((k) => typeof k !== 'string')) {
    return { error: 'Event categories must be a list.' };
  }
  if (value.length > MAX_PER_EVENT) return { error: 'Choose up to 3 categories.' };
  const active = new Set((activeCategories || []).map((c) => c.key));
  if (value.some((k) => !active.has(k))) {
    return { error: 'One of the chosen categories is no longer available.' };
  }
  if (new Set(value).size !== value.length) return { error: 'Each category can be chosen once.' };
  return { keys: [...value] };
}

// On edit: if the organiser did not change the categories they can see, keep the
// stored list as it is (hidden keys included). If they did change it, the new
// list replaces the old one.
function categoriesOnEdit(storedKeys, newKeys, activeCategories) {
  const active = new Set((activeCategories || []).map((c) => c.key));
  const visibleStored = (storedKeys || []).filter((k) => active.has(k));
  const same =
    visibleStored.length === newKeys.length && visibleStored.every((k) => newKeys.includes(k));
  return same ? storedKeys || [] : newKeys;
}

// PUT /admin/settings (doc 6.14). current: the stored list. incoming: the list the admin sent,
// items { key?, name, isActive }. Returns { categories } or { error }.
function mergeCategoryEdit(current, incoming) {
  if (!Array.isArray(incoming) || incoming.some((c) => !c || typeof c !== 'object' || Array.isArray(c))) {
    return { error: 'Send the categories as a list.' };
  }
  const existing = new Map((current || []).map((c) => [c.key, c]));
  const out = [];
  const usedKeys = new Set();
  const usedNames = new Set();

  for (const item of incoming) {
    const name = typeof item.name === 'string' ? item.name.trim() : '';
    if (name.length < 2 || name.length > 30) return { error: 'A category name needs 2 to 30 characters.' };
    if (item.isActive !== undefined && typeof item.isActive !== 'boolean') return { error: 'isActive must be true or false.' };
    const isActive = item.isActive === undefined ? true : item.isActive;
    if (usedNames.has(name.toLowerCase())) return { error: 'Two categories have the same name.' };
    usedNames.add(name.toLowerCase());

    let key = item.key;
    if (key !== undefined) {
      if (typeof key !== 'string' || !existing.has(key)) return { error: 'One of the categories has an unknown key.' };
    } else {
      // A new item. If a removed category already has this name, bring that one back.
      const same = (current || []).find((c) => c.name.toLowerCase() === name.toLowerCase());
      if (same) {
        if (same.isActive) return { error: 'A category with this name already exists.' };
        key = same.key;
      } else {
        const base = slugify(name) || 'category';
        key = base;
        for (let n = 2; existing.has(key) || usedKeys.has(key); n += 1) key = `${base}-${n}`;
      }
    }
    if (usedKeys.has(key)) return { error: 'A category was sent twice.' };
    usedKeys.add(key);
    out.push({ key, name, isActive });
  }

  // Every saved key must come back, so a category cannot disappear by mistake.
  if ((current || []).some((c) => !usedKeys.has(c.key))) {
    return { error: 'Send every saved category back. Use isActive false to remove one.' };
  }
  // Same name as another saved category (a rename onto an existing name) is caught above.
  if (out.filter((c) => c.isActive).length > MAX_ACTIVE) return { error: `At most ${MAX_ACTIVE} categories can be active.` };
  return { categories: out };
}

module.exports = {
  mergeCategoryEdit,
  MAX_PER_EVENT,
  MAX_ACTIVE,
  SEED_CATEGORIES,
  slugify,
  loadActiveCategories,
  categoriesForEvent,
  validateEventCategories,
  categoriesOnEdit,
};
