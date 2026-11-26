# Fence Planner Pro

A fence take-off for contractors: post spacing, post holes, concrete, materials and
cost, for five fence types, in metric and imperial, with the frost line for all
50 states.

The calculator is **free and complete**. Pro is $24.99, once, and buys the
workflow around it: cloud sync, a branded PDF quote, your own price book,
installed labour, measurement from a photo, an AI advisor, and side-by-side
comparison of projects.

- Web app: https://app1-9a6c0.web.app
- Android: package `app.fenceplanner.pro`, in-app product `pro_lifetime`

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

![The Pro screen](e2e/screenshots/08-pro.png)

## The Pro features

| | |
|---|---|
| **Unlimited projects, synced in the cloud** | Follows the account to any device. |
| **PDF quote** | Branded take-off, hole schedule and cost, shared from the phone. |
| **Your own price book** | Your prices, your supplier, your labour rate. Synced. |
| **Custom waste allowance** | Per project, not a global default. |
| **Measure from a photo** | A vision model counts the posts and judges the fence; you confirm before it is used. |
| **AI advisor** | Describe the job in plain English and it thinks it through with you. |
| **Compare projects** | Two to four, side by side, with what differs. |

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
npm test               # 158 unit tests (vitest)
npm run e2e            # builds, then 25 end-to-end tests across three browser profiles
```

The end-to-end suite starts its own preview server, so it always runs against a
fresh build. Some of it needs a Firebase project and an account:

```bash
$env:FIREBASE_ADMIN_KEY_PATH = "path\to\service-account.json"
$env:E2E_PASSWORD = "password for the e2e account"
```

Without those two the purchase tests skip and the rest still run. The purchase
test signs in with an account the admin SDK manages, fakes Google Play at the
Capacitor bridge and stubs the verification function at the network, so it
checks the contract between the app and the server without a real purchase.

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

## Running without Google Play

The billing service sits behind an interface, so the app can be developed and
demonstrated without a Play account, a published product, or a phone.

```bash
npm run dev        # the mock is on in the dev server, always
```

The Pro page grows a **mock billing panel** while it is on, with buttons for
the three things a purchase can do: succeed, be cancelled, or fail. A `Mock`
badge sits in the header, so a mocked build is never mistaken for the real
thing.

To get the mock into a build — which is the only way to walk the purchase
flow on an emulator, because the Play Store on an emulator cannot do in-app
billing at all:

```bash
VITE_MOCK_BILLING=1 npm run build        # Play is faked
VITE_MOCK_VERIFICATION=1 npm run build   # and the server's answer is faked too
```

With the verification faked as well, a purchase really does unlock Pro in the
app. That is a development convenience and nothing more: **the mock fakes
Google Play, never the entitlement.** The server still checks every purchase
with Google, and the Pro state is a claim only the server can set. A release
build cannot carry the mock at all — `import.meta.env.DEV` folds to false,
the dead branch is dropped, and `npm run check:release` fails the build if
the mock is in `dist/` anyway.

## The Android emulator

The emulator is worth having: it is how the "Billing is not ready" bug was
found, which would have failed on every real phone.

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

- The **Play Store image cannot do in-app billing**. The app reaches the
  billing client and Play reports *"In-app billing API version 3 is not
  supported on this device"*, which is what the emulator's Play Store says.
  A real device with a real Play account is needed for the last mile.
- If the device shows as `offline`, the adb server was not running when the
  emulator started. `adb kill-server` then `adb start-server` fixes it.

## Firebase

Project `app1-9a6c0` (number `333602958668`).

| | |
|---|---|
| Web app | `1:333602958668:web:7ce1349426250f5037b3e9` |
| Web API key | `AIzaSyD4RapIPVd1ZpXVpQpMQ60hpeSmbMI_eKw` |
| Android API key | `AIzaSyCoLZIqj1qYJrCvg5LR8BGys1qcGbm21zE` |
| Upload key SHA-1 | `1C:98:4D:FE:DE:E6:F0:E4:12:8F:08:F6:31:FC:5B:A6:E0:50:53:F4` |

The web API key is restricted to the Firebase APIs the app calls. It is bound
to the web app, so **a server-side script that calls Firebase Auth with it
needs the `x-firebase-gmpid` header** or it is told "API key not valid".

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
call is made directly with the auth client the Play API already uses.

## Google Play

Pro is a one-time in-app purchase, `pro_lifetime`, at $24.99.

### 1. Create the app

In the Play Console, create the app for the package **`app.fenceplanner.pro`**.

### 2. Upload key certificate

Upload the upload key's certificate (`android/keystore.properties` has the
keystore). Google Play signs the app with its own key.

### 3. Read the Play App Signing SHA-1

Play Console → Setup → App integrity → App signing key certificate → SHA-1.
Add it to the Firebase project under the **Android app**, then regenerate
`android/app/google-services.json`:

```bash
npx firebase apps:sdkconfig ANDROID <appId> -o android/app/google-services.json
```

Rebuild the bundle after this. A device that does not have both SHA-1s
registered will not get a working Firebase session on the phone.

### 4. Create the product

In-app products → create `pro_lifetime` at $24.99, one time, and **publish
it**. A draft product cannot be bought and `queryProductDetails` returns
nothing for it.

### 5. Invite the service account

The Cloud Function that verifies a purchase calls the Play Developer API with
its own service account. Share the Play Console with it:

- Play Console → Users and permissions → Invite users
- Email: `firebase-adminsdk-fbsvc@app1-9a6c0.iam.gserviceaccount.com`
- Permissions: **View financial data** and **Manage orders and subscriptions**

Without those the purchase check fails with *"The Play Developer API is not
authorised for this service account yet."*

### 6. Test a purchase

The Play Console has no dummy cards. A real purchase is made with:

- the app published to **internal testing** (or another track),
- the **product published and active**,
- the buying Google account added under Play Console → Settings → License
  testing, and signed into the phone's Play Store.

The emulator's Play Store cannot do in-app billing at all, so this is done on
a physical device.

### 7. What happens when a purchase is made

1. The phone asks Play for the purchase and gets a purchase token.
2. The app sends the token to `verifyPlayPurchase`.
3. The function checks the token with the Play Developer API, records the
   purchase, binds the token to the account, acknowledges it with Google and
   sets the `pro` claim on the user.
4. The app refreshes its token and the Pro features open.

The client can never grant itself Pro: the claim is only ever set by the
function, from a purchase Google has confirmed.

A purchase that cannot be confirmed is **queued on the device** and retried,
so money is never taken without Pro arriving.

## Where the prices come from

Every price in the guide is a range with a source and a date, shown in the app
and in the PDF. The main source is the Visual Fence Pro contractor cost guide
(24 May 2026), cross-checked against the DIY Concrete Calculator and a few
published fence calculators.

Some rows have no published source and are marked **Estimate** in the price
book. Pro users are expected to replace them with their own prices, which is
what the price book is for. Installed labour is one of those rows: there is no
published labour rate for a crew, so the guide carries a placeholder and the
price book carries the user's own.

## The code

```
src/
  engine/        the calculation. No React, no Firebase.
  data/          the price book, the presets and the frost depths.
  state/         the calculator's state.
  auth/          Firebase Auth, and the Pro claim.
  lib/           projects, the price book, purchases, billing, the PDF.
  pages/         calculator, projects, compare, price book, advisor, pro, account, camera.
  components/    the input panel, the results, the diagrams, the ui kit.
functions/       the Cloud Functions: play verification, the AI, the profile.
android/         the Capacitor app and the native billing plugin.
e2e/             the Playwright tests and the screenshots.
```

The engine knows nothing about Firebase, which is why it is the part with the
most tests.

## Known limitations

- **The emulator cannot buy anything.** Its Play Store has no billing service.
- **The advisor is a second opinion.** It reads the estimate on screen and
  argues about the job. It is not a quote and it does not know your prices.
- **Prices expire.** The guide is dated. The app says so, and Pro exists so
  you can use your own.
