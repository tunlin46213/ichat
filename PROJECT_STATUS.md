# iChat — Project Status & Handoff

> **Session အသစ်စတိုင်း ဒီဖိုင်ကို အရင်ဖတ်ပါ။** ဘာလုပ်ပြီးပြီ၊ ဘာကျန်သေးလဲ၊ account/URL တွေ၊ build/deploy workflow တွေ အကုန် ဒီမှာ ရှိပါတယ်။
> Last updated: 2026-11-18 · Last commit: `d544879`

---

## 1. Project အကျဉ်း

- **ဘာလဲ:** iPhone အတွက် 1:1 chat app (စာ၊ ပုံ၊ voice message၊ voice/video call)
- **ဘယ်သူတွေ သုံးမလဲ:** လူ **၃ ယောက်** (iPhone ပဲ၊ Android မရှိ)
- **Developer ပတ်ဝန်းကျင်:** **Arch Linux** (2026-11-18 ကစ; အရင် Windows)၊ VS Code၊ Claude Code — sideload ကို **Impactor** (Flatpak) နဲ့
- **Budget:** **$0** — Apple Developer ($99) မဝယ်၊ Firebase Blaze (ကတ်) မသုံး
- **Repo:** https://github.com/tunlin46213/ichat (branch `main`)
- **Local path:** `/home/lynn/ichat` (Linux) · အရင် `E:\Depolyment\ios\ichat` (Windows)
- **မူလ plan:** `E:\Depolyment\ios\chat-voice-app-plan.md`
- **User setup guide (Burmese):** [SETUP.md](SETUP.md)
- **User နဲ့ မြန်မာလို ပြောပါ။**

## 2. ရွေးထားတဲ့ လမ်းကြောင်း (အခမဲ့)

| လိုအပ်ချက် | သုံးထားတာ | ဘာကြောင့် |
|---|---|---|
| Backend | Firebase **Spark** (Auth + Firestore) | အခမဲ့ |
| ပုံ / voice သိမ်းတာ | **Firestore ထဲ base64** (`chats/{id}/media`) | Storage က Blaze လိုလို့ |
| Push ပို့တာ + call token | **Cloudflare Worker** (`worker/`) | Cloud Functions က Blaze လိုလို့ |
| Native iPhone app | **GitHub Actions** (macOS) က unsigned `.ipa` ထုတ် → **Sideloadly + free Apple ID** နဲ့ install | Mac နဲ့ $99 မရှိလို့ |
| Voice / video call | **Stream Video** (free tier) | |
| Web / PWA (backup) | Firebase Hosting (မ deploy ရသေး) | |

**Free Apple ID ကန့်သတ်ချက်:** ၇ ရက်တစ်ခါ refresh လုပ်ရ၊ **push notification မရ**၊ app ပိတ်ထားရင် ဖုန်းမဝင် (call က တစ်ဖက်လူ app ဖွင့်ထားမှ ရ)။

## 3. Tech stack

- Expo **SDK 58**, React Native 0.88, React 19.3, TypeScript, **React Compiler on**
- expo-router (typed routes, `src/app/`), NativeTabs (iOS) / headless tabs (web)
- Firebase JS SDK 13.4 (Auth with AsyncStorage persistence, Firestore **long polling**)
- `@stream-io/video-react-native-sdk` 1.47 (lazy-loaded; Expo Go / web မှာ မ load)
- reanimated 4, gesture-handler 3, expo-haptics, expo-audio, expo-image-picker, expo-image-manipulator, expo-file-system, expo-notifications, expo-clipboard, NetInfo
- Worker: Cloudflare Workers + wrangler 4

## 4. Services / Accounts / IDs

