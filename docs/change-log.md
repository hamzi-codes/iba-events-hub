# Change log after Sprint 2 merge

Changes made after the Sprint 2 PRs (#22 to #47) were merged, found while checking the backend, Postman and Expo Go. Use this when the final documents are updated.

| Date | PR | Change | Documents to update |
| --- | --- | --- | --- |
| 5 Dec 2026 | #48 | Postman check for "Registration not required" search fixed. It wrongly expected zero results. | Test document: Postman results |
| 5 Dec 2026 | #49 | Seed option `--demo-data` adds a lived-in dataset (events, registrations, certificates, notifications, email log) so the app is not empty. | Test document: test data and how to seed |
| 6 Dec 2026 | #50 | The follow-organisations screen is shown only to accounts with the Browse tab. | SRS S2-10, deviations |
| 6 Dec 2026 | #51 | Bottom buttons keep clear of the phone navigation bar (new `useBottomInset`). | Test document: device checks |
| 6 Dec 2026 | #52 | Failed demo emails keep a stored body, so Admin > Delivery failures > Retry works. Certificate emails still cannot be resent (by design). | Test document only |
| 6 Dec 2026 | this PR | Register, favourites, reminders, Add to calendar and My registrations are student accounts only. Server returns 403 FORBIDDEN to organiser, approver and admin accounts. New Postman folder 8. | SRS FR-REG, FR-ENG, role table; deviations; Postman results |

Open questions: keep or remove the `multi.organiser.test` account (one organiser linked to two organisations, not in the SRS); rename or merge the extra Trello list "Sprint 1 Done".
