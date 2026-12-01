# Google Play listing

Everything the Play Console needs, ready to paste in. The screenshots in this
folder are 1080x1920, which is the 9:16 phone format Play asks for.

## App details

| Field | Value |
| --- | --- |
| App name | Fence Planner Pro |
| Package name | `app.fenceplanner.pro` |
| Default language | English (United States) |
| Category | Tools or House & Home (Tools suits it best) |
| Content rating | Everyone |
| Ads | None |
| In-app purchases | None |
| Target audience | 13+ |
| Contact email | `support@maani-apps.firebaseapp.com` |
| Privacy policy URL | `https://fence-planner.web.app/privacy.html` |

## Short description

80 characters is the limit.

```
Fence post spacing, holes, concrete, materials and cost for five fence types.
```

## Full description

```
Fence Planner Pro works out how much fence a run needs, before you buy
anything. It counts the posts, sizes the holes against the frost line, works
out the concrete, lists the materials and prices the job.

Why that matters
A 150 foot run of privacy fence is not 75 panels and 75 posts. The spacing has
to be trimmed at the ends, the corner posts are wider, the gate needs its own,
and the holes are 4 inches deeper in a state where the ground freezes. A quick
division cannot see any of that. Fence Planner Pro lays the run out first, so
the number is the number you will actually order.

What it does
• Five fence types: wood privacy, wood picket, chain link, vinyl and post and
  rail. Each one with its own post sizes, spacing rules and materials.
• The post count, with every trim explained. Line, end, corner and gate posts,
  and the spacing pulled in when the material, the wind exposure or the height
  demands it.
• The holes: diameter, embedment and depth per post type, against the frost
  line for the state, with a gravel drainage base.
• The concrete: volume, the number of bags to buy, and the allowance for
  spillage.
• The materials, using the dressed width rather than the nominal one, so the
  board count is right.
• A cost range per line from a dated price guide, with the source and the date
  on every price.
• A PDF quote, branded, with the hole schedule, the materials and the cost.
• Your own price book. Your prices, your supplier, your labour rate. It
  follows your account, so it works on every device.
• Compare two to four projects side by side, and see what differs.
• What if: the same run at other spacings and other heights, with or without
  labour.
• A shopping list as a CSV, to take to the yard.
• Measure from a photograph. The phone counts the posts itself when it can, so
  the photo stays on the device and the feature is free. When it is not sure,
  a vision model on the server takes a look. You confirm the numbers either
  way.
• The Advisor. Describe the job in plain English and it thinks it through with
  you: what the estimate says, what might change it, and what to ask the
  customer before you order. Ask it follow-ups and it keeps the context.

It works without a signal. The app is cached, so it opens in a yard with no
bars and the estimate still calculates. Everything except the two AI features
works offline.

Every number the app gives shows where it came from, so you can see the
difference between a guess and a calculation.

No account is needed to estimate. An account only syncs your projects and your
price book between devices.

Free to use.
```

## Release notes

```
First release.
• Post spacing and count for wood privacy, wood picket, chain link, vinyl and
  post and rail, with every trim explained.
• Hole diameter, embedment and depth against the frost line for the state.
• Concrete volume and the number of bags to buy.
• A materials list and a cost range from a dated price guide.
• A branded PDF quote with the hole schedule.
• Your own price book, synced to your account.
• Compare projects, and What if at other spacings and heights.
• A shopping list as a CSV.
• Count the posts from a photograph.
• The Advisor: ask about the job in plain English and get reasons.
• Works without a signal.
```

## Before you can publish

1. **Privacy policy.** Play wants a URL that anyone can read. The policy is in
   `store/play/privacy.html` and mirrored at `public/privacy.html`, so deploying
   Firebase Hosting serves it at `https://fence-planner.web.app/privacy.html`.
2. **Data safety form.** Play asks what the app collects and what it shares.
   For this app: the account email address and the name you type are stored in
   Firebase, and the projects and price book you save are stored there too if
   you are signed in. A photograph is never stored: it is counted on the
   phone, and only sent for that one request if the server is asked to look
   at it. Nothing is shared with anybody else and nothing is sold. Mark data as
   encrypted in transit (it is) and as deletable (the user can delete their
   projects in the app, and can delete their account and all synced cloud data
   directly from the **Account** screen via **Delete account**).
3. **Content rating questionnaire.** Nobody under 13 is targeted, there is no
   user interaction that needs a rating, and there are no ads.
4. **App access.** All of it works without a sign in, so the credentials
   screen can be skipped. If you would rather provide a reviewer account,
   provision one with `functions/scripts/e2e-account.mjs` and paste its
   credentials only in Play Console App Access (never commit passwords to git).

## The reviewer account

Create or rotate the Play Console reviewer / E2E test account using the Admin SDK helper (do not commit the password to the repository):

```
node functions/scripts/e2e-account.mjs ensure reviewer@example.com <password>
node functions/scripts/e2e-account.mjs delete reviewer@example.com
```

## Uploading

The release bundle is built by `android/build-release.cmd` and lands at
`android/app/build/outputs/bundle/release/app-release.aab`.

1. Play Console, your app, **Release**, **Testing**, **Create new release**.
2. Upload the `.aab`.
3. Play checks the certificate against the upload key you used. The upload
   certificate is the one in `android/keystore/fence-planner-release.keystore`.
   Its SHA-1 is `1C:98:4D:FE:DE:E6:F0:E4:12:8F:08:F6:31:FC:5B:A6:E0:50:53:F4`
   and is already on the Android app in Firebase.
4. Fill in the release notes above.
5. Save, then send the release to testing.
