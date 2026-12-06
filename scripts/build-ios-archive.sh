#!/usr/bin/env bash
# Local iOS Archive (no EAS). Output under output/
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

SCHEME="${SCHEME:-Zing}"
CONFIGURATION="${CONFIGURATION:-Release}"
WORKSPACE="${WORKSPACE:-ios/Zing.xcworkspace}"
OUTPUT_DIR="$ROOT/output"
ARCHIVE_PATH="$OUTPUT_DIR/Zing.xcarchive"
EXPORT_PATH="$OUTPUT_DIR/ios"
EXPORT_PLIST="$OUTPUT_DIR/ExportOptions.plist"

if [[ ! -d ios ]]; then
  echo "ios/ missing. Run: npm run prebuild:ios"
  exit 1
fi

if [[ ! -d "$WORKSPACE" ]]; then
  # Fallback: first .xcworkspace under ios/
  FOUND="$(find ios -maxdepth 1 -name '*.xcworkspace' -print -quit || true)"
  if [[ -z "$FOUND" ]]; then
    echo "No .xcworkspace found under ios/"
    exit 1
  fi
  WORKSPACE="$FOUND"
  SCHEME="$(basename "$WORKSPACE" .xcworkspace)"
fi

mkdir -p "$OUTPUT_DIR" "$EXPORT_PATH"

cat > "$EXPORT_PLIST" <<'EOF'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>method</key>
	<string>app-store-connect</string>
	<key>destination</key>
	<string>export</string>
	<key>signingStyle</key>
	<string>automatic</string>
	<key>uploadSymbols</key>
	<true/>
</dict>
</plist>
EOF

echo "Archiving $SCHEME ($CONFIGURATION) from $WORKSPACE ..."
xcodebuild \
  -workspace "$WORKSPACE" \
  -scheme "$SCHEME" \
  -configuration "$CONFIGURATION" \
  -destination 'generic/platform=iOS' \
  -archivePath "$ARCHIVE_PATH" \
  clean archive \
  CODE_SIGN_STYLE=Automatic \
  DEVELOPMENT_TEAM="${DEVELOPMENT_TEAM:-}"

echo "Exporting IPA to $EXPORT_PATH ..."
xcodebuild \
  -exportArchive \
  -archivePath "$ARCHIVE_PATH" \
  -exportPath "$EXPORT_PATH" \
  -exportOptionsPlist "$EXPORT_PLIST"

echo "Done. Archive: $ARCHIVE_PATH"
echo "IPA dir:      $EXPORT_PATH"
ls -la "$EXPORT_PATH" || true
