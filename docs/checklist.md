# iChat — လုပ်ပြီးသား / လုပ်ရမယ့် အဆင့်များ

> Last updated: **2026-11-29** · App **Build 12** · native build: iPhone `ios-b16`, Android `android-b11` (commit `c066da5`)
>
> ✅ = ပြီးပြီ · ⬜ = လုပ်ရန် · ⚠️ = အစဉ်အတိုင်း လုပ်ရမယ်

---

## ✅ ၁။ လုပ်ပြီးသား အဆင့်များ

### Code (GitHub ပေါ် push ပြီး)
- ✅ **Build 11 "Closer together"** (`df73d11`)
  - 💗 **Thinking of You**: chat ထဲက attach menu နဲ့ profile က heart ခလုတ်ကနေ ပို့ပါတယ်။ လက်ခံသူဘက်မှာ heart effect၊ တုန်ခါမှုနဲ့ card တစ်ခု ပေါ်ပါတယ်။
  - ✨ **You & them**: profile → ••• → "You & …" မှာ စာရင်းအင်း စာမျက်နှာ ပြပါတယ်။ ပထမဆုံးစာ၊ ဘယ်သူ ပိုပြောလဲ၊ emoji၊ streak၊ လအလိုက် ပြပါတယ်။
  - 🏠 **Safe Arrival**: Settings → Safety မှာ setup လုပ်ပါ။ အိမ်ပြန်ရောက်ရင် ရွေးထားတဲ့သူတွေဆီ "I got home safely" ပို့ပါတယ်။
  - 🪫 **Low battery status**: battery 20% အောက်ရောက်ရင် တစ်ဖက်လူရဲ့ chat header မှာ ပြပါတယ်။
- ✅ **Build 12 "Moments for just a few"** (`981462a`, `b9bc94e`)
  - 🔒 Moment ကို ရွေးထားတဲ့သူတွေကိုပဲ ပြလို့ရပါပြီ။
  - ⌨️ New Moment မှာ Photos / Camera ခလုတ်တွေကို keyboard က မကွယ်တော့ပါဘူး။
  - Private moment ထဲက @mention / comment တွေက audience ထဲက လူတွေဆီပဲ ရောက်ပါတယ်။ ဒါကို app မှာရော worker မှာရော ကာထားပါတယ်။
- ✅ Bug fix တွေ ပြင်ပြီးပါပြီ။ GitHub Actions ကိုလည်း Node 24 သို့ ပြောင်းပြီးပါပြီ (`34b5c7f`)။
- ✅ **One-tap update** (`c066da5`): workflow Run တိုင်း GitHub Releases ထဲ အလိုလို တင်ပေးပါတယ်။
  - Android: Obtainium အတွက်
  - iPhone: SideStore source အတွက်

### Native build (GitHub Actions)
- ✅ iOS build #15 နဲ့ Android build #10 (`b9bc94e`) အောင်ပြီးပါပြီ။
- ✅ iOS build #16 နဲ့ Android build #11 (`c066da5`) အောင်ပြီးပါပြီ။ Releases ထဲ ရောက်နေပါပြီ:
  - `android-b11` → `iChat.apk` (58 MB)
  - `ios-b16` → `iChat.ipa` (26 MB)
  - `ios-source` → `source.json` (SideStore source၊ ✔ စစ်ပြီး)

---

## ⬜ ၂။ လုပ်ရမယ့် အဆင့်များ (အစဉ်အတိုင်း)

### ⬜ အဆင့် 1 — Cloudflare Worker deploy
Lock screen alert မှာ "💗 Thinking of you" / "🏠 I got home safely" စာ ပေါ်ဖို့နဲ့ private moment mention ကာကွယ်ဖို့ ဒီအဆင့် လိုပါတယ်။
```powershell
cd E:\Depolyment\ios\ichat\worker
npx wrangler logout
npx wrangler login        # layoungaway41@gmail.com နဲ့ ဝင်ပါ
npx wrangler whoami       # account မှန်မမှန် စစ်ပါ
npx wrangler deploy
```
- `KV namespace not found` error ပေါ်ရင် account မှားနေတာပါ။ logout / login ကို ပြန်လုပ်ပါ။

