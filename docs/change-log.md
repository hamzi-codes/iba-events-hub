# Change log after Sprint 2 merge

Changes made after the Sprint 2 PRs (#22 to #47) were merged, found while checking the backend, Postman and Expo Go. Use this when the final documents are updated.

| Date | PR | Change | Documents to update |
| --- | --- | --- | --- |
| 5 Dec 2026 | #48 | Postman check for "Registration not required" search fixed. It wrongly expected zero results. | Test document: Postman results |
| 5 Dec 2026 | #49 | Seed option `--demo-data` adds a lived-in dataset (events, registrations, certificates, notifications, email log) so the app is not empty. | Test document: test data and how to seed |
| 6 Dec 2026 | #50 | The follow-organisations screen is shown only to accounts with the Browse tab. | SRS S2-10, deviations |
| 6 Dec 2026 | #51 | Bottom buttons keep clear of the phone navigation bar (new `useBottomInset`). | Test document: device checks |
| 6 Dec 2026 | #52 | Failed demo emails keep a stored body, so Admin > Delivery failures > Retry works. Certificate emails still cannot be resent (by design). | Test document only |
| 6 Dec 2026 | #53 | Register, favourites, reminders, Add to calendar and My registrations are student accounts only. Server returns 403 FORBIDDEN to organiser, approver and admin accounts. New Postman folder 8. | SRS FR-REG, FR-ENG, role table; deviations; Postman results |
| 6 Dec 2026 | New look 1 | Look only: new colour palette (navy, blue, amber, teal for success), Poppins and Inter fonts, our own logo mark, branded loading screen, new app icon and splash, tab bar and status pill restyle. No screen, role or API change. Revert point before the new look: commit c8c89ff (merge of #53). | Wireframes v1.2 (look note), manual screenshots, deviations (BR-05 logo is our own mark) |
| 6 Dec 2026 | New look 2 | Look only: shared components restyled (event card with category colour stripe, category chips, empty state, banners, form fields, segment tabs). New `CoverArt` component with four category designs (Tech, Career, Sports, Arts). | Wireframes v1.2 (look note), manual screenshots |
| 6 Dec 2026 | New look 3 | Look only: Home, Event details, Calendar and Search restyled. Event details shows cover art in place of the grey image box, and the Register button is amber. The sample screens had a greeting, a "Happening this week" strip and a seats progress bar that are not in the wireframes: not built. | Wireframes v1.2 (look note), manual screenshots |
| 6 Dec 2026 | New look 4 | Look only: Alerts, My events, organisation lists, organiser, approver and admin screens, filter chips, form boxes and status pills use the new colours, rounder corners and initials tiles. No screen, role or API change. | Wireframes v1.2 (look note), manual screenshots |
| 6 Dec 2026 | New look 5 | Look only: the certificate PDF has a new design (frame, our logo mark, large name, seal, signature line). Same text, same data, same download. | Manual and test document: certificate screenshot |
| 6 Dec 2026 | New look 6 | Home greeting and avatar, "Happening this week" row (uses the existing event search, students only) and a seats bar on event cards and Event details. Wireframe additions, no API change. | Wireframes v1.2, deviations, test document (Home checks) |
| 6 Dec 2026 | Remove Home bell | The bell on Home is removed; the Alerts tab keeps the unread count. | Wireframes v1.2 (Home), SRS S2-09, test document (Home checks) |
| 6 Dec 2026 | pdfkit 0.20.2 | The live API crashed on start on Vercel (ERR_REQUIRE_ESM from pdfkit 0.21, which needs fontkit 3, an ES module). Moved pdfkit back to 0.20.2, which uses fontkit 2 (works with require). Same certificate output. | Test document: deployment notes |
| 6 Dec 2026 | App links for the team | A web version of the app (hosted on Vercel, opens in any phone or computer browser, can be added to the home screen) and an Android install file (APK, built with EAS). Merges to main update the web version by themselves, and installed Android phones get app code updates over the air (GitHub Action `mobile-update`). Links are in `mobile/README.md`. On the web version the login stays in browser storage after a reload, and Open certificate opens the PDF in a new tab. | Test document: deployment notes, user manual (how to install) |

Open questions: keep or remove the `multi.organiser.test` account (one organiser linked to two organisations, not in the SRS); rename or merge the extra Trello list "Sprint 1 Done".
