# IBA Events Hub: mobile app (Team 08, Sprints 1 and 2)

React Native with Expo (JavaScript). Built from the Sprint 1 Master Document, Sections 5.1, 6 and 7.

## Run it

```
npm install
cp .env.example .env      # then edit the values
npx expo start            # scan the QR code with Expo Go
```

Use `npx expo start --tunnel` if campus Wi-Fi blocks the phone from reaching the laptop.

## Team links

- Web version (any phone or computer browser; on a phone use Share, then Add to Home Screen): https://iba-events-hub-app.vercel.app
- Android install file (APK, has everything including reminders, calendar and certificate): https://expo.dev/accounts/teamexpolinc/projects/iba-events-hub/builds/7487648d-44cd-47a8-9042-e677637d2d10
- Live API: https://iba-events-hub-api.vercel.app/api/v1 (health check at `/health`)
- Test accounts use the password `Test@1234`, for example `student.test@iba.edu.pk` and `admin.test@iba.edu.pk`.

## Web version and Android install file

- Web: `npm run build:web` writes `dist/` (static files). Vercel builds it from the `mobile` folder (see `vercel.json`). On a phone, open the link and use "Add to Home Screen".
- Android: `npx eas-cli build --platform android --profile preview` gives an install link (APK). After that, merges to `main` reach installed phones over the air (`.github/workflows/mobile-update.yml`, needs the `EXPO_TOKEN` secret). A new native package needs a new build.
- `app.config.js` has `EAS_PROJECT_ID`, filled in from `npx eas-cli init`.

## Environment (`.env`, never committed)

| Variable | Meaning |
| --- | --- |
| `EXPO_PUBLIC_API_URL` | API base URL, e.g. `https://our-api.onrender.com/api/v1` |
| `EXPO_PUBLIC_USE_MOCKS` | `true` uses sample data from `src/api/mock/`. Must be `false` at submission. |

To switch one area to the real API while the rest stays on mocks, set its entry in
`MOCK_OVERRIDES` in `src/config.js` to `false`.

## Mock accounts

Password for all: `Test@1234`. See the comment at the top of `src/api/mock/mockAuth.js`
for the full list and the error-state accounts. Verify code: `123456`.

## Structure

```
src/
  api/          client.js (axios), auth.js, ApiError.js, tokenStorage.js, mock/
  context/      AuthContext.js
  navigation/   RootNavigator, AuthStack, StudentTabs, OrganiserTabs, ApproverTabs, AdminTabs, MultiRoleTabs
  screens/      auth, student, organiser, approver, admin
  components/   FormField, ErrorBanner, LoadingView, AuthLayout, PlaceholderScreen
  utils/        dates.js (Pakistan time), validators.js
  theme/        theme.js
```

## Sprint 2 additions

- **Student:** Register and cancel (button states from the doc 8.3 table), My events (Registrations, Favourites, Certificates), calendar view and search with event category filters, Category events, follow organisations, Alerts tab with a badge, heart, Remind me (local notifications), Add to calendar.
- **Organiser:** registrations list, attendance sheet with certificates, category picker, drafts, edit details of an approved event, duplicate an event.
- **Everyone:** forgot and reset password, full Profile (name, change password, notification switches), "No internet" banner with a saved copy of the main lists.
- **Admin:** Delivery failures, Notification wording, Configuration (accepted domains, event types, event categories).

Each area has its own switch in `MOCK_OVERRIDES` (`src/config.js`): `registrations`, `alerts`, `discover`, `engagement`, `attendance` are new. Mock demo data: the Kaggle Night event (DSS) has attendance on and two registered students; the password reset code is `123456`.

Extra packages added in Sprint 2: `expo-notifications`, `expo-calendar`, `expo-file-system`, `expo-sharing`, `@react-native-async-storage/async-storage`. Notifications, the calendar, PDF download and the saved copy need a real phone (Expo Go), not the web preview.

The saved copy is in `src/utils/offlineCache.js` and is deleted on log out. Reminder scheduling is in `src/utils/reminders.js`.
