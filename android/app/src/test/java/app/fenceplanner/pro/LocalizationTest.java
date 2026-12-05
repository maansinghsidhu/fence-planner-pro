package app.fenceplanner.pro;

import org.junit.Test;

import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

public class LocalizationTest {
    @Test
    public void supportedLocalesContainAllThirteenLanguages() {
        List<String> tags = AppLocaleManager.SUPPORTED_LOCALES.stream()
                .map(locale -> locale.languageTag)
                .collect(Collectors.toList());
        assertEquals(
                Arrays.asList("en", "es", "pt-BR", "fr", "de", "it", "ja", "ko", "zh-CN", "hi", "id", "tr", "ar"),
                tags
        );
    }

    @Test
    public void normalizeSupportedTagHandlesLegacyIndonesianAndRegionFallbacks() {
        assertEquals("id", AppLocaleManager.normalizeSupportedTag("in"));
        assertEquals("id", AppLocaleManager.normalizeSupportedTag("in-ID"));
        assertEquals("pt-BR", AppLocaleManager.normalizeSupportedTag("pt"));
        assertEquals("zh-CN", AppLocaleManager.normalizeSupportedTag("zh_Hans_CN"));
        assertEquals("ar", AppLocaleManager.normalizeSupportedTag("ar-SA"));
        assertEquals("", AppLocaleManager.normalizeSupportedTag("xx-UNKNOWN"));
        assertEquals("", AppLocaleManager.normalizeSupportedTag(null));
        assertEquals("", AppLocaleManager.normalizeSupportedTag("   "));
    }

    @Test
    public void displayNameForTagReturnsNativeNamesAndFallback() {
        assertEquals("English", AppLocaleManager.displayNameForTag("en", "System Default"));
        assertEquals("العربية", AppLocaleManager.displayNameForTag("ar", "System Default"));
        assertEquals("Português (Brasil)", AppLocaleManager.displayNameForTag("pt-BR", "System Default"));
        assertEquals("简体中文", AppLocaleManager.displayNameForTag("zh-CN", "System Default"));
        assertEquals("System Default", AppLocaleManager.displayNameForTag("", "System Default"));
    }

    @Test
    public void arabicIsPresentAndNonEmptyInSupportedLocales() {
        AppLocaleManager.SupportedAppLocale ar = AppLocaleManager.SUPPORTED_LOCALES.stream()
                .filter(l -> "ar".equals(l.languageTag))
                .findFirst()
                .orElse(null);
        assertFalse(ar == null);
        assertTrue(ar.nativeName.contains("العربية"));
    }
}
