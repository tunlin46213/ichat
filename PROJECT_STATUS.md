# iChat — Project Status & Handoff

> **Session အသစ်စတိုင်း ဒီဖိုင်ကို အရင်ဖတ်ပါ။** လက်ရှိအခြေအနေ၊ account/URL တွေ၊ build/update workflow တွေနဲ့ ကျန်တဲ့အလုပ်တွေ ဒီမှာ ရှိပါတယ်။
> ပြီးသွားတဲ့ အလုပ်တွေရဲ့ အသေးစိတ် မှတ်တမ်း → [docs/history.md](docs/history.md)
> Last updated: **2026-11-29** · App **Build 13** (runtime `1.0.0`, code ready — `eas update` မပို့ရသေး) · native builds `b9bc94e` (2026-11-29, expo-battery ပါ)

---

## 1. Project အကျဉ်း

- **ဘာလဲ:** 1:1 chat app — စာ၊ ပုံ၊ voice message၊ voice/video call၊ Stories၊ Moments
- **သုံးသူ:** လူ **၃ ယောက်** — iPhone (sideload) + Android (APK)
- **Developer:** **Windows 11** (ယခင် Arch Linux)၊ VS Code၊ Claude Code — iPhone sideload ကို **Impactor**
- **Budget:** **$0** — Apple Developer ($99) မဝယ်၊ Firebase Blaze မသုံး
- **Repo:** https://github.com/tunlin46213/ichat (branch `main`) · local `E:\Depolyment\ios\ichat` (Linux ကနေ copy ကူးရင် `node_modules` ပျက် → `npm ci`)
- **User setup guide (Burmese):** [SETUP.md](SETUP.md)
- **User နဲ့ မြန်မာလို ပြောပါ။** Code / comments / commits = English

## 2. ရွေးထားတဲ့ လမ်းကြောင်း (အခမဲ့)

| လိုအပ်ချက် | သုံးထားတာ | ဘာကြောင့် |
|---|---|---|
| Backend | Firebase **Spark** (Auth + Firestore) | အခမဲ့ |
| ပုံ / voice | **Firestore ထဲ base64** (`chats/{id}/media`, `storyMedia`, `momentMedia`) | Storage က Blaze လို |
| Push / call token / cron | **Cloudflare Worker** (`worker/`) | Cloud Functions က Blaze လို |
| iPhone app | **GitHub Actions** (macOS) unsigned `.ipa` → **Impactor + free Apple ID** | Mac / $99 မရှိ |
| iPhone lock-screen alerts | **Bark** app (free) ← worker | free Apple ID မှာ push မရ |
| Android app | GitHub Actions `.apk` (debug key, update in place) + **FCM** push | Android က free |
| App update | **EAS Update** (online, JS only) | build/reinstall မလို |
| Voice / video call | **Stream Video** (free tier) | |
| Web | `npx expo start --web` (admin dashboard `/admin`) — Hosting မ deploy ရသေး | |

**Free Apple ID ကန့်သတ်ချက်:** ၇ ရက်တစ်ခါ Impactor နဲ့ refresh၊ VoIP/push မရ (alert = Bark)။

## 3. Tech stack

- Expo **SDK 58.1**, React Native 0.88, React 19.3, TypeScript, **React Compiler on**
- expo-router (typed routes, `src/app/`), NativeTabs (iOS) / headless tabs (web), Stack.Protected guards
- Firebase JS SDK 13.4 (AsyncStorage auth, Firestore **long polling**)
- `@stream-io/video-react-native-sdk` 1.47 (lazy; Expo Go / web မှာ မ load); Android ringing = `@stream-io/react-native-callingx` + `@react-native-firebase/*` (**iOS မှာ link မလုပ်**)
- expo-updates, expo-blur, expo-image, expo-audio, expo-image-picker/manipulator, expo-media-library, expo-location, expo-notifications, expo-speech-recognition, reanimated 4, gesture-handler 3
- Worker: Cloudflare Workers + wrangler 4 (cron `*/15 * * * *`)

## 4. Services / Accounts / IDs

