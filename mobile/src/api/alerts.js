import { mockEnabled } from '../config';
import client from './client';
import * as mock from './mock/mockAlerts';

// Notification and follow endpoints (Sprint 2 doc 7.6). Mocks answer from mockAlerts.js.

const useMock = () => mockEnabled('alerts');

// GET /notifications?unread=true -> { unreadCount, items: [{ id, type, title, body, eventId, readAt, createdAt }] }
export async function getNotifications({ unread = false } = {}) {
  if (useMock()) return mock.getNotifications({ unread });
  const { data } = await client.get('/notifications', { params: unread ? { unread: true } : undefined });
  return data;
}

// POST /notifications/:id/read
export async function markNotificationRead(id) {
  if (useMock()) return mock.markRead(id);
  const { data } = await client.post(`/notifications/${id}/read`);
  return data;
}

// POST /notifications/read-all
export async function markAllNotificationsRead() {
  if (useMock()) return mock.markAllRead();
  const { data } = await client.post('/notifications/read-all');
  return data;
}

// PUT /organisations/:id/follow -> { isFollowing: true }
export async function followOrganisation(id) {
  if (useMock()) return mock.follow(id);
  const { data } = await client.put(`/organisations/${id}/follow`);
  return data;
}

// DELETE /organisations/:id/follow -> { isFollowing: false }
export async function unfollowOrganisation(id) {
  if (useMock()) return mock.unfollow(id);
  const { data } = await client.delete(`/organisations/${id}/follow`);
  return data;
}

// GET /my/follows -> [{ organisationId, name, category }]
export async function getMyFollows() {
  if (useMock()) return mock.getMyFollows();
  const { data } = await client.get('/my/follows');
  return Array.isArray(data) ? data : data.follows || [];
}