### ⬜ အဆင့် 2 — ဖုန်းတွေမှာ build အသစ် ထည့်ပါ

**📱 iPhone — နည်း A: Impactor** (Linux မှာ လုပ်ခဲ့တဲ့အတိုင်း၊ Windows မှာလည်း ရပါတယ်)
1. Windows စက်မှာ **iTunes** (Apple website version) ကို ထည့်ပြီး တစ်ခါ ဖွင့်ပါ: https://www.apple.com/itunes/download/win64
2. **Impactor Windows version** ကို ထည့်ပါ: https://github.com/khcrysalis/Impactor/releases
3. `iChat.ipa` ကို download လုပ်ပါ: https://github.com/tunlin46213/ichat/releases/download/ios-b16/iChat.ipa
4. iPhone ကို USB နဲ့ **အရင်** ချိတ်ပါ → ဖုန်းမှာ **Trust** နှိပ်ပါ → Impactor ကို ဖွင့်ပါ။
5. Apple ID **အရင်သုံးခဲ့တဲ့ ID အတိုင်း** ဝင်ပါ → `iChat.ipa` ကို ထည့်ပါ → **Install** နှိပ်ပါ။ App ဟောင်းပေါ် update ဖြစ်ပြီး data မပျောက်ပါဘူး။

**📱 iPhone — နည်း B: SideStore** (USB မလိုဘဲ ဖုန်းပေါ်ကပဲ update / refresh လုပ်ချင်ရင်)
1. 📱 iPhone မှာ App Store ကနေ **LocalDevVPN** ကို ထည့်ပါ။
2. 💻 Windows စက်မှာ iTunes နဲ့ **iloader** (https://iloader.app) ကို ထည့်ပါ။
3. 🔌 USB နဲ့ ချိတ်ပါ → iloader မှာ Apple ID နဲ့ ဝင်ပါ → **SideStore** ကို install လုပ်ပါ။ ဒါ တစ်ကြိမ်ပဲ လုပ်ရပါတယ်။
4. 📱 LocalDevVPN → **Connect** → SideStore → **Sources → +** မှာ ဒီ link ကို ထည့်ပါ:
   ```
   https://github.com/tunlin46213/ichat/releases/download/ios-source/source.json
   ```
5. iChat → **Get** နှိပ်ပါ။ နောက်ပိုင်း **My Apps** မှာ **Update** ခလုတ် ပေါ်လာပါမယ်။
- ⚠️ iChat က သီးခြား app အသစ်အဖြစ် တက်လာရင် အသစ်မှာ sign in ဝင်ပြီးမှ ဟောင်းကို ဖျက်ပါ။ Chat တွေနဲ့ moment တွေ မပျောက်ပါဘူး။

**🤖 Android — Obtainium**
1. Obtainium ကို ထည့်ပါ: https://github.com/ImranR98/Obtainium/releases
2. **Add App** → `https://github.com/tunlin46213/ichat` ထည့်ပါ → **Add** → **Install** နှိပ်ပါ။
3. နောက်ပိုင်း build အသစ်ထွက်ရင် notification ပေါ်လာပါမယ် → **Update** နှိပ်ပါ။
- Obtainium မသုံးချင်ရင် `iChat.apk` ကို တိုက်ရိုက် download လုပ်ပြီး install လုပ်လို့လည်း ရပါတယ်: https://github.com/tunlin46213/ichat/releases/download/android-b11/iChat.apk

**✔ Install ပြီးရင် ဖုန်းတိုင်းမှာ စစ်ပါ**
- ⬜ Settings → What's New = **Build 12**
- ⬜ Settings → Safety → **Share Low Battery** ဖွင့်လို့ ရရပါမယ်။ "Needs the newest iChat install" ပေါ်နေရင် build အသစ် မဝင်သေးပါ။

### ⬜ အဆင့် 3 — OTA update (မလိုရင် ကျော်ပါ)
ဖုန်း ၃ လုံးလုံး အဆင့် 2 ကို လုပ်ပြီးသားဆိုရင် **မလိုပါ**။ Build 12 က native build ထဲမှာ ပါပြီးသားပါ။ Build ဟောင်းနဲ့ ကျန်နေတဲ့ ဖုန်းရှိမှ ဒါကို run ပါ:
```powershell
cd E:\Depolyment\ios\ichat
npx eas-cli update --channel production --environment production --message "Build 12: Moments for just a few"
```
- Expo login လိုရင် **tunlin4621** account နဲ့ ဝင်ပါ (`npx eas-cli login --browser`)။

### ⬜ အဆင့် 4 — Firestore rules Publish ⚠️
⚠️ **ဖုန်း ၃ လုံးလုံး Build 12 ရောက်ပြီးမှ** လုပ်ပါ။ App ဟောင်းကနေ rules အသစ်ကို သုံးရင် Moments feed မှာ error တက်ပါမယ်။
1. https://console.firebase.google.com/project/ichat-2a37f/firestore/rules ကို ဖွင့်ပါ။
2. `firestore.rules` ဖိုင်ထဲက စာ **အကုန်** ကို copy လုပ်ပြီး paste လုပ်ပါ → **Publish** နှိပ်ပါ။
3. ဖုန်းမှာ Moments tab ကို ဖွင့်ကြည့်ပါ။ Error မပေါ်ရင် ပြီးပါပြီ။
- Publish မလုပ်မချင်း private moment တွေကို technically ဖတ်လို့ ရနေဆဲပါ။

### ⬜ အဆင့် 5 — စမ်းကြည့်ရန်
- ⬜ Private moment တစ်ခု တင်ပြီး ရွေးမထားတဲ့သူရဲ့ ဖုန်းမှာ **မမြင်ရ** ကြောင်း စစ်ပါ။
- ⬜ Thinking of You ပို့ပြီး တစ်ဖက်ဖုန်းမှာ heart effect နဲ့ lock screen alert ပေါ်ကြောင်း စစ်ပါ။
- ⬜ Safe Arrival: Home ကို set လုပ်ပြီး အပြင်ထွက်ပါ → ပြန်ရောက်ရင် app ကို ဖွင့်ပါ → message ရောက်ကြောင်း စစ်ပါ။

### ⬜ အဆင့် 6 — သန့်ရှင်းရေး (optional)
```powershell
cd E:\Depolyment\ios\ichat
git restore CLAUDE.md     # ဖျက်ထားသလို ဖြစ်နေတဲ့ ဖိုင်ကို ပြန်ယူပါ
```

---

## 🔁 ပုံမှန် လုပ်ရမယ့်အရာ
- **iPhone ၇ ရက်တစ်ခါ refresh**
  - Impactor သုံးရင် USB နဲ့ ပြန် install လုပ်ပါ။
  - SideStore သုံးရင် LocalDevVPN ဖွင့်ထားရင် အလိုလို refresh လုပ်ပါတယ်။ ကိုယ်တိုင် လုပ်ချင်ရင် **Refresh All** ကို နှိပ်ပါ။
- **Feature အသစ် (JS)**: Claude က code ရေးပေးပါမယ် → "push" လို့ပြောပါ → `eas update` ကို run ပါ။
- **Native ပြောင်းလဲမှု**: Actions မှာ workflow ၂ ခုကို **Run workflow** နှိပ်ပါ → ဖုန်းမှာ Obtainium / SideStore ကနေ **Update** နှိပ်ပါ။

## ⏳ နောက်မှ လုပ်ဖို့ စဉ်းစားထားတာ
- Build 13 အကြံပြုချက်: AI translate / summary (Cloudflare Workers AI)၊ streak၊ Remind me၊ voice speed
- Android full-screen incoming call ကို စမ်းရန်: Stream dashboard → Firebase provider → `config/app.androidStreamRinging = true`
- Face ID / Passcode app lock၊ မြန်မာဘာသာ UI၊ Safe Arrival background (native build လို)
