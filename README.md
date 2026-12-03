# Fence Planner Pro

> **Languages:** English | [Español](docs/i18n/README.es.md) | [Português (Brasil)](docs/i18n/README.pt-BR.md) | [Français](docs/i18n/README.fr.md) | [Deutsch](docs/i18n/README.de.md) | [Italiano](docs/i18n/README.it.md) | [日本語](docs/i18n/README.ja.md) | [한국어](docs/i18n/README.ko.md) | [简体中文](docs/i18n/README.zh-CN.md) | [हिन्दी](docs/i18n/README.hi.md) | [Bahasa Indonesia](docs/i18n/README.id.md) | [Türkçe](docs/i18n/README.tr.md) | [العربية](docs/i18n/README.ar.md)

A fence take-off for contractors: post spacing, post holes, concrete, materials and
cost, for five fence types, in metric and imperial, with the frost line for all
50 states.

Everything is free. There is no subscription, no purchase and no account
required to do the estimating — an account only syncs your projects and your
price book between devices.

- Web app: https://fence-planner.web.app
- Android: package `app.fenceplanner.pro`

![The calculator](e2e/screenshots/01-calculator-desktop.png)

## What it does

The engine works out, for a run of fence:

- **Post spacing and count.** Line, end, corner and gate posts, with the
  spacing trimmed when the material, the wind exposure or the height demands
  it, and every trim explained.
- **Holes.** Diameter, embedment and depth per post type, against the frost
  line for the state, with a gravel drainage base.
- **Concrete.** Volume, the number of bags to buy, and the allowance for
  spillage.
- **Materials.** Boards, rails, panels, mesh, fabric, hardware, tie wire,
  tension bars — each with the dressed width used rather than the nominal one.
- **Cost.** A low-high range per line from a dated price guide, with the source
  and date on every price.

Five fence types: wood privacy, wood picket, chain link, vinyl, post and rail.

Around the engine:

- **A PDF quote.** A branded take-off with the hole schedule, the materials and
  the cost, shared from the phone.
- **Your own price book.** Your prices, your supplier, your labour rate. It
  follows your account, so it works on every device.
- **Compare projects.** Two to four side by side, with what differs.
- **What if.** The cost at other spacings, other heights, with or without
  labour. Each row is another run of the engine, so it is arithmetic.
- **A shopping list.** The materials as a CSV, to take to the yard.
- **Measure from a photo.** The phone counts the posts itself when it can, so
  the photo stays on the device and the feature is free. When it is not sure,
  a vision model on the server takes a look. You confirm the numbers either
  way.
- **An AI advisor.** Describe the job in plain English and it thinks it through
  with you: what the estimate says, what might change it, and what to ask the
  customer before you order. Ask it follow-ups and it keeps the context.
- **It works with no signal.** The app is cached, so it opens in a yard with
  no bars and the estimate still calculates. Everything above except the two
  AI features works offline.

None of that needs an account. An account only syncs your projects and your
price book between devices.

![Your price book](e2e/screenshots/08-price-book.png)

## Running it

### The web app

```bash
npm install
npm run dev            # http://localhost:5173
npm run build          # type check and build into dist/
npm run preview        # serve the build on http://127.0.0.1:4173
```

### The tests

```bash
npm run lint           # ESLint, src and e2e
npm run typecheck      # tsc, app and node projects
npm test               # 149 unit tests (vitest)
npm run e2e            # builds, then the end-to-end tests (playwright)
```

The end-to-end suite starts its own preview server, so it always runs against a
fresh build. Two of the tests call the real AI against the deployed functions:
the advisor answers a question, and the photo tool reads a fence. They cost a
fraction of a cent each. The rest need an account:

```bash
$env:FIREBASE_ADMIN_KEY_PATH = "path\to\service-account.json"
$env:E2E_PASSWORD = "the password of the e2e account"
```

Without those two the account tests skip and the rest still run.

### The cloud functions

```bash
npm --prefix functions install
npm --prefix functions run build
npm run deploy:functions
npm run deploy:rules       # firestore rules and indexes
npm run deploy:hosting
```

The functions read their configuration from `functions/.env` (copy
`functions/.env.example`). Nothing in it is secret: the function's own service
account provides the credentials.

### The local emulator suite

