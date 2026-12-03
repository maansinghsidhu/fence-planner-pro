package app.fenceplanner.pro;

import org.junit.Test;

import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

import static org.junit.Assert.assertEquals;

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
    }
}