| Service | ID / URL | မှတ်ချက် |
|---|---|---|
| Firebase project | `ichat-2a37f` | Spark plan, Firestore region **asia-southeast1** |
| Firebase console | https://console.firebase.google.com/project/ichat-2a37f | |
| Firestore rules | https://console.firebase.google.com/project/ichat-2a37f/firestore/rules | [firestore.rules](firestore.rules) ကို paste → Publish |
| GitHub Actions | https://github.com/tunlin46213/ichat/actions | `iOS sideload build` |
| Cloudflare Worker | `https://ichat-push.ichat-push-worker.workers.dev` | name `ichat-push`, account **layoungaway41@gmail.com** (2026-11-19 ကစ), KV `BARK` ✅. အဟောင်း `ichat-push.tunlin-tlin-ac2` (တခြား account, build ≤ #4 သုံး) |
| Stream app | API key `uc5wwkmp728q` (public, app.json ထဲ) | dashboard.getstream.io |
| Bundle ID | `com.tunlin.ichat` | |
| Web URL (မ deploy ရသေး) | https://ichat-2a37f.web.app | |

**Secrets (ဘယ်ဖိုင်ထဲမှမှ မထည့်ရ):**
| Secret | သိမ်းထားတဲ့နေရာ | အခြေအနေ |
|---|---|---|
| `STREAM_API_SECRET` | Cloudflare Worker secret | ✅ worker အသစ်မှာ ထည့်ပြီး (2026-11-19, regenerate လုပ်ထားတဲ့ key, Stream API နဲ့ စစ်ပြီး) — ⚠️ chat ထဲ paste ခဲ့လို့ နောက်တစ်ခါ rotate ချင်ရင် terminal ထဲမှာပဲ `wrangler secret put` |
| `FIREBASE_SERVICE_ACCOUNT` | Cloudflare Worker secret | ✅ ထည့်ပြီး (2026-11-19; Android FCM + web push) |

`app.json → expo.extra`: `pushWorkerUrl` ✅, `streamApiKey` ✅, `webPushVapidKey` ❌ (ဗလာ)

## 5. Build / Deploy workflow

### iPhone app (.ipa) build — အဓိက
1. Code ပြင် → `git push`
2. https://github.com/tunlin46213/ichat/actions/workflows/ios-sideload.yml → **Run workflow**
3. ~18 မိနစ် → Summary → **Artifacts → iChat-ipa** download → unzip → `iChat.ipa`
4. Windows: **iTunes + iCloud (Apple website version, Microsoft Store မဟုတ်) + Sideloadly** → iPhone USB ချိတ် → `.ipa` ဆွဲထည့် → Apple ID → Start
5. iPhone: Settings → General → VPN & Device Management → Trust; Privacy & Security → Developer Mode → On
- Workflow က `SIDELOAD=1` သုံးတယ် → [app.config.js](app.config.js) က `expo-notifications` plugin နဲ့ push entitlement ကို ဖယ်တယ် (free Apple ID sign လုပ်နိုင်အောင်)
- iPhone ကနေ တိုက်ရိုက် install / refresh ချင်ရင် **SideStore** (docs.sidestore.io) — ပထမဆုံး PC တစ်ခါ လို

### Online update (EAS Update) — JS ပြောင်းရင် build မလို (2026-11-27 ကစ)
- Expo account **tunlin4621**, project `@tunlin4621/ichat` (ID `95256ccb-3d53-412f-a563-b3aaef1f2aa6`), channel/branch **`production`**
- `app.json`: `runtimeVersion {policy: appVersion}` (= `version` "1.0.0"), `updates.url`, `requestHeaders.expo-channel-name: production` (EAS Build မသုံးလို့ channel ကို ဒီမှာ), `checkAutomatically ON_LOAD`, `fallbackToCacheTimeout 0` → app ဖွင့်ရင် နောက်ကွယ်မှာ download, **နောက်တစ်ခါဖွင့်** မှ အသစ်
- ပို့နည်း: `npx eas-cli update --channel production --environment production --message "..."` (iOS + Android တစ်ခါတည်း)
- **Update မပို့ခင် `src/constants/changelog.json` ထိပ်ဆုံးမှာ entry အသစ် ထည့်** — `build` = နောက် build နံပါတ် (+1), `title`, `items[{icon (icon.web.tsx မှာ map ရှိတဲ့ SF Symbol), color, text}]`. `app.config.js` က `extra.build` + `extra.changelog` (၅ ခု) ကို update ထဲ ထည့်ပို့ → **Check for Updates / app ဖွင့်ချိန် (hourly) စစ်ရင် download မလုပ်ခင် "Build N is ready" notes ပြ → Install Update နှိပ်မှ download + restart** (`components/update-sheet.tsx` `useAppUpdate`, `UpdateNotifier`; Not Now = အဲဒီ build ကို background မှာ ထပ်မပြ); install ပြီးရင် "What's New in Build N" တစ်ခါ (`WhatsNewHost`, AsyncStorage `ichat.whatsNewSeenBuild`). Build နံပါတ်တူ update (republish) ကို မပြ
- `updates.checkAutomatically` = **NEVER** (2026-11-28; native setting မို့ **နောက် build ကစ** သက်ရောက် — build `e041568` တွေက app ဖွင့်ချိန် အလိုလို download ဆဲ)
- **Native ပြောင်းရင်** (package native အသစ်, permission, icon, plugin): `app.json` `version` ကို bump (1.0.0 → 1.1.0) + iOS/Android build အသစ် — update က runtime ကိုက်တဲ့ build ကိုပဲ ရောက်
- Settings footer: "iChat 1.0.0 (Build 3 · sha) · updated 28 Nov"
- update ရောက်ရင် `extra.buildTime/buildSha` က update ရဲ့ commit ဖြစ်သွား; `minBuildTime` banner က update မရနိုင်တဲ့ native build ဟောင်းကိုပဲ ဖမ်းမိ — မှန်တယ်
- EAS Build ("Create build") မသုံး — build က GitHub Actions ပဲ
- ⚠️ `pkill -f "expo start ..."` ကို တခြား command နဲ့ ပေါင်း run ရင် shell ကိုယ်တိုင် သေ (pattern ကိုက်) — သီးခြား run

### Cloudflare Worker
```
cd E:\Depolyment\ios\ichat\worker
npx wrangler deploy
npx wrangler secret put STREAM_API_SECRET        # value ကို terminal ထဲမှာပဲ paste
npx wrangler secret list
```
Endpoints: `POST /notify {chatId, body}`, `POST /stream-token` — နှစ်ခုလုံး `Authorization: Bearer <Firebase ID token>` လို (မပါရင် 401)

### Local dev
```
cd E:\Depolyment\ios\ichat
npx expo start -c            # Expo Go (calls/push မပါ)
npx expo start --tunnel      # network မတူရင်
```
Web: terminal မှာ `w` → browser ထဲ iPhone frame နဲ့ ပြ

### Web (PWA) deploy — optional, မလုပ်ရသေး
`firebase login` → `npm run deploy:web`

## 6. Code မပြင်ခင် / ပြင်ပြီး စစ်ရမယ့် command တွေ
```
npx tsc --noEmit
npx expo lint
npx expo export --platform ios --platform web --output-dir <scratchpad>/export   # bundle စစ်
npx expo-doctor
cd worker && npx tsc --noEmit && npx wrangler deploy --dry-run --outdir <scratchpad>/w
```
- Route အသစ်ထည့်ရင် typed routes ပြန်ထုတ်ဖို့: `CI=1 timeout 60 npx expo start --port 8099` (ပြီးရင် port 8099 node process ကို kill)
- Package ထည့်ရင် **`npx expo install`** ပဲ သုံး (AGENTS.md)
- Expo API တွေကို memory နဲ့ မရေးနဲ့ — `node_modules/.../*.d.ts` ဒါမှမဟုတ် docs.expo.dev v58 ကို စစ်

## 7. Repo structure (အရေးကြီးတာတွေ)

```
src/app/
  _layout.tsx               root Stack (Protected guards), providers, notification tap → chat
  index.tsx                 redirect → /chats or /login
  (tabs)/_layout.tsx        NativeTabs + unread badge     (_layout.web.tsx = web tab bar)
  (tabs)/chats/index.tsx    chat list (swipe delete, unread, typing, online dot)
  (tabs)/settings/          settings (profile hero, appearance, starred, notifications[web], blocked, terms, logout, delete acct)
  chat/[id].tsx             chat screen (messages, menu, reply/edit, media, calls, read receipts)
  users.tsx                 new chat picker (modal)
  user/[id].tsx             contact sheet: block / report
  login / register / forgot-password / terms
src/components/chat/        message-bubble, composer (text/photo/voice/edit), message-menu,
                            media-content, typing-bubble, chat-header-title, linkified-text
src/context/                auth (presence heartbeat, verify email, delete acct), chats, blocks
src/calls/                  calls-provider(.native).tsx lazy-loads stream-calls.tsx; context.ts
src/lib/                    firebase, chat (data ops/formatting), media (base64 in Firestore),
                            push(.web).ts, notify (worker calls), moderation, haptics, confirm, runtime
public/                     PWA: index.html, manifest.json, icons, firebase-messaging-sw.js
worker/                     Cloudflare Worker (push + Stream token)
.github/workflows/ios-sideload.yml
firestore.rules, firebase.json, app.json, app.config.js, eas.json
```

## 8. Firestore data model

```
config/app                  pushWorkerUrl, minBuildTime, updateMessage   (admin dashboard / console)
config/admins               uids[]                     (console only)
config/invites              enabled, emails[] (lowercase)   (admin dashboard)
users/{uid}                 name, nameLower, bio? (≤100), avatarUrl (data: URI 256px), lastSeen, inApp, app{platform,build,buildTime}, acceptedTermsAt
users/{uid}/private/push    tokens[] (Expo), fcmTokens[] (web), androidTokens[] (FCM), quiet{on,start,end,calls,offset}, mutedStories[], storyAlerts
users/{uid}/storyArchive/{id}  kind, text?, background?, preview? (360px base64), width, height, createdAt   (owner only)
blocks/{uid}                blocked[]                      (owner only)
reports/{id}                reporterId, reportedUserId, reason, chatId, messageId, messageText (create only)
chats/{uidA_uidB}           members[2] sorted, names{}, lastMessage, lastSenderId, updatedAt,
                            unread{uid:n}, lastRead{uid:ts}, deliveredAt{uid:ts}, typing{uid:ts}, hiddenAt{uid:ts}, pinned{id,text,senderId},
                            pinnedAt{uid:ts}, archivedAt{uid:ts}   (per-user list pin / archive)
                            live{uid: {lat, lng, at, until, messageId}}   (live location, updated while app open)
chats/{id}/messages/{id}    type text|image|audio|call|location, text, senderId, createdAt, replyTo, reactions{uid:emoji}, thumb (image blur-up),
                            editedAt, deleted, mediaId, mime, width, height, durationMs, waveform[],
                            callType voice|video, callStatus answered|missed, lat, lng, liveUntil, forwarded
users/{uid}/private/starred items{chatId__messageId: {chatId, messageId, otherId, otherName, senderId, preview, starredAt}}
chats/{id}/media/{id}       data (base64 ≤ ~900KB), mime, senderId, size, createdAt   (≥30 ရက် members ဖျက်ခွင့်)
stories/{id}                ownerId, kind photo|text, text?, background?, width, height, createdAt, expiresAt (+24h), viewers{uid:ts}
                            reactions{uid:emoji}
storyMedia/{id}             ownerId, data (base64 1080px JPEG), mime   (same id as the story)
moments/{id}                authorId, text?, photos[{id,width,height,thumb}], likes{uid:ts}, commentCount, createdAt
moments/{id}/comments/{id}  authorId, text, createdAt
momentMedia/{photoId}       ownerId, data (base64 1080px), mime
```
Rules အဓိကချက်: chat members ပဲ ဖတ်/ရေး; block ထားရင် message create ပိတ်; reaction က ကိုယ့် key ပဲ; edit ၁၅ မိနစ်အတွင်း; unsend sender ပဲ; media က `existsAfter` (same batch)။

## 9. ပြီးပြီ ✅

- Auth: register (Terms checkbox) / login / logout / forgot password / email verification / delete account
- Chat: realtime 1:1, typing, presence (Active now), read receipts, unread badges, reply, edit, unsend, reactions, copy, links, time separators, pagination, scroll-to-bottom
- Media: photo (camera/library, compress), voice message (≤60s), profile photo
- Moderation: block/unblock, report (user/message), blocked list (App Store 1.2)
- UI: iOS native style (large titles, SF Symbols, haptics, animations, skeletons, swipe delete), web iPhone frame
- Calls: voice 📞 + video 🎥 via Stream (native build only)
- Infra: Worker deployed + Stream secret; GitHub Actions sideload build (**build #1 `dc1d148` ✅ 18 min**, call မပါ; **build #2 `ae27003` ✅ 15 min, `iChat.ipa` 23.8 MB**, voice+video call ပါ)

## 10. ကျန်သေးတာ / Next steps ⏳

- [x] **Build #2 (`ae27003`, voice+video call ပါ)** — ✅ Success (14m 58s, artifact `iChat-ipa` 23.8 MB)
- [ ] **Firestore rules ကို console မှာ Publish** (user လုပ်ရ — လုပ်ပြီးမပြီး အတည်မပြုရသေး)
- [x] iPhone မှာ install ပြီး (Arch Linux → **Impactor** Flatpak; ဖုန်းအရင်ချိတ်ပြီးမှ Impactor ဖွင့်) — chat / voice message ✅
- [ ] **Call failed** (build #2) — အဓိကအကြောင်းရင်း: `getOrCreateInstance` race (profile load → effect re-run → disconnect ဖြစ်နေတဲ့ client ကို ပြန်ရ). Fix: deps `[uid, name]`, ယခင် disconnect ပြီးမှ client အသစ်; Stream `image` မပို့တော့; alert ထဲ error ပြ → build #3 နဲ့ ပြန်စမ်းရန်
- [x] Chat screen: iOS 26 transparent header ကြောင့် message တွေ header နောက်ထိရောက် + keyboard ကွက်လပ် → `headerTransparent: false` (build #3 မှာ အတည်ပြုရန်)
- [x] Bug sweep (build #3 မှာ အတည်ပြုရန်): voice message silent mode မှာ အသံမထွက် → play မတိုင်ခင် `playsInSilentMode`; Stream client ချိတ်တိုင်း app tree remount (navigation reset) → `<StreamVideo>` ကို call UI ပဲ wrap; `ensureChat` က တစ်ဖက်လူနာမည်ကို ဗလာ/`User` နဲ့ overwrite မလုပ်တော့
- [ ] Worker `/notify`: service account မရှိရင် 500 အစား `{sent:0}` — **`npx wrangler deploy` လုပ်ရန်**
- [x] **Upgrade (2026-11-18, build #3 မှာ အတည်ပြုရန်):** in-app message banner + chime (push မရလို့); swipe-to-reply + double-tap ❤️; call history message (`type: 'call'`, caller က call ပြီးရင် ရေး); real voice waveform + 1x/1.5x/2x; chat list contacts row + ✓✓ read tick; Appearance (bubble color + wallpaper, AsyncStorage); link preview (native only); Settings profile hero; chat ထဲ search; pin message; forward; star (`users/{uid}/private/starred`); ပုံ ၁၀ ပုံအထိ တစ်ခါတည်း; location (`expo-location`, `type: 'location'`)
- [x] Upgrade bug sweep: unsend/edit လုပ်ရင် pinned bar လိုက်ပြင်; search လုပ်နေတုန်း composer ဖျောက်; modal ပိတ်ပြီးမှ picker/alert/screen ဖွင့် (`afterModalClose`, iOS 350ms); account ပြောင်းရင် chat list အဟောင်း မပေါ် (uid-tagged state); ပုံတစ်ပုံ fail ရင် ကျန်တာ ဆက်ပို့; waveform sample ထပ်မနေ; voice ရပ်ရင် silent mode ပြန်လေးစား (chime)
- [x] Premium UI pass: chat list story-ring contacts row (online = gradient ring, unread badge), icon read ticks, MESSAGES section; Settings hero (gradient cover, avatar ring, camera button ကနေပဲ photo ပြောင်း — "Change Photo" row ဖြုတ်)
- [x] Chat list premium v2: header ဘယ်ဘက်မှာ ကိုယ့် avatar (→ Settings); All/Unread/Online filter chips; preview မှာ emoji အစား icon (missed call အနီ); online ring pulse animation (reduce motion လေးစား); profiles ကို `useUserProfiles` နဲ့ တစ်ခါတည်း ယူ
- [x] Chat screen premium (build #3 မှာ အတည်ပြုရန်): hold-to-record mic (ဖိ=record, လွှတ်=ပို့, ဘယ်ဆွဲ=cancel); photo viewer (pinch/double-tap zoom, အောက်ဆွဲပိတ်, ဘေးတိုက်လှန်, Save to Photos — `expo-media-library` အသစ်); Liquid Glass composer + gradient send + emoji panel; double-tap ❤️ burst + reaction pill pop + who-reacted sheet; Messenger-style seen avatar
- ⚠️ Gesture hook config (`usePanGesture({...})` စသည်) ထဲမှာ object spread မသုံးရ — worklets Babel plugin က bundle ကို fail စေတယ် (`npx expo export` မှ ဖမ်းမိ)
- [x] Double-check (chat screen premium): ၆၀s limit ပြည့်ပို့ပြီးမှ hint အမှားမပေါ်; photo viewer counter/Save က web မှာ page မှန် (onScroll); double-tap ❤️ ကို text message ပဲ (call bubble မှာ call မစ); chat preview icon ကို app ထုတ်တဲ့ preview အတိအကျပဲ ကိုက်
- [x] **Premium UI v3 (2026-11-18, build #4 မှာ အတည်ပြုရန်; uncommitted):** Login/Register/Forgot — gradient + floating blobs, animated logo, frosted card (`expo-blur` အသစ်), field icon + password eye, strength meter; **Onboarding** (`src/app/onboarding.tsx`, register ပြီးမှ — photo → name → tips; `needsOnboarding` in auth, Protected guard); **Contact profile** — gradient hero, Call/Video/Search/Mute, Shared Photos/Voice/Links (latest 300 msgs, client-side filter, index မလို), per-chat theme; **Per-chat theme + mute** (`ChatAppearanceScope`, AsyncStorage `chats{}`; mute = banner/chime မပြ, chat list 🔕); **ကိုယ်ပိုင် call screen** (`src/calls/call-screen.tsx`: blurred photo bg, ripple, glass buttons, PiP, timer, speaker; `custom.video` flag in call data; တစ်ဖက်ချရင် auto leave); **iOS long-press menu** (blur + bubble နေရာမှာ lift, `measureInWindow`); send fly-up animation + `send.wav` whoosh (silent switch လေးစား); scroll လုပ်ရင် floating day pill
- [x] **Stories (2026-11-18, build #4 မှာ အတည်ပြုရန်; uncommitted):** chat list row မှာ "Your Story ➕" (Camera/Photo/Text); gradient ring = မကြည့်ရသေး, မီးခိုး = ကြည့်ပြီး, အစိမ်းစက် = online; `story/new` (photo+caption / text+gradient bg), `story/[uid]` viewer (5s progress, tap ဘယ်/ညာ, ဖိ=pause, အောက်ဆွဲ=ပိတ်, reply/emoji → chat ထဲ `replyTo {id: story_…}`, ကိုယ့် story မှာ Seen by + Delete, **reactions** (`reactions{uid:emoji}`, quick 6 + `+` 24 emoji, floating burst, Seen-by sheet မှာ emoji filter chips), နောက်တစ်ယောက်ဆီ auto ဆက်); `StoriesProvider` (expiresAt > now live query; ၂၄ နာရီ app ဘက်က ဖျောက်; ကိုယ့် story အဟောင်းကို app ဖွင့်တိုင်း ဖျက်); **rules အသစ် (`stories`, `storyMedia`) → console မှာ Publish လို**
- [x] Network fixes: ConnectingScreen (splash ၃s ကျော်), tab "0" badge (`hidden` မအလုပ်လုပ် → conditional render), offline ဗလာ cache ကို "No Conversations" မပြ
- [x] **Enterprise UI pass (2026-11-18, uncommitted):** (1) design tokens `Semantic/Radius/Type/Elevation/Motion` in `constants/theme.ts`, `useTheme()` က `accent`, `danger`… ပါ ပြန်ပေး; cards → `Radius.md` + `Elevation.card`; (2) Appearance: Theme System/Light/Dark (`useResolvedColorScheme`, native `Appearance.setColorScheme`), Accent color = bubble color (app-wide: tabs, links, buttons, nav), Text size XS–XL (`textScale`: bubble/quote/composer/list); (3) bubble ထဲ အချိန် + ✓ / ✓✓ (read) / 🕓 (sending), edited/★ ပါ; ပုံ/map ပေါ်မှာ pill; "Sending…/Delivered" စာသား ဖြုတ်; (4) `components/toast.tsx` (`toast.success/error/info`) — copy/pin/star/forward/mute/archive/errors; (5) chat pin (`pinnedAt.{uid}`, max 5) + archive (`archivedAt.{uid}`, Archived row) + mark unread — chat doc fields, rules ပြောင်းစရာမလို; (6) swipe ညာ→ Unread/Pin, ဘယ်→ Mute/Archive/Delete; (7) drafts (`lib/drafts.ts`, AsyncStorage) — chat list မှာ "Draft:" အနီ
- [x] **Aurora Glass design (2026-11-18, uncommitted):** `components/aurora.tsx` (accent/pink/purple radial glow), theme tokens `glass/glassStrong/glassCard/glassBorder/glassHairline`; chat list → glass card rows (radius 24, unread = accent border + glow + ဘယ်ဘက် bar, pinned 📌 top row), greeting ("Good evening, Tun 👋" + unread/active summary), story ring 76px, glass chips/search; Settings → aurora + glass cards; iOS chats/settings header `headerTransparent` + blur; web tab bar frosted
- [x] **Chat screen aurora + smart (2026-11-18, uncommitted):** "Glow" wallpaper (accent radial, **default** — saved 'none' ရှိရင် Appearance မှာ Glow ရွေး); chat header `headerTransparent` + blur, content `paddingTop: headerHeight` (inverted list header အောက်မဝင်), KAV offset 0; **smart replies** (`lib/smart-replies.ts` EN+မြန်မာ keyword rules, image/voice/location/missed call; composer အပေါ် chips; draft ရှိရင်/reply/edit လုပ်နေရင် မပြ); **unread divider + jump** (ဖွင့်ချိန် unread count မှတ်, ≥6 ဆို scroll); chat list **Pinned / Today / Earlier** section headers
- [x] **Smart design pass (2026-11-18, uncommitted):** (1) message effects (`lib/effects.ts` + `chat/screen-effect.tsx`: 🎈 birthday/မွေးနေ့, 🎉 congrats/ဂုဏ်ယူ, 🎆 new year, ❤️ love/ချစ်တယ်; chat ဖွင့်ထားတုန်း message အသစ်တစ်ခါပဲ; Reduce Motion မှာ မပြ); (2) time-of-day aurora + Glow (`timeOfDayColors`); (3) contact tint (`colorsFor(otherId)` → glow + header ring); (4) live status: typing dots / recording voice… / choosing a photo… (`chats.activity.{uid}` {kind, at}, 20s fresh); (5) SVG iMessage tails + incoming avatar per run; (6) send↔mic spin morph, web tab bounce; (8) call minimize → floating pill (timer, mute, end); (9) photo blur-up (`thumb` ~24px in message) + shimmer skeleton; (10) "People you may know" (users by lastSeen, Say hi)
- [x] **Contact profile v2 (2026-11-18):** per-chat CHAT THEME ဖြုတ် (`chat-theme-picker.tsx` ဖျက်; `ChatAppearanceScope` နဲ့ saved prefs က ဆက်အလုပ်လုပ်); aurora + glass cards; quick actions ညှပ်နေတာ ပြင် (ScalePressable က style ကို အတွင်း view ပေါ်ချ → wrapper View flex:1); voice list ၃ ခု + "Show all"
- [x] **Profile hero v3 + bug fix (2026-11-18):** blurred-photo cover under transparent header (no photo → contact colors), gradient avatar ring + glow, presence pill; fix: unread divider/jump never showed (own markRead write zeroed unread before the chat snapshot) → unread count taken from chat list at open
- [x] **Countdown + Schedule + Voice→text (2026-11-19, uncommitted):** (4) countdowns — `chats.countdowns.{id}` {title, emoji, at, by}; chat ထိပ်မှာ bar, attach sheet → "Countdown", ရက်ရောက်ရင် confetti တစ်ခါ; (9) scheduled messages — Send ကို **ဖိထား** → sheet (in 1h / tonight / tomorrow / ၁၄ ရက်အတွင်း half-hour); message ကို createdAt = send time နဲ့ ချက်ချင်းရေး + `chats.scheduled.{msgId}` {at, senderId, preview}; တစ်ဖက်လူမှာ အချိန်မရောက်မချင်း ဖျောက်; `ChatsProvider` က ၁၅s တစ်ခါ due ဖြစ်တာကို transaction နဲ့ deliver (preview/unread/banner) — app တစ်ခုခု ဖွင့်ထားမှ; ကိုယ့် bubble မှာ dashed + "Scheduled · …", ဖိရင် Send Now / Copy / Cancel; chat list မှာ 🕓; **rules: message `validSchedule()` + scheduled delete → Publish လို**; (10) voice → text — `expo-speech-recognition` (**native, build အသစ်လို**), `lib/transcribe.ts` (file transcription, cache AsyncStorage), voice bubble မှာ **Aa** (နှိပ် = English, ဖိ = မြန်မာ), web မှာ မပြ
- [x] **Performance + web parity (2026-11-19, uncommitted):** iPhone ပူတာ — `PulseRing` infinite → ၃ ကြိမ်ပဲ (list ပေါ်က avatar တိုင်း GPU ဆက်တိုက်သုံး); chat message list ကို coarse clock (`listNow`, 30s) — အရင် 4s တိုင်း bubble အကုန် re-render; chat list tick 5s → 15s; read rows boxShadow ဖြုတ် (unread glow ပဲ); web tab bar → iOS 26 လို floating glass capsule; `arrow.down` web icon
- [x] **Double-check (2026-11-19):** `expo-speech-recognition` ကို `requireOptionalNativeModule` နဲ့ load (တိုက်ရိုက် import က module မပါတဲ့ build/Expo Go မှာ app စဖွင့်တာနဲ့ crash); countdown confetti session တစ်ခါပဲ (chat ဖွင့်တိုင်း မထပ်); chat list tick — typing ရှိရင် 3s / မရှိရင် 20s; Send Now ကျရှုံးရင် "already sent" info
- [x] **Live location + On this day (2026-11-19, uncommitted; rules ပြောင်းစရာမလို):** (1) attach → Location → "Send Current Location" / "Share Live for 15 min / 1 h / 8 h"; message `type: 'location'` + `liveUntil`, position က `chats.live.{uid}` (`lib/live-location.ts` watcher: ≥10s & ≥15m မှ write, foreground only — app ဖွင့်ထားမှ update; `ChatsProvider` က app ပြန်ဖွင့်ရင် resume / ပြီးရင် stop); live bubble (time left, updated ago, Stop), chat ထိပ်မှာ LiveBar → LiveMapSheet (၂ ယောက်လုံး pin, Directions); unsend ရင် share ရပ်; **real map** = OpenStreetMap tiles (`components/map-tiles.tsx`, API key မလို, static location bubble လည်း ပြောင်း); (2) "✨ N ago today" card (`lib/memories.ts`: 5y…1y, 6/3/1 month; photo ပါမှ ဒါမှမဟုတ် message ≥3; chat/day တစ်ခါ query + AsyncStorage cache; offline cache ကို "မရှိ" လို့ မမှတ်) → MemorySheet (photo grid ≤12 + viewer, conversation), ✕ = ဒီနေ့ ဖျောက်
- [x] **Double-check (live location / memories, 2026-11-19):** location bubble ကို ဖိရင် menu မပေါ်တာ (အထဲ Pressable က touch ယူ → `onLongPress` ဆင့်ပို့; unsend/forward/react ရပြီ); live bubble မှာ အချိန် pill ကို map ပေါ်ညာဘက်ထိပ် (Stop ခလုတ်နဲ့ မထပ်); `live` entry မပြည့်စုံရင် crash မဖြစ်အောင် guard
- [x] **Fix (2026-11-19, uncommitted):** countdown sheet — name field autoFocus keyboard က sheet တစ်ခုလုံးကို ဖုံး (ရက်/Add မမြင်) → `KeyboardAvoidingView` + chips `keyboardShouldPersistTaps`; bottom sheet အားလုံး (action/schedule/countdown/reactions/live map/memory/story) spring `SlideInDown` → ငြိမ်တဲ့ `FadeIn` 180ms (user: animation လှုပ်လွန်း)
- [x] **Double-check (2026-11-19, uncommitted):** countdown bar မှာ မနေ့ကပြီးတဲ့ countdown ("Yesterday") က လာမယ့်ဟာကို ဖုံးနေ → upcoming အရင် sort; countdown/scheduled entry မပြည့်စုံရင် crash မဖြစ် guard; web export ကို headless Chromium နဲ့ run → JS error မရှိ
- [ ] **Bark lock-screen alerts (2026-11-19, uncommitted; worker deploy ကျန်):** free Apple ID မှာ push မရလို့ **Bark** app (free) ကနေ message/call alert; Settings → Notifications → Lock-Screen Alerts (`settings/notifications.tsx`: Bark link paste → Connect → test alert, "Show message text" toggle default off, Turn Off); worker `/bark`, `/bark-status`, `/bark-test` + `/notify` က Bark ပို့ (KV `BARK` uid→{key, preview}; recipient = chatId split; ID token `name` = title; recipient `users.inApp` true + lastSeen <90s ဆို မပို့); call = `call:'1'` ~30s ring + `ichat://chat/…&call=default:id` → `calls/pending.ts` → `client.onRingingCall` (45s ကျော်/cancel/ended ဆို မပြ); presence `inApp` (background → false); logout ရင် Bark key ဖျက်. ✅ worker ကို `layoungaway41` account မှာ deploy ပြီး, `app.json pushWorkerUrl` ပြောင်းပြီး
- [ ] **Android APK (2026-11-19, uncommitted; build မစမ်းရသေး):** `.github/workflows/android-apk.yml` (ubuntu, Java 17, `expo prebuild --platform android` → `gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a`, debug key နဲ့ sign → artifact `iChat-apk`; iOS workflow မထိ); Android fixes: `icon.android.tsx` (Ionicons, SF Symbols မရ), `HeaderActions` iOS မဟုတ်ရင် plain buttons (Stack.Toolbar က SF icon ပဲ), `components/prompt.tsx` PromptHost (Android မှာ `Alert.prompt` မရှိ → edit name / delete account), KAV `padding` on Android too (edge-to-edge), Bark row iOS only. Android push = မရသေး (နောက်မှ FCM — Android က free)
- [ ] **Android native push (2026-11-19, uncommitted; worker secret + deploy ကျန်):** `google-services.json` (public config) + `android.googleServicesFile`; `push.ts` Android → channels `messages` / `calls` + `getDevicePushTokenAsync` (FCM) → `users/{uid}/private/push.androidTokens[]` (Expo/EAS မလို); worker `androidPush()` FCM v1 (service account လို → `FIREBASE_SERVICE_ACCOUNT` secret), message = text ပါ, call = `calls` channel + `data.call` → tap ရင် `_layout` → chat `?call=` → ring; inApp ဆို မပို့; blocks စစ်; notification icon = monochrome
- [x] **Remote config + update banner + Android background alerts (2026-11-20, uncommitted):** Firestore **`config/app`** {pushWorkerUrl, minBuildTime (unix s), updateMessage} — console ကပဲ ပြင် (rules `allow write: if false`); app က login/foreground တိုင်း ဖတ် (`lib/remote-config.ts`, AsyncStorage cache), worker URL = config → မရရင် app.json; **Worker ပြောင်း/secret rotate ရင် build အသစ်မလို**. Build stamp: `app.config.js` က `git log -1 %ct` + short sha → `extra.buildTime/buildSha` (workflow မပြင်ရ), Settings footer မှာ "build 20 Nov · sha"; `minBuildTime` ထက် ဟောင်းရင် chat list မှာ **Update iChat** banner (force update လုပ်ချင်ရင် console မှာ minBuildTime = commit time တင်). Android: chat list "Get alerts when iChat is closed" card (Battery / App settings / Done, တစ်ခါ) + Settings NOTIFICATIONS (Notification Settings, Battery Optimization via `Linking.sendIntent`). `config/app` doc ဖန်တီးပြီး (minBuildTime 0). **rules `config` → Publish လို**
- [x] **Double-check (2026-11-20):** remote config / update banner / Android alerts — ပြဿနာမတွေ့; worker: FCM 404 (token ပြောင်း/uninstall) ဆို `androidTokens` ထဲက token ဟောင်း ဖျက် (`removeAndroidToken`, Firestore commit `removeAllFromArray`) — **deploy ပြီး**
- [x] **Logic check (2026-11-20):** (1) scheduled message deliver ရင် push/Bark မပို့ခဲ့ → sender ဖုန်းက deliver လုပ်ရင် `notifyRecipient` (`deliverDueScheduled(chat, myUid)`; recipient ဖုန်းက deliver ရင် app ဖွင့်ထားပြီးသား); (2) Android "Incoming call" alert tray ထဲ ကျန် → missed-call message ကို tag `call-{chatId}` နဲ့ ပို့လို့ အစားထိုး; (3) block ထားတဲ့သူရဲ့ call က Bark/Android ring → worker `/notify` မှာ blocks စစ် (SA ရှိရင်) — worker deploy ပြီး
- [x] **Logic features (2026-11-20, uncommitted; build + rules publish လို):** (1) **Settings → Storage** (`settings/storage.tsx`, `lib/storage-usage.ts`): chat တစ်ခုချင်း media/message count + bytes (aggregate `count`/`sum('size')`, media doc အသစ်မှာ `size`; အဟောင်း 150KB ခန့်မှန်း) / 1 GB bar; "Clear older than 1 month / 3 months / 1 year" (message doc တွေကိုလျှောက်ပြီး media ကိုပဲ batch delete, starred ချန်, တစ်ခါ ≤3000) — **rules: media `allow delete` (members, ≥30 ရက်, မရှိရင် no-op)**; (2) write လျှော့: markRead က unread 0 ဖြစ်သွားတာကို ထပ်မရေး, typing signal 3s→4s (fresh 8s); (3) **Delivered ✓✓ (မှိန်)** — `chats.deliveredAt.{uid}`, `ChatsProvider` က message အသစ်ရောက်ရင် chat တစ်ခုကို တစ်ခါ (open chat / read ပြီးသား မရေး); bubble + chat list ticks; (4) **Outbox** (`lib/outbox.ts`): text send ကို server ack မစောင့် (offline မှာ composer ပိတ်နေတဲ့ bug ပြင်), id ကြိုသတ်မှတ်, refuse/lost ဆို "Not delivered · tap to retry" (Try Again / Copy / Delete), app ပြန်ဖွင့်ရင် `getDocFromServer` နဲ့ စစ်; (5) **Quiet hours** (`settings/quiet-hours.tsx`, `private/push.quiet {on,start,end,calls,offset}`): worker → Android `quiet` channel / Bark `level: passive`, "Let calls ring"; (6) **Grouping**: worker က unread ဖတ်ပြီး "Bae (3 new)", Android tag + `notification_count`, Bark `id` = chat. Worker deploy ပြီး. Double-check: failed bubble မှာ double-tap/swipe ပိတ်, Storage empty state, web headless JS error မရှိ, expo-doctor 20/20
- [x] **Web admin dashboard (2026-11-20, uncommitted; rules publish လို):** `src/app/admin.tsx` (web `/admin`, phone frame မပါ; native မှာ "browser မှာဖွင့်"): Overview (accounts / active / reports / sign-up tiles + "Needs attention": build ဟောင်း, alert မချိတ်, unverified, invite-only ပိတ်), Users (email, device+build, last seen, Bark/Android/quiet chips, Reset password / Turn off-on / Delete), Reports (dismiss / reported user ပိတ်), Invites (invite-only toggle — ဖွင့်ရင် လက်ရှိ user + admin email အလိုလိုထည့်), App settings (minBuildTime "Require this build", banner text, worker URL). Admin = Firestore **`config/admins.uids`** = Tun Lin `JpKrb9IzyfQC8U950RWJBs16b1s2` (console ကပဲ ပြင်). Worker `/admin/users|user/disable|user/delete` (isAdmin 60s cache, ကိုယ့် account မပိတ်/မဖျက်ရ; disable = `validSince` နဲ့ session ပါ ရပ်; delete = auth + users/private/blocks + Bark KV, chats ချန်) — deploy ပြီး, admin token နဲ့ စမ်းပြီး (200). Rules: `isAdmin()`, `invited()` (config/invites.enabled + emails, token email lower), `member()` = signedIn && invited → users/stories/chats/messages/media create; reports read/delete admin; config write admin (admins မပါ). Register: rules ငြင်းရင် auth user ပြန်ဖျက် + "invite-only" error. Heartbeat က `users.app {platform, build, buildTime}`. Settings မှာ admin ဆို "Admin Dashboard" row
- [x] **Admin dashboard double-check (2026-11-20):** "Unmatched Route" အကြောင်းရင်း = dev server ကို `CI=1` နဲ့ ဖွင့်ထားလို့ watch/reload ပိတ် (**web dev server ကို `CI=1` မပါဘဲ ဖွင့်ရ**); App settings ရိုက်ကွက် ပြား (column ထဲ `flex:1`) ပြင်; light mode switch off-track မမြင် ပြင်; Users table ခလုတ် ဖြတ်ခံရ → flex columns + min width + horizontal scroll; build "newest" ကို phone build ပဲ (web dev build မပါ); device info ကို `users.apps.{platform}` per-platform (web dashboard ဖွင့်ရင် iPhone info ထပ်မရေး); report reason = label စာသားအတိုင်း. Playwright + custom-token headless render နဲ့ စစ်ပြီး (Overview/Users/Reports/Invites/App settings, light+dark, 420px) JS error မရှိ
- [x] **Double-check (2026-11-20):** **rules ကို Firestore emulator (firebase-tools 15.35.0, `emulators:exec`) နဲ့ test ၂၃ ခု pass** — admin reports/config, config/admins console-only, invite-only on/off (stranger ပိတ်, email case မထိ), live location / scheduled message, media ≥30 ရက် delete + no-op; story `viewers/reactions` update ကို `member()` ပြောင်း (uninvited ပိတ်). Worker admin: ယာယီ test account နဲ့ non-admin 403, ကိုယ့် account ပိတ် 400, turn off → sign-in `USER_DISABLED`, turn on, delete → list ထဲက ပျောက် (test account ဖျက်ပြီး). (service account မှာ `firebaserules.rulesets.test` ခွင့်မရှိ → emulator သုံး)
- [x] **Chat list "Clean iOS" (2026-11-20, uncommitted):** glass card rows → flat rows (border/shadow/radius ဖြုတ်, avatar ကနေ inset hairline, row နောက်ခံ transparent → aurora ဆက်မြင်, pressed = backgroundSelected), unread = ဘယ်ဘက် gutter မှာ accent dot (muted ဆို မပြ), unread bar ဖြုတ်; Greeting က unread / active ရှိမှပဲ ပြ ("all caught up ✨" ဖြုတ်); ("Start a new chat" footer ကို user က ဖြုတ်ခိုင်း — ညာဘက်အပေါ် ✎ icon ပဲ). Bug check: transparent row အောက်က swipe action ခလုတ်တွေ ထိုးပေါ် → ဆွဲနေ/ပွင့်နေချိန် (`onSwipeableOpenStartDrag`→`onSwipeableClose`) row ကို opaque; web မှာ ဆွဲပြီးလွှတ်ရင် chat ပွင့်သွား → will-open/will-close/drag start အချိန် ၅၀၀ms အတွင်း နဲ့ row ပွင့်နေတုန်း tap ကို လျစ်လျူ; Archived row ကိုလည်း flat ပြောင်း. Playwright mouse-drag နဲ့ web မှာ စစ်ပြီး (ဖုန်း native swipe စစ်ရန်ကျန်)
- [x] **Find/fix bugs (2026-11-20):** web settings sub-pages (Storage/Appearance/Starred/Blocked…) မှာ back ခလုတ် မရှိ → settings `_layout` web `headerLeft` = `WebBackButton` "‹ Settings"; Appearance accent swatches ဒုတိယတန်း ကွဲထွက် → 25% cell grid; Settings group နောက်ဆုံး row အောက် separator → card ထဲ `marginBottom: -1` clip. Playwright နဲ့ settings/storage/appearance/starred/chat/contact/new chat render စစ်ပြီး JS error မရှိ
- [x] **Stories logic (2026-11-20, uncommitted; build + rules publish လို):** (1) worker **cron `0 * * * *`** (`scheduled` → `cleanUpStories`: `runQuery` expiresAt < now → `stories/{id}` + `storyMedia/{id}` delete) — deploy ပြီး (Bae ရဲ့ သက်တမ်းကုန် story ၁ ခု ကျန်နေတာ query နဲ့ တွေ့ပြီး); (3) viewer က နောက် story ၂ ခု + နောက်လူရဲ့ ပထမ story photo ကို prefetch (`prefetchStoryPhotos`); (4) **story alerts**: post ပြီး `notifyStoryPosted` → worker `/story-posted` (owner စစ်, chat ရှိသူတွေ, block/`storyAlerts:false`/`mutedStories`/inApp ကျော်, quiet hours silent) Bark `ichat://story/{uid}` / Android `data.story` → `_layout` story viewer; (5) **mute stories**: contacts row bubble ကို ဖိ → Open Chat / Mute Stories (`private/push.mutedStories`), StoriesProvider က ဖျောက်; Settings → **Alert Options** (rename from Quiet Hours: New story alerts toggle + Quiet hours + Muted stories list Unmute); (7) **Story Archive** (`users/{uid}/storyArchive/{id}`, photo = 360px preview ≤80KB `pickStoryImage`, text = text+background; post ပြီးမှ သီးခြားရေး — archive fail ရင်တောင် story တက်) Settings → Story Archive (grid + viewer + Delete). Rules: storyArchive owner-only; emulator test 27/27 pass
- [x] **Stories double-check (2026-11-20):** alert/link ကနေ viewer ဖွင့်ရင် stories load မဖြစ်ခင် `group` null → ချက်ချင်း ပြန်ပိတ် (+ cold start မှာ back စရာမရှိ) → `StoriesProvider.loaded`, load ပြီးမှ "gone" စစ်, spinner, `close()` = canGoBack ? back : replace('/chats'), start index ကို load ပြီးမှ first unseen တွက်; worker `/story-posted` ကို story တစ်ခု တစ်ခါပဲ (KV `story-alerted:{id}` 2 ရက်) — deploy ပြီး; rules comment update. Playwright နဲ့ `/story/{uid}` တိုက်ရိုက်ဖွင့် စစ်ပြီး
- [ ] **Android full-screen incoming call (2026-11-20, uncommitted; Android build + Stream dashboard setup လို):** Stream ringing push → `@stream-io/react-native-callingx` 0.11.7 (Android Telecom: lock screen full-screen, Accept/Decline, ring loop, caller ချရင် ရပ်) + `@react-native-firebase/app|messaging` 26.4.1 (callingx Android က လို). **iOS မှာ ၃ ခုလုံး link မလုပ်** (`react-native.config.js` platforms ios null — free Apple ID မှာ VoIP မရ, RNFB iOS က plist/static frameworks လို); `app.config.js` က SIDELOAD မဟုတ်ရင်ပဲ Stream plugin `{ ringing: true }` (generated `StreamVideoMessagingService` extends expo-notifications service; callingx/expo default service ဖယ်). `src/calls/android-ringing.ts` → `StreamVideoRN.setPushConfig` (provider `firebase`, `skipIncomingPushInForeground`, killed-app `createStreamVideoClient` = auth.authStateReady + worker token), stream-calls.tsx module load မှာ ခေါ်. Device token ကို SDK က RNFB နဲ့ register. Worker: `config/app.androidStreamRinging` true ဆို Android call FCM alert မပို့ (duplicate မဖြစ်) — deploy ပြီး. Double-check: logout / account ဖျက်ရင် `StreamVideoRN.onPushLogout()` (`lib/logout-hooks.ts` → auth `runBeforeLogout`, 8s timeout) — မဟုတ်ရင် logout ပြီးတာတောင် အဲဒီ account ရဲ့ call ring ဆက်လာ; generated Kotlin ↔ callingx 0.11.7 API (`isStreamCallRing/handleMessage/forwardNewToken`) ကိုက်, expo service `open class`, callingx manifest permissions (MANAGE_OWN_CALLS, USE_FULL_SCREEN_INTENT, FGS phoneCall); `npm ci --dry-run` OK; iOS sideload prebuild မှာ callingx/RNFB/voip မပါ. **ကျန်:** Stream dashboard → Push → Firebase provider name `firebase` (service account JSON) ဖန်တီး → `config/app.androidStreamRinging = true`; Android APK build စမ်း (local Android SDK မရှိ)
- [x] **Moments (2026-11-20, uncommitted; build + rules publish လို):** tab အသစ် **Moments** (Chats နဲ့ Settings ကြား; native `photo.stack`, web tab bar 300px; post အသစ်ရှိရင် tab မှာ အစက် — `useNewMoments`, `markMomentsSeen` AsyncStorage). `moments/{id}` {authorId, text ≤1000, photos[{id,width,height,thumb}] ≤9, likes{uid:ts}, commentCount} + `moments/{id}/comments/{id}` + `momentMedia/{photoId}` (1080px base64). Screens: `(tabs)/moments` feed (pagination 15, blocked ကို ဖျောက်, "Share a moment…" bar), `moment/new` (modal: စာ + ပုံ ၉ ပုံ, remove), `moment/[id]` (post + comments, ဖိ = ဖျက်, composer). Card: like ❤️ (+ နာမည်စာရင်း), comment count, ကိုယ့် post ဖျက် (comments+photos ပါ), photo grid 1/2/3 cols + full-screen viewer. Worker `/moment-activity` (like/comment → author ဆီ Bark `ichat://moment/{id}` / Android `data.moment`; like ကို လူတစ်ယောက် post တစ်ခု တစ်ကြိမ် KV; inApp/block/quiet) — deploy ပြီး. Rules: moments read member, create (author, ≤9 photos, စာ/ပုံ တစ်ခုခု), update = ကိုယ့် like key ပဲ / commentCount ±1, delete author; comments create member (moment ရှိမှ), delete commenter or moment author; momentMedia. **Emulator test 43/43 pass**. ⚠️ Storage screen က moments ပုံတွေကို မတွက်သေး
- [x] **Moments bug check (2026-11-20, uncommitted):** post page မှာ ဖျက်ရင် screen ၂ ခု back ဖြစ် → card က back မလုပ်တော့ (screen effect ပဲ); comment + `commentCount` ကို batch တစ်ခုတည်း (count မလွဲ); blocked user comments ဖျောက်; posting လုပ်နေတုန်း Cancel / swipe-down ပိတ်; tab ကို Chats ဘက်ရောက်နေတုန်း post အသစ်ကို "seen" မှတ်မိနေ (tab mounted) → `useFocusEffect`; web phone frame ထဲ photo grid ကျော်ထွက် → `onLayout` width; account ဖျက်ရင် ကိုယ့် moments ပါ ဖျက် (`deleteMyMoments`); **ပုံတင်မရ (user report)** → rules publish ပြီးသား (live စစ်ပြီး), new moment screen ထဲက ActionSheet (modal screen ပေါ်က RN Modal → picker) ဖြုတ်ပြီး Photos / Camera tile တိုက်ရိုက်; error toast မှာ code ပြ (ဖုန်းမှာ အတည်ပြုရန်); **iPhone မှာ ပုံရွေးပြီး မပေါ် (8e124f3)** → emulator မှာ post batch (ပုံ ၉ ပုံ × 900KB) + rules OK ဆိုတော့ client ဘက်; toast က root view မှာ ဆိုတော့ iOS native modal နောက်ကွယ်ရောက် (error မမြင်ရ) → `FullWindowOverlay`; `moment/new` ကို native modal အစား `slide_from_bottom` screen
- [x] **Moment comment replies (2026-11-20, uncommitted):** comment တိုင်းအောက်မှာ **Reply** → composer ပေါ်မှာ "Replying to X ✕", comment doc `replyTo {id, authorId, name}` (rules ပြောင်းစရာမလို — comment keys ကန့်မထား), bubble ထဲ "↪ Name"; worker `/moment-activity` `replyTo` (comment doc ကနေ author ဖတ်) → reply ခံရသူဆီ "replied" alert (`sendMomentAlert`) — **deploy ပြီး**; fix: comment screen KAV offset 64 → `useHeaderHeight()` (notch iPhone မှာ composer keyboard အောက်ရောက်); double-check: ကိုယ့် comment ကို reply ရင် doc ထဲ 'yourself' သိမ်းမိ (တခြားသူက "↪ yourself" မြင်) → နာမည်အမှန်; Android back နဲ့ posting လုပ်နေတုန်း ထွက်ရင် post ပြီးချိန် `router.back()` ထပ် → mounted ref; emulator: comment/reply/delete batch + count OK, +5 ငြင်း
- [x] **New Moment composer redesign (2026-11-21, uncommitted):** user screenshot — ပုံပေါ်ပြီ (picker fix အလုပ်လုပ်) ဒါပေမဲ့ "What's happening?" ရိုက်ကွက် ပျောက် (keyboard ပေါ်ချိန် ScrollView scroll သွားပြီး picker ပြီး ပြန်မဆင်း) → ပုံထည့်ပြီး `scrollTo(0)`, input `scrollEnabled={false}` (auto-grow); layout အသစ်: author row (avatar + နာမည် + "Everyone on iChat" chip), 19pt input "What's on your mind?", ပုံ ၁ ပုံ = အကြီး (aspect clamp) / ၂+ = 3-col square grid + order badge + glass ✕, FadeIn/LinearTransition; keyboard အပေါ် toolbar (Photos / Camera pill, n/9, char counter ≥800), header "Post" accent pill; keyboard ပေါ်ရင် toolbar home-indicator gap ဖြုတ်. web icons `person.2.fill`. ဖုန်းမှာ စစ်ရန်
- [x] **Moments UI 1–12 (2026-11-21, uncommitted; build + rules publish လို):** (1) photo mosaic — 1 = own ratio, 2 = side-by-side tall, 3 = big + 2 stacked, 4 = 2×2, 5+ = 2×2 + "+N"; (2) photo/status card double-tap → ❤️ `HeartBurst` + like (unlike မလုပ်), single tap = viewer (`useDoubleTap` 260ms); (3) feed card အောက်မှာ နောက်ဆုံး comment ၂ ခု (`useRecentComments`, blocked ဖျောက်) + "View all N comments"; (4) liker avatars ၃ ခု + "Liked by You and 2 others"; (5) ၅ ကြောင်း / 280 စာလုံး ကျော် → "See more" (`LinkifiedText numberOfLines`); (6) ပုံမပါ စာတို (≤120, ≤4 ကြောင်း) → gradient status card (id hash, CSS `backgroundImage`); (7) 🗑 → ••• ActionSheet (Copy Text / Delete / Report… → reasons → `reports` `messageId: moment:{id}`); (8) `MomentSkeleton` (pulse) + pull-to-refresh (`useMomentsFeed(..., reload)` re-subscribe); (9) scroll ≥400 ဆင်းနေတုန်း တခြားသူ post → "↑ New moments" pill; (10) compose bar မှာ ကိုယ့် avatar + photo icon; (11) comments thread — reply တွေ root comment အောက် indent (reply-of-reply ပါ, parent ဖျက်ရင် root ဖြစ်), "@Name"; (12) comment double-tap ❤️ / "Like" ခလုတ် + bubble ထောင့်မှာ ❤️ count — **rules: comment `allow update` likes (own key only) → Publish လို**. Emulator: like/unlike OK, အခြားသူ key / text ပြင် ငြင်း, report create OK
- [x] **Moments popover + photo fix (2026-11-21, uncommitted):** ••• ActionSheet (web မှာ phone frame ကျော် browser အပြည့်) → `components/popover-menu.tsx` (button ကို `measureInWindow`, ညာညှိ, အောက်မနေရင် အပေါ်ပွင့်, blur, destructive အနီ, `keepOpen` sub-menu "Report…" → reasons + ‹ back); items: Copy Text / Comments / Delete Moment | Report…. Bug: ကိုယ်တင်လိုက်တဲ့ ပုံ မပေါ် (feed က local write ကို ချက်ချင်းပြ → server မှာ momentMedia မရောက်သေး → getDoc ကျ → failed ကို ပြန်မစမ်း) → `getDocFromCache` အရင် + `useMomentPhoto` retry 1.5s/4s/10s
- [x] **Moment Share (2026-11-21, uncommitted; rules ပြောင်းစရာမလို):** card actions မှာ Like · Comment · ……· **Share** (popover: "Send in a Chat" → `/users?shareMomentId=&shareMomentAuthor=` "Send to…" picker → `shareMomentToChat` (text message + `moment {id, authorId, authorName, text, photoId, thumb, photoCount}`) → chat ဖွင့်; native မှာ "Share Text…" system sheet). Chat bubble: `MomentShareContent` (240px card: ပထမပုံ blur-up / စာ, "X's moment", "View moment ›", ပုံအရေအတွက် badge, time overlay) → tap = `moment/[id]`. Message rule text type က extra field ခွင့်ပြုလို့ publish မလို
- [x] **Moments smart 1–8 (2026-11-21, uncommitted):** Share ကို Like · Comment ဘေး ကပ်; (1) focus ချိန် `getMomentsSeenAt()` cutoff → တခြားသူ post အသစ်မှာ **NEW** badge + အဟောင်းမစခင် "✓ You're all caught up"; (2) **@mention** — comment field မှာ `@` → users စာရင်း (blocked ဖျောက်) → `@FirstName`, comment doc `mentions[]` (စာထဲ ကျန်တာပဲ), highlight; worker `/moment-activity` `commentId` → comment ဖတ် (author = caller စစ်) → mentioned သူတွေဆီ "mentioned you" (author/replied ထပ်မပို့) — **deploy ပြီး**; (3) contact profile **MOMENTS · N** 3-col grid (`components/moments/user-moments.tsx`, `useUserMoments` = where authorId, client sort — composite index မလို, ၉ ခု + Show all); (4) filter chips All / Photos / Mine; (5) **On this day** card (ကိုယ့် moment ၁ နှစ်+ / ၁ လ အရင် ရက်တူ, ✕ = ဒီနေ့ဖျောက် AsyncStorage); (6) ပုံကို ဖိ → popover Save to Photos / View (`saveBase64Photo`, web = download), viewer မှာ ⬇ ခလုတ်; (7) TODAY / THIS WEEK / EARLIER headers; (8) **draft** — မတင်ဘဲ ပိတ်ရင် AsyncStorage (ပုံ ≤2.5MB မှ), ပြန်ဖွင့်ရင် "Your draft is back · Discard", post ပြီးရင် ဖျက်. Rules ပြောင်းစရာမလို
- [x] **User profiles everywhere (2026-11-21, uncommitted):** `user/[id]` — **Message** quick action (`router.dismissTo` chat: chat ကနေဖွင့်ရင် အဲဒီ chat ပြန်, မဟုတ်ရင် chat ဖွင့်; blocked ဆို alert), Search ကို chat ရှိမှ; ကိုယ့် profile (`isMe`) = **Edit Profile** → Settings, PRIVACY (block/report) ဖျောက်, MOMENTS grid ပါ. ဝင်ပေါက်: moment author (ကိုယ်ပါ), comment avatar/name, "Liked by" → likers popover → profile, @mention tap (`comment.mentions` + first name), New Chat စာရင်း ⓘ (`openProfile` in moment-card)
- [x] **Profile redesign (2026-11-21, uncommitted):** `user/[id]` — cover ကို absolute (header နောက်ကွယ်) + avatar ကို `headerHeight + 18` အောက်ချ (header နဲ့ မထပ်), "(You)" / "This is how others see you"; **stats card** Moments · Photos · Voice (နှိပ် = tab ပြောင်း); actions = accent **Message** pill (ကိုယ့်ဆို Edit Profile) + Call / Video / ••• အဝိုင်း; ••• popover = Search in Chat / Mute / Block / Report (PRIVACY card ဖြုတ်; blocked ဆို "You blocked X · Unblock" notice); content = `SharedMediaSection` controlled tabs **Moments | Photos | Voice | Links** (chat မရှိရင် Moments ပဲ, default = moments ရှိရင် Moments), compact empty state; `UserMomentsGrid({moments})`
- [x] **Profile polish + Bio (2026-11-21, uncommitted; rules publish လို):** cover အောက်ခြေ seam (aurora နဲ့ မပျော်) → profile မှာ aurora ဖြုတ်, cover `headerHeight + 260` + ၄ ဆင့် fade → page bg; avatar နှိပ် → အဝိုင်းကြီး 280 modal; **bio** `users/{uid}.bio` ≤100 (Settings → PROFILE → Bio prompt, ဗလာ = deleteField; profile မှာ နာမည်အောက် ၃ ကြောင်း, ကိုယ့်ဆို "+ Add a bio"); rules users create/update `bio` string ≤100 (emulator: set OK, 101 ငြင်း, clear OK, heartbeat OK); moments tiles radius 10 / gap 4
- [x] **Double-check (moments/profile/share, 2026-11-21):** (1) shared-moment message ကို forward ရင် card ပျောက် → `forward.ts` က `moment` ပါ ပို့; (2) profile tab က moments load မပြီးခင် Photos → Moments ခုန် → load နေတုန်း Moments + spinner; (3) Message ခလုတ် `dismissTo` က chat ကို modal ပေါ်ထပ်/ထပ်နေနိုင် → root stack state စစ်: ယခင် route ဒီ chat ဆို back, မဟုတ်ရင် sheet ပိတ်ပြီး push; (4) draft — saved draft မဖတ်ရသေးခင် ပိတ် (dev StrictMode remount ပါ) ရင် ဗလာနဲ့ ဖျက်မိ → `loaded` guard; (5) ဖျက်ပြီးသား moment link (chat card / alert) → "no longer available" toast (ကိုယ်ဖျက်တာဆို မပြ, `wasDeletedHere`). tsc / lint / export / expo-doctor 20/20
- [x] **EAS Update setup (2026-11-27, uncommitted; build အသစ်တစ်ခါ လို):** `expo-updates` ~58.0.23, `eas init` (owner tunlin4621), channel `production` ဖန်တီးပြီး, `src/lib/app-updates.ts` + Settings APP row; `npx expo install --fix` → expo 58.1.0 + patch ၉ ခု (doctor 20/20, npm ci OK); prebuild စစ်ပြီး — iOS sideload `Expo.plist` / Android manifest မှာ URL + channel + runtime 1.0.0 ပါ. build `e041568` (iOS + Android) install ပြီး; **test update ပို့ပြီး** (2026-11-27, group `cd3f9cf2`, runtime 1.0.0, iOS + Android) — ✅ **ဖုန်းမှာ ရောက်ပြီ** (user အတည်ပြု; Settings footer "update 27 Nov …"). နောက်ပိုင်း JS ပြောင်းရင် `eas update` ပဲ
- [x] **Moment post stuck fix + voice playlist (2026-11-28, uncommitted; OTA ok — native မပြောင်း):** (bug) Post နှိပ်ပြီး server ack စောင့်နေချိန် Cancel / swipe ပိတ်ထားလို့ ပုံကြီး/network နှေးရင် screen ထဲ ပိတ်မိ → draft အရင်သိမ်း → `postMoment` ကို နောက်ကွယ်မှာ ဆက်တင် → ချက်ချင်း back (feed က latency compensation နဲ့ ချက်ချင်းပြ); အောင်ရင် draft ဖျက် + "Moment shared", ကျရင် "saved as a draft" toast; (8) **voice playlist** `lib/voice-queue.ts` — chat ထဲ voice တစ်ခု ပြီးရင် နောက် voice (createdAt နောက်ဆုံး မဟုတ်တဲ့ အနီးဆုံး) အလိုလို ဖွင့်, တစ်ခုဖွင့်ရင် ကျန်တာ ရပ်, download မပြီးသေးရင် ပြီးတာနဲ့ ဖွင့် (`AudioContent sentAt`; profile Voice tab မပါ)
- [x] **What's New card (2026-11-28, uncommitted; OTA ok):** `constants/changelog.ts` (28 Nov / 27 Nov / 21 Nov entries) + `WhatsNewHost` (SignedInOverlays, seen id ≠ latest ဆို မမြင်ရသေးတာတွေ ပြ, "Got it" → seen မှတ်) + Settings → APP → **What's New** row (web မှာလည်း)
- [x] **Update flow v2 (2026-11-28, uncommitted; OTA ok, `NEVER` က နောက် build):** changelog → `changelog.json` (build 1/2/3, emoji အစား SF icon + tint), release notes sheet (sparkles badge, Build pill, tinted icon squares), Check for Updates = notes အရင် → Install / Not Now, app ဖွင့်ချိန် quiet check, version = **Build N** (Settings footer / What's New row)
- [x] **Bug sweep (2026-11-28, uncommitted; OTA ok):** (1) changelog build မတိုးမိရင် update ကို "up to date" ပြပြီး ဘယ်တော့မှ မရောက် (auto-download ပိတ်ထားလို့) → build မတိုးလည်း update ပြ ("A new version is ready"); (2) What's New + Update card တစ်ပြိုင်နက် (iOS modal တစ်ခုပဲ) → notifier က What's New ပိတ်မှ (4s delay + `isWhatsNewShowing`); (3) web URL တိုက်ရိုက် / refresh ပြီး Done·Cancel → GO_BACK error → `lib/nav.ts goBack(fallback)` (users, user/[id], moment/new, story/new); (4) outbox saved copy ပျက်ရင် screen တွေကို မအသိပေး → notify; (5) account အသစ် onboarding ကြား What's New / update card ပေါ် → new account = seen အဖြစ်မှတ်, notifier onboarding ပြီးမှ
- [x] **Android OTA စစ်ပြီး (2026-11-28):** APK `e041568` (artifact download) ထဲ `libexpo-updates.so`, `assets/app.manifest`, manifest meta-data (ENABLED, URL `u.expo.dev/95256ccb…`, channel header `production`, CHECK_ON_LAUNCH ALWAYS), resources runtime `1.0.0` ပါ; `u.expo.dev` ကို `expo-platform: android` + runtime 1.0.0 နဲ့ မေးတော့ Build 3 (`ae7e888`) update ပြန်ပေး — manifest `extra.expoClient.extra.build/changelog` ပါ (release notes before install အလုပ်လုပ်); changelog icon ၁၂ ခုလုံး Ionicons map ရှိ
- [x] **Android build fix (2026-11-20):** Actions `Manifest merger failed` — `com.google.firebase.messaging.default_notification_color` ကို expo-notifications (app) `@color/notification_icon_color` နဲ့ RNFB messaging (lib) `@color/white` နှစ်ခုလုံး သတ်မှတ် → `plugins/with-firebase-manifest-fix.js` (`tools:replace="android:resource"`), `app.config.js` plugins စာရင်း **ရှေ့ဆုံး** (manifest mods က နောက်ဆုံးထည့်တာ အရင် run လို့). Library manifest အားလုံးကို app manifest နဲ့ meta-data / application attribute တိုက်စစ် — ကျန် conflict မရှိ
- [ ] **Build #4 (`d544879`)** — UI v3 / stories / enterprise / aurora / smart pass အားလုံးပါ; `expo-blur` native module အသစ်ကြောင့် build အသစ်လို → Actions Run workflow → Impactor နဲ့ ဖုန်း ၂ လုံး install
- [ ] **Build #3 (`adf0b48`)** — Actions မှာ Run workflow → Impactor နဲ့ ဖုန်း ၂ လုံး install → call / header / keyboard / hold-to-record / photo viewer / location စမ်းရန်
- [ ] **Firestore rules ကို ပြန် Publish ရန်** — `call`/`location` types + `stories`/`storyMedia` + story `reactions` (user က stories ကို publish ပြီး; reactions update ပြီးနောက် ထပ် publish လုပ်မလုပ် မသေချာ)
- [ ] Stream secret **rotate** (dashboard regenerate → `wrangler secret put STREAM_API_SECRET`)
- [ ] (optional) Web push: VAPID key → `webPushVapidKey`; `FIREBASE_SERVICE_ACCOUNT` secret; `npm run deploy:web`
- [ ] Workflow ထဲ actions v4 → Node 24 compatible version update (Node 20 deprecation warning)
- [ ] မလုပ်ရသေးတဲ့ feature: မြန်မာဘာသာ UI, Face ID app lock, long-press chat preview (group chat — user က မထည့်ဖို့ ဆုံးဖြတ် 2026-11-28)
- [ ] အနာဂတ် ($99 ဝယ်ရင်): EAS build, push (Expo), CallKit/VoIP ringing (`@stream-io/react-native-callingx` + `@react-native-firebase/*`), App Store/TestFlight

## 11. သိထားရမယ့် gotchas

- App ဖွင့်ရင် Firebase Auth က saved login ကို Google server နဲ့ reload စစ်တယ် (RN timeout **60s**) → mobile data နှေး/ပိတ်ရင် splash မှာ ရပ် → ၃s ကျော်ရင် `ConnectingScreen` ပြ (Mobile Data ခွင့်ပြုချက် / VPN hint)
- Firestore က RN မှာ default WebChannel နဲ့ "Could not reach backend" ဖြစ် → `experimentalForceLongPolling` (lib/firebase.ts)
- React Compiler lint: reanimated shared values ကို `.set()/.get()` သုံး; effect ထဲ sync setState မလုပ်
- Typed routes က `(tabs)/chats/index` ကို `/chats/index` လို့ ထုတ်တယ် → `'/chats' as Href` cast သုံး
- Stream SDK ကို top-level import လုပ်ရင် Expo Go crash → `calls-provider.native.tsx` က `require()` lazy
- `.web.tsx` / `.native.tsx` platform files သုံးထားတယ် (icon, phone-frame, web-header, push, calls)
- Windows: `gh` CLI မရှိ; Python ရှိ (multi-line patch တွေကို scratchpad ထဲ `.py` ရေးပြီး run); heredoc quoting သတိ
- Git: Windows LF→CRLF warning တွေ ပုံမှန်; commit message အဆုံးမှာ `Co-Authored-By` ထည့်
- `git push` / commit ကို user က ပြောမှ လုပ် (ဒီ project မှာ user က များသောအားဖြင့် "push" လို့ ပြောတယ်)