```bash
npm run emulators
```

### Android

```bash
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug      # or: build-release.cmd
```

`android/build-release.cmd` builds the signed release bundle. The keystore and
its properties are kept out of git; `android/keystore.properties` points at
them.

## The Android emulator

```bash
# The SDK manager installs into ANDROID_SDK_ROOT. Use D: - C: is often short.
sdkmanager --sdk_root="D:\Android\Sdk" emulator "system-images;android-35;google_apis_playstore;x86_64"

# The AVD goes on D: too, or it fills C: up with its disk image.
set ANDROID_AVD_HOME=D:\android-avd
avdmanager create avd -n fpp35 -k "system-images;android-35;google_apis_playstore;x86_64" -d pixel_7 -p "D:\android-avd\fpp35"

set ANDROID_SDK_ROOT=D:\Android\Sdk
set ANDROID_AVD_HOME=D:\android-avd
emulator -avd fpp35 -no-window -no-snapshot -no-audio -gpu swiftshader_indirect
```

Then, once `adb devices` shows the device as `device` rather than `offline`:

```bash
adb shell am start -n app.fenceplanner.pro/.MainActivity
adb exec-out screencap -p > shot.png
```

Two things to know:

- The **adb server has to be running before the emulator starts**, or the device
  sits at `offline` for ever. `adb kill-server` then `adb start-server` fixes it.
- The emulator's **Play Store has no in-app billing service**, which is why
  the app on it reports that Play is unavailable. Nothing else needs Play.

## Firebase

Project `maani-apps` (number `873321321204`). It is shared with Tile Planner
Pro and Footprint, and this app has its own resources inside it.

| | |
|---|---|
| Hosting site | `fence-planner` — https://fence-planner.web.app |
| Firestore database | `fence` |
| Auth tenant | `fence-planner-py4om` |
| Functions codebase | `fence` |
| Web app | `1:873321321204:web:20591f117454f6e721c4a1` |
| Web API key | `AIzaSyDj-8Hw2H4HGe4IiLVLCMI60_Jmp-001kE` |
| Android app | `1:873321321204:android:0bca536b7c33f26021c4a1` |
| Upload key SHA-1 | `1C:98:4D:FE:DE:E6:F0:E4:12:8F:08:F6:31:FC:5B:A6:E0:50:53:F4` |

The web API key is restricted to the Firebase APIs the app calls, and to the
origins the app is served from. It is bound to the web app, so **a
server-side script that calls Firebase Auth with it needs the
`x-firebase-gmpid` header** or it is told "API key not valid".

The tenant is what gives this app its own accounts. A user made in Tile
Planner Pro is not a user here, and the rules refuse a token from another
tenant even if it somehow reached this database.

The Android app also needs the **Play App Signing SHA-1**, which only exists
once the app is in the Play Console. See below.

## The Gemini models

Two features use a model: the photo measurement and the AI advisor. They share
one client, in `functions/src/gemini.ts`.

Two things are easy to get wrong and cost an afternoon:

- **Use the global endpoint.** `aiplatform.googleapis.com` with
  `locations/global`. The regional endpoints answer *"this model is not
  available to your project"* for models the project can perfectly well use,
  which reads like a permissions problem and is not one.
- **`gemini-2.5-flash` is retired for new users.** The model list still shows
  it, so it looks valid, and every call fails.

So the models are a **list, tried in order**, and one that is retired, over
quota or busy is skipped for the next:

```
GEMINI_MODEL=gemini-3.8-flash,gemini-3.1-flash-lite,gemini-3.5-flash
```

The Vertex AI SDK is not used: it builds its URL from the location and so
cannot express the global endpoint, and it is past its own removal date. The
call is made directly with the auth client the Play API used.

## What the AI costs, and what stops it running up a bill

Nobody needs an account to use the AI, so the guards are the only thing
between the internet and your Vertex AI bill. There are three layers, and
they are checked **before** the model is called — Google does not charge for a
request that does not answer with a 200, so every refusal is free.

| | | |
|---|---|---|
| **The daily budget** | 2,000 advisor calls and 400 photos a day, across everyone. The hard ceiling. |
| **The per-address allowance** | 40 advisor calls and 10 photos a day from one address. The address is salted and hashed, so the counters are not a list of visitors' addresses. |
| **App Check** | Off until there is an App Check key. Turn it on with `AI_ENFORCE_APP_CHECK=1` and a request without a valid token is refused before the function runs. |

