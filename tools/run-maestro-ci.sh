#!/usr/bin/env bash
set -euo pipefail

APP_ID="app.fenceplanner.pro"
LOCALES=(en es pt-BR fr de it ja ko zh-CN hi id tr ar)

mkdir -p maestro-artifacts/buttons maestro-artifacts/i18n maestro-artifacts/debug \
  maestro-artifacts/raw_sessions maestro-artifacts/raw_i18n

MAESTRO_BIN="${HOME}/.maestro/bin/maestro"
if [ ! -x "$MAESTRO_BIN" ]; then
  echo "Installing Maestro CLI..."
  curl -Ls "https://get.maestro.mobile.dev" | bash
fi
export PATH="${HOME}/.maestro/bin:${PATH}"
"$MAESTRO_BIN" --version

adb wait-for-device
adb shell settings put secure anr_show_background 0 || true
adb shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS >/dev/null 2>&1 || true
sleep 4

APK=$(find android/app/build/outputs/apk/foss/debug -name "*.apk" | head -n 1)
if [ -z "$APK" ]; then
  echo "::error::No FOSS debug APK found."
  exit 1
fi

echo "Installing $APK..."
adb install -r "$APK"
adb logcat -c || true

adb shell screenrecord --time-limit 180 /sdcard/maestro-run.mp4 &
REC_PID=$!

MAESTRO_EXIT=0
for flow in $(find android/.maestro -maxdepth 1 \( -name '*.yaml' -o -name '*.yml' \) | sort); do
  echo "=== Running Maestro flow: $flow ==="
  flow_name=$(basename "$flow" .yaml)
  "$MAESTRO_BIN" test "$flow" \
    --format junit \
    --output "maestro-artifacts/maestro-report-${flow_name}.xml" \
    --test-output-dir "maestro-artifacts/raw_sessions/${flow_name}" \
    --debug-output "maestro-artifacts/debug/${flow_name}" || MAESTRO_EXIT=$?
done

# Consolidate all numbered button screenshots into maestro-artifacts/buttons/
for search_dir in maestro-artifacts/raw_sessions "$HOME/.maestro/tests"; do
  if [ -d "$search_dir" ]; then
    while IFS= read -r png; do
      cp -f "$png" "maestro-artifacts/buttons/$(basename "$png")" || true
    done < <(find "$search_dir" -type f -name "[0-9][0-9]_*.png" 2>/dev/null || true)
  fi
done

adb exec-out screencap -p > maestro-artifacts/final-screen.png || true
adb shell pkill -2 screenrecord || true
wait "$REC_PID" || true
sleep 2
adb pull /sdcard/maestro-run.mp4 maestro-artifacts/maestro-run.mp4 || true
adb logcat -d > maestro-artifacts/logcat.txt || true

locale_strings() {
  case "$1" in
    en)    echo "Fence type|Settings|Plan & Pro Features" ;;
    es)    echo "Tipo de cerca|Ajustes|Plan y funciones Pro" ;;
    pt-BR) echo "Tipo de cerca|Configurações|Plano e Recursos Pro" ;;
    fr)    echo "Type de clôture|Paramètres|Offre et fonctions Pro" ;;
    de)    echo "Zauntyp|Einstellungen|Tarif & Pro-Funktionen" ;;
    it)    echo "Tipo di recinzione|Impostazioni|Piano e funzioni Pro" ;;
    ja)    echo "フェンス種別|設定|プランとPro機能" ;;
    ko)    echo "울타리 유형|설정|요금제 및 Pro 기능" ;;
    zh-CN) echo "围栏类型|设置|方案与 Pro 功能" ;;
    hi)    echo "बाड़ का प्रकार|सेटिंग्स|प्लान और Pro सुविधाएँ" ;;
    id)    echo "Jenis pagar|Pengaturan|Paket & Fitur Pro" ;;
    tr)    echo "Çit türü|Ayarlar|Plan ve Pro Özellikleri" ;;
    ar)    echo "نوع السياج|الإعدادات|الخطة ومزايا Pro" ;;
    *)     echo "Fence type|Settings|Plan & Pro Features" ;;
  esac
}

echo "Starting 13-language real emulator screenshot sweep..."
adb shell pm clear "$APP_ID" || true

