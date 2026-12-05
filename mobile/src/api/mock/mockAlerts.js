import { ApiError } from '../ApiError';
import { getCurrentUser } from './mockAuth';
import { ORG_LIST, findOrg, follows, isFollowing, notifications } from './mockData';
import { delay } from './mockUtils';

// Mock versions of the follow and notification endpoints (Sprint 2 doc 7.6).

const notFound = (what) => new ApiError({ status: 404, code: 'NOT_FOUND', message: `We could not find that ${what}.` });

const mine = (user) => notifications.filter((n) => n.userId === user.id);
const shape = ({ id, type, title, body, eventId, readAt, createdAt }) => ({ id, type, title, body, eventId, readAt, createdAt });

// GET /notifications?unread=true -> { unreadCount, items } newest first, at most 50
export async function getNotifications({ unread = false } = {}) {
  await delay(250);
  const user = await getCurrentUser();
  const all = mine(user).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const items = (unread ? all.filter((n) => !n.readAt) : all).slice(0, 50).map(shape);
  return { unreadCount: all.filter((n) => !n.readAt).length, items };
}

// POST /notifications/:id/read
export async function markRead(id) {
  await delay(150);
  const user = await getCurrentUser();
  const n = mine(user).find((item) => item.id === id);
  if (!n) throw notFound('notification');
  if (!n.readAt) n.readAt = new Date().toISOString();
  return shape(n);
}

// POST /notifications/read-all
export async function markAllRead() {
  await delay(150);
  const user = await getCurrentUser();
  mine(user).forEach((n) => {
    if (!n.readAt) n.readAt = new Date().toISOString();
  });
  return { unreadCount: 0 };
}

// PUT /organisations/:id/follow
export async function follow(id) {
  await delay(150);
  const user = await getCurrentUser();
  const org = findOrg(id);
  if (!org || !org.isActive) throw notFound('organisation');
  follows.add(`${user.id}|${id}`);
  return { isFollowing: true };
}

// DELETE /organisations/:id/follow
export async function unfollow(id) {
  await delay(150);
  const user = await getCurrentUser();
  if (!findOrg(id)) throw notFound('organisation');
  follows.delete(`${user.id}|${id}`);
  return { isFollowing: false };
}

// GET /my/follows -> [{ organisationId, name, category }]
export async function getMyFollows() {
  await delay(200);
  const user = await getCurrentUser();
  return ORG_LIST.filter((o) => isFollowing(user.id, o.id))
    .map((o) => ({ organisationId: o.id, name: o.name, category: o.category }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
