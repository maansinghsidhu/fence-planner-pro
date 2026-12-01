package app.fenceplanner.pro;

import org.junit.Test;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

public class FlavorConfigTest {
    @Test
    public void billingRemainsDisabledUntilPlayBillingLaunch() {
        assertFalse(BuildConfig.BILLING_ENABLED);
    }

    @Test
    public void flavorIsolationMatchesExpectedFirebaseTenantAndDatabase() {
        if (BuildConfig.IS_FOSS) {
            assertEquals("", BuildConfig.FIREBASE_TENANT_ID);
            assertEquals("", BuildConfig.FIRESTORE_DATABASE_ID);
            boolean hasGooglePlugin = true;
            try {
                Class.forName("app.fenceplanner.pro.GoogleSignInPlugin");
            } catch (ClassNotFoundException expected) {
                hasGooglePlugin = false;
            }
            assertFalse("FOSS flavor must not include GoogleSignInPlugin", hasGooglePlugin);
        } else {
            assertEquals("fence-planner-py4om", BuildConfig.FIREBASE_TENANT_ID);
            assertEquals("fence", BuildConfig.FIRESTORE_DATABASE_ID);
            boolean hasGooglePlugin = false;
            try {
                Class.forName("app.fenceplanner.pro.GoogleSignInPlugin");
                hasGooglePlugin = true;
            } catch (ClassNotFoundException ignored) {
                hasGooglePlugin = false;
            }
            assertTrue("Play flavor must include GoogleSignInPlugin", hasGooglePlugin);
        }
    }
}