for LOCALE in "${LOCALES[@]}"; do
  echo "=== Capturing locale: $LOCALE ==="
  IFS='|' read -r HOME_TEXT SETTINGS_TAB SETTINGS_TEXT <<< "$(locale_strings "$LOCALE")"

  adb logcat -c || true
  adb shell cmd locale set-app-locales "$APP_ID" --locales "$LOCALE"
  adb shell am force-stop "$APP_ID"
  sleep 1

  OUT_DIR="maestro-artifacts/raw_i18n/${LOCALE}"
  mkdir -p "$OUT_DIR"
  LOCALE_OK=0
  for attempt in 1 2; do
    if "$MAESTRO_BIN" test tools/capture_locale.yaml \
        -e "HOME_TEXT=${HOME_TEXT}" \
        -e "SETTINGS_TAB=${SETTINGS_TAB}" \
        -e "SETTINGS_TEXT=${SETTINGS_TEXT}" \
        --test-output-dir "$OUT_DIR" \
        --debug-output "maestro-artifacts/debug/i18n-${LOCALE}"; then
      LOCALE_OK=1
      break
    fi
    echo "Attempt $attempt failed for locale $LOCALE, retrying..."
    adb shell am force-stop "$APP_ID" || true
    adb shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS >/dev/null 2>&1 || true
    sleep 3
  done

  if [ "$LOCALE_OK" -ne 1 ]; then
    echo "::error::Locale capture failed for $LOCALE"
    MAESTRO_EXIT=1
  fi

  HOME_PNG=$(find "$OUT_DIR" -type f -name "i18n_01_home.png" | head -n 1 || true)
  SETTINGS_PNG=$(find "$OUT_DIR" -type f -name "i18n_02_settings.png" | head -n 1 || true)

  if [ -n "$HOME_PNG" ]; then
    cp -f "$HOME_PNG" "maestro-artifacts/i18n/${LOCALE}_01_home.png"
  else
    echo "::error::Missing i18n_01_home.png for locale $LOCALE"
    MAESTRO_EXIT=1
  fi

  if [ -n "$SETTINGS_PNG" ]; then
    cp -f "$SETTINGS_PNG" "maestro-artifacts/i18n/${LOCALE}_02_settings.png"
  else
    echo "::error::Missing i18n_02_settings.png for locale $LOCALE"
    MAESTRO_EXIT=1
  fi

  LOCALE_LOG=$(adb logcat -d || true)
  echo "$LOCALE_LOG" > "maestro-artifacts/i18n/${LOCALE}_logcat.txt"
  if echo "$LOCALE_LOG" | grep -A 3 "FATAL EXCEPTION" | grep -q "$APP_ID"; then
    echo "::error::FATAL EXCEPTION detected for $APP_ID in locale $LOCALE"
    MAESTRO_EXIT=1
  fi
done

adb shell cmd locale set-app-locales "$APP_ID" --locales "" || true
if [ "$MAESTRO_EXIT" -eq 0 ]; then
  rm -rf maestro-artifacts/raw_sessions maestro-artifacts/raw_i18n
fi

echo "Generating contact sheets with Pillow..."
if ! python3 -c "import PIL" 2>/dev/null; then
  sudo apt-get update -qq && sudo apt-get install -y -qq python3-pil || python3 -m pip install --break-system-packages --quiet pillow
fi
python3 tools/generate_contact_sheets.py

if [ -f maestro-artifacts/logcat.txt ]; then
  CRASH_MATCHES=$(grep -A 3 "FATAL EXCEPTION" maestro-artifacts/logcat.txt | grep "$APP_ID" || true)
  ANR_MATCHES=$(grep "ANR in $APP_ID" maestro-artifacts/logcat.txt || true)
  if [ -n "$CRASH_MATCHES" ] || [ -n "$ANR_MATCHES" ]; then
    echo "::error::Detected crash or ANR for $APP_ID in logcat:"
    echo "$CRASH_MATCHES"
    echo "$ANR_MATCHES"
    MAESTRO_EXIT=1
  fi
fi

echo "Buttons screenshots: $(find maestro-artifacts/buttons -name '*.png' | wc -l)"
echo "i18n screenshots: $(find maestro-artifacts/i18n -name '*.png' | wc -l)"

exit "$MAESTRO_EXIT"