The counters live in Firestore and are incremented **in a transaction**, so two
calls arriving together cannot both slip past the cap. They are in
`functions/.env`:

```
AI_DAILY_BUDGET_ADVISOR=2000
AI_DAILY_BUDGET_PHOTO=400
AI_PER_ADDRESS_ADVISOR=40
AI_PER_ADDRESS_PHOTO=10
AI_ADDRESS_SALT=fence-planner-pro
```

At the published price for Gemini 3.8 Flash on the global endpoint, that
budget is about **$5 a day**. The prices double on 1 January 2027, so halve the
budget then, or raise it if the demand is there.

The photo path is free in the normal case: the phone counts the posts itself
and the photo never leaves the device. Only an unsure count reaches the model.

## If you want billing back

The app used to sell a Pro tier through Google Play. It does not any more, and
none of that code is in the tree. If you want it, `git revert` the commit that
took it out, and then the Play Console work is:

1. **Create the app** in the Play Console for the package
   `app.fenceplanner.pro`.
2. **Upload the upload key's certificate** (from `android/keystore.properties`).
   Google Play signs the app with its own key.
3. **Read the Play App Signing SHA-1** — Play Console → Setup → App integrity →
   App signing key certificate → SHA-1. Add it to the Firebase project under
   the **Android app**, then regenerate the config:
   `npx firebase apps:sdkconfig ANDROID <appId> -o android/app/google-services.json`
   and rebuild. A device without both SHA-1s registered gets no working
   Firebase session.
4. **Create the in-app product** `pro_lifetime`, one time, and **publish** it.
   A draft product cannot be bought and `queryProductDetails` returns nothing
   for it.
5. **Invite the service account** — Play Console → Users and permissions →
   Invite users — `firebase-adminsdk-fbsvc@maani-apps.iam.gserviceaccount.com`
   with **View financial data** and **Manage orders and subscriptions**.
6. **Test a purchase.** The Play Console has no dummy cards, so it is done
   with the app on internal testing, the product published, and the buying
   account added under Settings → License testing.

## Where the prices come from

Every price in the guide is a range with a source and a date, shown in the app
and in the PDF. The main source is the Visual Fence Pro contractor cost guide
(24 May 2026), cross-checked against the DIY Concrete Calculator and a few
published fence calculators.

Some rows have no published source and are marked **Estimate** in the price
book. The price book is there so you can replace them with your own prices,
including your labour rate: there is no published rate for a crew, so the guide
carries a placeholder and your book carries yours.

## The code

```
src/
  engine/        the calculation. No React, no Firebase.
  data/          the price book, the presets and the frost depths.
  state/         the calculator's state.
  auth/          Firebase Auth.
  lib/           projects, the price book, the PDF, the comparison, the what-if.
  lib/ai/        the AI: the interfaces, and the on-device and cloud answers.
  pages/         calculator, projects, compare, price book, what if, advisor,
                 account, camera.
  components/    the input panel, the results, the diagrams, the ui kit.
functions/       the Cloud Functions: the profile, the photo tool, the advisor,
                 and the budget that keeps the AI inside its limits.
android/         the Capacitor app.
e2e/             the Playwright tests and the screenshots.
```

The engine knows nothing about Firebase, which is why it is the part with the
most tests.

The AI sits behind an interface (`src/lib/ai/types.ts`), so the app does not
know whether an answer came from the phone or from the cloud. That is what
lets the on-device measurement stand in for the model, and what would let an
on-device language model stand in for the advisor later.

## Known limitations

- **The advisor is a second opinion.** It reads the estimate on screen and
  argues about the job. It is not a quote, it does not know your prices, and it
  costs a model call every time you ask.
- **The photo tool counts, it does not measure.** The phone finds the posts it
  can see and says how sure it is; the length still comes from the spacing you
  confirm. A photo cannot give scale on its own.
- **Every signed-in account syncs to Firestore.** There is no tier, so the
  storage comes out of the project's quota. The model calls are bounded by the
  budget above.
- **Prices expire.** The guide is dated. The app says so, and the price book
  is there so you can use your own.
