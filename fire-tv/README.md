# CR7 Challenge für Fire TV

## Installation direkt am Fernseher

1. Installiere auf deinem Android-basierten Fire TV die App **Downloader** von AFTVnews aus dem Appstore.
2. Öffne **Einstellungen → Mein Fire TV → Entwickleroptionen → Unbekannte Apps installieren** und erlaube Downloader die Installation. Bei älteren Geräten heißt der Schalter „Apps unbekannter Herkunft“. Fehlen die Entwickleroptionen, öffne **Mein Fire TV → Info**, markiere den Gerätenamen und drücke siebenmal die mittlere Taste.
3. Öffne Downloader und gib die Downloadadresse ein.

   https://raw.githubusercontent.com/TUEBone/CR7/fire-tv-app/fire-tv/CR7-Fire-TV.apk

4. Wähle **Installieren → Öffnen**. Später findest du **CR7 Challenge** unter **Meine Apps**. Die Spieleinhalte werden über das Internet von GitHub Pages geladen.

## Steuerung

Mit dem Ring navigierst du zum gelb umrandeten Element. Halte oben oder unten gedrückt, um die Bedienelemente der Reihe nach durchzugehen. Die Mitte bestätigt, wechselt die Einstellung in einem Auswahlfeld oder deckt eine Memory-Karte auf. Beim Dribbeln und Kopfball steuert links/rechts die Figur. Mitte stoppt die seitliche Eingabe. Beim Schießen stoppt die Mitte nacheinander Richtung und Höhe. Beim Kopfball aktivieren oben und unten die beiden Spezialaktionen. Zurück pausiert ein laufendes Spiel. Im Hauptmenü beendet Zurück die App.

Bluetooth-Gamepads vor dem Spielen in den Fire-TV-Einstellungen koppeln. Die erste Taste eines Controllers ordnet dessen Spielerplatz zu. Im Duell bedient Controller 1 Ronaldo und Controller 2 Messi. Im menschlichen Memory-Duell gilt die gleiche Reihenfolge. Eine einzelne Fire-TV-Fernbedienung kann für beide Spieler weitergereicht werden.

## Prüfstand

APK-Bau mit Android-Plattform 35 und Build Tools 35.0.0. Signaturen v1, v2 und v3, Paketstruktur, TV-Startaktivität und Ausrichtung geprüft. Alle 43 Spieltests bestanden. Chromium 131 bei 1280 × 720 hat die Fernbedienungseingaben für Hauptmenü, Dribbeln, Pause, Wohnzimmer, Memory-Einstellungen, Karten, Zurück und Einstieg ins Elfmeterschießen zu zweit verarbeitet.

Ein echter Stick, die Amazon-Fernbedienung und zwei gekoppelte Bluetooth-Controller standen für Tests nicht zur Verfügung. Installation, Bluetooth-Zuordnung, Ton, tatsächliche Bildrate und Kompatibilität der WebView auf älteren Fire-OS-Versionen sind auf Hardware offen. Die App setzt eine WebView voraus, die den vorhandenen Spielcode ausführen kann. Das Fußballfeld bewahrt sein ursprüngliches Seitenverhältnis. Der Spielstand liegt lokal in der TV-App.

## Paket neu bauen

Linux mit JDK, zip und Android SDK. Setze BUILD_TOOLS auf den Build-Tools-Ordner, ANDROID_JAR auf android.jar der Plattform 35, KEYSTORE auf deinen privaten Signaturschlüssel und KS_PASS auf dessen Passwort. Starte dann `./build.sh`. Ein vorhandenes Paket kann unter Android nur mit passender Signatur aktualisiert werden. Änderungen am Webspiel werden beim erneuten Laden von GitHub Pages übernommen. Eine Umbenennung oder Umstrukturierung des Spielmoduls kann eine Anpassung von GameActivity und controls.js erfordern.
