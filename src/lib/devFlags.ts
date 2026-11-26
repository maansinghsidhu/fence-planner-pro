/**
 * The flags that let the app run without Google Play.
 *
 * Nothing here can be on in a release build by accident. The flags are
 * build-time, and the mock is not in the bundle at all unless one of them
 * is set: `import.meta.env.DEV` folds to false and the dead branch is
 * dropped.
 */

/**
 * Replace the billing service with the mock.
 *
 * On in the dev server, so interface work never needs a Play account. Set
 * VITE_MOCK_BILLING=1 to get it into a debug build as well, which is the
 * only way to walk the purchase flow on an emulator, because the Play
 * Store on an emulator cannot do in-app billing at all.
 */
export const MOCK_BILLING = import.meta.env.DEV || import.meta.env.VITE_MOCK_BILLING === '1'

/**
 * Pretend the server verified the purchase.
 *
 * With this on, a purchase really does unlock Pro in the app. It is only
 * ever a development convenience: the entitlement is a claim the server
 * sets, and a release build cannot fake it.
 */
export const MOCK_VERIFICATION = import.meta.env.VITE_MOCK_VERIFICATION === '1'

/**
 * Treat the account as Pro.
 *
 * The Pro state is a custom claim on the identity token, so stubbing the
 * verification alone would leave the app saying "Pro is active" while the
 * badge still said Free. This goes with MOCK_VERIFICATION.
 */
export const MOCK_PRO = MOCK_VERIFICATION