| Service | ID / URL | မှတ်ချက် |
|---|---|---|
| Firebase | `ichat-2a37f` (Spark, asia-southeast1) | [console](https://console.firebase.google.com/project/ichat-2a37f) |
| Firestore rules | [rules console](https://console.firebase.google.com/project/ichat-2a37f/firestore/rules) | [firestore.rules](firestore.rules) paste → Publish (2026-11-28 publish ပြီး) |
| Cloudflare Worker | `https://ichat-push.ichat-push-worker.workers.dev` | name `ichat-push`, account **layoungaway41@gmail.com**, KV `BARK` |
| Expo (EAS Update) | account **tunlin4621**, project `@tunlin4621/ichat` `95256ccb-3d53-412f-a563-b3aaef1f2aa6` | channel/branch `production` |
| GitHub Actions | https://github.com/tunlin46213/ichat/actions | `iOS sideload build`, `Android APK build` |
| Stream | API key `uc5wwkmp728q` (public) | dashboard.getstream.io |
| Admin | Firestore `config/admins.uids` = Tun Lin `JpKrb9IzyfQC8U950RWJBs16b1s2` | console ကပဲ ပြင် |
| Bundle / package | `com.tunlin.ichat` | |

**Secrets (ဘယ်ဖိုင်ထဲမှ မထည့်ရ — Worker secret ပဲ):** `STREAM_API_SECRET` (2026-11-28 rotate ပြီး), `FIREBASE_SERVICE_ACCOUNT`။ Service-account key ဖိုင် Downloads ကနေ ဖျက်ပြီး။ Rotate: `cd worker && npx wrangler secret put NAME` (value ကို terminal ထဲမှာပဲ)။

## 5. Build / Update / Deploy

### Online update (EAS Update) — JS ပြောင်းရင် ဒါပဲ
1. **`src/constants/changelog.json` ထိပ်ဆုံးမှာ entry အသစ်** — `build` +1, `title`, `items[{icon, color, text}]` (icon = `components/icon.web.tsx` မှာ map ရှိတဲ့ SF Symbol; emoji မသုံး)
2. `git push` → `npx eas-cli update --channel production --environment production --message "Build N: ..."` (iOS + Android တစ်ခါတည်း; Claude မှာ ပို့ခွင့်မရှိ — user run)
3. ≤15 မိနစ်အတွင်း worker cron က version ဟောင်းဖုန်းတွေဆီ **"iChat Build N is available"** (iPhone = Bark `ichat://chats?update=1`, Android = FCM `data.update`)
4. ဖုန်း: notification / Settings → APP → Check for Updates → **"Build N is ready"** card (အဲဒီ version notes တစ်ခုတည်း) → **Install Update** / Not Now → install ပြီး "What's New in Build N"
- `runtimeVersion {policy: appVersion}` = `version` `1.0.0`; `app.config.js` က `extra.build` + `extra.changelog` ကို update ထဲ ထည့် (download မလုပ်ခင် notes ဖတ်ရ)
- `updates.checkAutomatically` = **NEVER** (native setting — build `e041568` ဖုန်းတွေက launch တိုင်း အလိုလို download ဆဲ; build အသစ် install ပြီးမှ ရပ်)
- **Native ပြောင်းရင်** (native package၊ permission၊ icon၊ plugin): `app.json` `version` bump (1.0.0 → 1.1.0) + iOS/Android build အသစ် + worker `wrangler.toml` `UPDATE_RUNTIMES` ထဲ version အသစ်ထည့် + admin dashboard "Require this build"
- EAS Build ("Create build") မသုံး

### Native builds (native ပြောင်းမှ / တစ်ခါတစ်ရံ)
- **iPhone:** [ios-sideload.yml](https://github.com/tunlin46213/ichat/actions/workflows/ios-sideload.yml) → Run workflow (~18 min) → artifact `iChat-ipa` → unzip → **Impactor** (ဖုန်း USB အရင်ချိတ်ပြီးမှ Impactor ဖွင့်) → install (data မပျောက်)။ `SIDELOAD=1` က push entitlement / RNFB / callingx ဖယ်
- **Android:** [android-apk.yml](https://github.com/tunlin46213/ichat/actions/workflows/android-apk.yml) → artifact `iChat-apk` → Telegram/Drive နဲ့ ပို့ → install (signing key တူ — update in place)
- **Releases (one-tap update):** workflow တိုင်း GitHub Release ထုတ် — Android `android-b<run>` (latest → **Obtainium** က update ပြ), iPhone `ios-b<run>` (pre-release) + `ios-source/source.json` (**SideStore** source)။ `NATIVE_BUILD=run_number` → iOS CFBundleVersion / Android versionCode (`version` 1.0.0 မပြောင်း)။ Platform တစ်ခုစီ နောက်ဆုံး ၃ ခုပဲ ထား။ Setup → [SETUP.md](SETUP.md) "ဖုန်းပေါ်ကနေ ခလုတ်တစ်ချက်နဲ့ Update"
- Workflow ဖိုင်: Windows စက်က git credential နဲ့ push ရ (2026-11-29 `34b5c7f` Node 24 actions); Actions dispatch ကိုတော့ Claude မလုပ်နိုင် (user က Run workflow နှိပ်)

### Cloudflare Worker
```
cd E:\Depolyment\ios\ichat\worker; npx tsc --noEmit; npx wrangler deploy
```
Endpoints (Firebase ID token လို): `/notify`, `/stream-token`, `/bark*`, `/story-posted`, `/moment-activity`, `/admin/*`။ Cron: update alerts (15 min) + expired stories (hourly)

### Local dev
```
cd E:\Depolyment\ios\ichat; npx expo start --web --port 8081     # CI=1 မထည့်ရ (reload ပိတ်သွား)
```
Admin dashboard = `localhost:8081/admin`

## 6. စစ်ရမယ့် command တွေ (done မပြောခင်)
```
npx tsc --noEmit && npx expo lint
npx expo export --platform ios --platform android --platform web --output-dir <scratchpad>/export
npx expo-doctor
cd worker && npx tsc --noEmit && npx wrangler deploy --dry-run --outdir <scratchpad>/w
```
- Rules ပြောင်းရင် emulator နဲ့ စမ်း: `npx -y firebase-tools@15.35.0 emulators:exec --only firestore --project demo-ichat "node test.mjs"` (`connectFirestoreEmulator(..., { mockUserToken })`; test ဖိုင်ကို repo root မှာ ယာယီထား၊ ပြီးရင် ဖျက်)
- Package ထည့်ရင် **`npx expo install`**; ပြီးရင် `package.json` scripts (`android`/`ios`) ကို `expo run:*` ပြောင်းသွားရင် ပြန်ပြင်
- Expo API ကို memory နဲ့ မရေး — `node_modules/.../*.d.ts` ဒါမှမဟုတ် docs.expo.dev v58

## 7. Repo structure

```
src/app/
  _layout.tsx               root Stack (Protected), providers, notification tap routing, SignedInOverlays (banner, What's New, update notifier)
  (tabs)/chats/             chat list (stories row, filters, swipe actions, ?update=1)
  (tabs)/moments/           Moments feed
  (tabs)/settings/          index (search, profile card, sections), edit-profile, account, appearance, storage,
                            notifications (Bark), quiet-hours (Alert Options), starred, blocked, story-archive,
                            safety (Safe Arrival + Share Low Battery)
  chat/[id].tsx             chat screen
  moment/new.tsx, moment/[id].tsx    compose (draft) / post + threaded comments
  story/new.tsx, story/[uid].tsx     stories
  us/[id].tsx               "You & them" chat stats (cached per chat, lib/us-stats.ts)
  user/[id].tsx             profile (stats, Message, tabs Moments|Photos|Voice|Links, ••• menu)
  users.tsx                 New Chat / Forward to / Send moment to
  admin.tsx                 web admin dashboard
src/components/             chat/*, moments/*, settings/ui.tsx, profile/shared-media, popover-menu, toast (bottom),
                            whats-new (ReleaseNotesSheet), update-sheet (useAppUpdate, UpdateNotifier)
src/constants/changelog.json + changelog.ts     release notes (build numbers)
src/lib/                    chat, media, moments, stories, outbox, voice-queue, app-updates, storage-usage, nav (goBack), notify …
worker/src/index.ts         push (Bark/FCM), Stream token, admin, crons
plugins/                    with-firebase-manifest-fix.js (Android manifest merge)
docs/history.md             finished work log
```

## 8. Firestore data model

```
config/app                  pushWorkerUrl, minBuildTime, updateMessage, androidStreamRinging
config/admins               uids[] (console only) · config/invites  enabled, emails[]
users/{uid}                 name, nameLower, bio? (≤100), avatarUrl, lastSeen, inApp, apps{ios|android|web: {build, buildTime, at}},
                            battery{level, charging, at}|null (≤20% only, written with the heartbeat), mood{emoji, text, at}|null (24h)
users/{uid}/private/push    androidTokens[], fcmTokens[], tokens[], quiet{on,start,end,calls,offset}, mutedStories[], storyAlerts
users/{uid}/private/starred items{…}
users/{uid}/storyArchive/{id}
blocks/{uid}                blocked[]
reports/{id}                reporterId, reportedUserId, reason, chatId, messageId (moment → "moment:{id}"), messageText
chats/{a_b}                 members[2], names, lastMessage, unread, lastRead, deliveredAt, typing, activity, pinned, pinnedAt,
                            archivedAt, hiddenAt, live, countdowns, scheduled, nudges{uid: ts} ("Thinking of you"),
                            lists{id: {title, emoji, by, at, items{id: {text, by, at, doneBy?, doneAt?}}}} (Shared Lists)
chats/{id}/messages/{id}    type text|image|audio|call|location, text, … , forwarded, moment{id,authorId,authorName,text,photoId,thumb,photoCount}
chats/{id}/media/{id}       data (base64), mime, senderId, size, createdAt
stories/{id} + storyMedia/{id}
moments/{id}                authorId, text?, photos[{id,width,height,thumb,size}], likes{uid:ts}, commentCount, createdAt,
                            visibleTo ['*'] | [author, ...uids] (မရှိ = public; feed = query ၃ ခု public/shared/mine ပေါင်း)
moments/{id}/comments/{id}  authorId, text, replyTo{id,authorId,name}?, mentions[]?, likes{uid:ts}?, createdAt
momentMedia/{photoId}       ownerId, data (base64 1080px), mime, visibleTo (moment နဲ့ တူ)
```
KV `BARK`: `bark:{uid}`, `story-alerted:*`, `moment-like:*`, `update-announced:{platform}:{runtime}`

## 9. လက်ရှိ feature အကျဉ်း ✅

Chat (reply/edit/unsend/react/forward/pin/star/search/schedule/countdown/live location/drafts/outbox/effects/smart replies) ·
photos & voice (playlist, transcription) · calls (Stream; **iPhone ↔ ဖုန်း အလုပ်လုပ်ပြီး 2026-11-28**) · Stories (reactions, archive, alerts, mute) ·
Moments (mosaic, likes, threaded comments, @mentions, share to chat, drafts, On this day, filters, report) · profiles (bio, stats, tabs) ·
Settings (search, Edit Profile, Account & Data, live values, storage incl. moments) · Bark / FCM alerts, quiet hours, grouping ·
Build 11: Thinking of You (nudge) · You & them stats · Safe Arrival (foreground, home on device) · low battery status ·
Build 13: Mood status · Shared Lists (chat doc, field-path writes) · Memory Lane on chat list + shuffle on You & them ·
admin dashboard · remote config · EAS Update with release notes + update notifications · invite-only · block/report

## 10. ကျန်သေးတာ ⏳

- [ ] **Build 13 ပို့ရန်** — "push" → `eas update --message "Build 13: Little things, shared"`။ Rules / worker / native ပြောင်းစရာ မလို

- [ ] **Build 12 (moment audience)** — အစဉ်: push → `eas update` → ဖုန်းအားလုံး Build 12 ယူပြီးမှ **firestore.rules ကို console မှာ Publish** (app အသစ်က rules ဟောင်း/အသစ် နှစ်မျိုးလုံးနဲ့ ရ; app ဟောင်းက rules အသစ်နဲ့ Moments feed error)။ Rules publish မလုပ်မချင်း private moment ကို technically ဖတ်လို့ရနေဆဲ။ Moment ဟောင်းတွေကို author ဖုန်း (Build 12) က `visibleTo ['*']` backfill (rules အသစ် publish ပြီးမှ ရ); publish မတိုင်ခင် `legacy` query က ဟောင်းတွေကို ဆက်ပြ၊ publish ပြီးရင် legacy query က permission error နဲ့ ငြိမ်သွား

- [ ] **Build 11 ပို့ရန်** (code push ပြီး `df73d11`): ① `npx wrangler logout` → `npx wrangler login` (**layoungaway41** account — ဒီစက်က account ဟောင်း `ac2a10ad…` နဲ့ login ဖြစ်နေလို့ KV `BARK` not found) → `npx wrangler deploy` ② `eas update`
- [ ] Battery status (`expo-battery`) က **native build အသစ်** မှ အလုပ်လုပ် — `requireOptionalNativeModule` နဲ့ guard ထားလို့ `version` 1.0.0 မပြောင်းဘဲ OTA ဆက်ရ (ဖုန်းဟောင်းမှာ Settings → Safety မှာ "Needs the newest iChat install" ပြ)
- [ ] Safe Arrival က foreground only (app ဖွင့်မှ စစ်) — background geofence လိုချင်ရင် `expo-task-manager` + background location (native build) နောက်မှ

- [ ] **Native build အသစ် (iOS + Android)** — code ပြင်စရာ မလို၊ Run workflow ပဲ: `checkAutomatically NEVER` သက်ရောက်အောင် (app ဖွင့်တိုင်း အလိုလို update မဆွဲတော့) + embedded bundle နောက်ဆုံး build. `version` 1.0.0 မပြောင်းလို့ OTA ဆက်ရ
- [ ] **Android full-screen incoming call** — မစမ်းရသေး: Stream dashboard → Push → Firebase provider name `firebase` (service account JSON) → Firestore `config/app.androidStreamRinging = true` → Android ↔ ဖုန်း ခေါ်စမ်း
- [ ] Feature မလုပ်ရသေး: **Face ID / Passcode app lock** (native → build လို)၊ **မြန်မာဘာသာ UI**၊ **chat list long-press preview** (group chat — user က မထည့်ဖို့ ဆုံးဖြတ်)
- [ ] (optional) Web/PWA deploy (`firebase login` → `npm run deploy:web`)၊ web push VAPID key
- [ ] (optional) "push" ဆိုရင် Claude ကပဲ `eas update` ပို့နိုင်အောင် Claude Code permission ပေးရန်
- 🔁 iPhone တွေကို **၇ ရက်တစ်ခါ** Impactor refresh

## 11. Gotchas

- App ဖွင့်ရင် Firebase Auth reload (RN timeout 60s) → ၃s ကျော်ရင် `ConnectingScreen`
- Firestore RN → `experimentalForceLongPolling` (`lib/firebase.ts`)
- React Compiler lint: reanimated shared values `.set()/.get()`; effect ထဲ sync setState မလုပ် (ref ကို render ထဲ မရေး)
- Typed routes: `'/chats' as Href` cast
- Stream SDK top-level import → Expo Go crash → lazy `require()`
- Gesture hook config ထဲ object spread မသုံး (worklets plugin bundle fail)
- Overlay / screen အသစ်ပွင့်ရင် အောက်က TextInput က focus မလွှတ် → keyboard ကျန် → overlay မှာ `useDismissKeyboard`, input ရှိတဲ့ screen မှာ `useBlurOnLeave`
- iOS က modal တစ်ခုပဲ တစ်ချိန်တည်း ပြ: native modal screen ပေါ်က RN Modal → picker/alert ပျောက်; toast ကို `FullWindowOverlay` နဲ့ပဲ modal အပေါ်ရောက်
- `@/` alias = `src/` (root `assets/` ကို relative path နဲ့ `require`)
- Notification / deep link က **version ဟောင်း code** ကို ရောက်တတ် — route အသစ်မသုံးဘဲ ရှိပြီးသား route + query param (`ichat://chats?update=1`)
- `pkill -f "expo start ..."` ကို တခြား command နဲ့ ပေါင်း run ရင် shell ကိုယ်တိုင် သေ (Linux); Windows မှာ `Get-NetTCPConnection -LocalPort 8081` → `Stop-Process`
- Commit / push ကို user က **"push"** ဆိုမှ; commit message အဆုံး `Co-Authored-By`; `java4shell.py` မ commit
