#!/bin/zsh
# 맥 작은 줄 창 시안 만들기: ./build.sh [게임 빌드 폴더]  (기본: 도구/build_web.py --dev 로 새로 빌드)
set -e
here=${0:A:h}; top=${here:h}; out=$here/붉은물약_작은줄.app
web=${1:-$here/_web}
if [ -z "$1" ]; then rm -rf $web; python3 $top/도구/build_web.py --dev $top/game $web >/dev/null; fi
rm -rf $out; mkdir -p $out/Contents/MacOS $out/Contents/Resources
swiftc -O -o $out/Contents/MacOS/RedPotionStrip $here/RedPotionStrip.swift -framework Cocoa -framework WebKit -framework Network
cp -R $web $out/Contents/Resources/web
cat > $out/Contents/Info.plist <<P
<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleName</key><string>붉은 물약 작은 줄</string><key>CFBundleIdentifier</key><string>local.redpotion.strip</string>
<key>CFBundleExecutable</key><string>RedPotionStrip</string><key>CFBundlePackageType</key><string>APPL</string><key>CFBundleShortVersionString</key><string>0.1</string>
<key>NSHighResolutionCapable</key><true/><key>LSMinimumSystemVersion</key><string>12.0</string>
<key>NSAppTransportSecurity</key><dict><key>NSAllowsLocalNetworking</key><true/></dict>
</dict></plist>
P
echo "만듦: $out"
