# Rafi — Video-Edits

Mein Portfolio mit Edits von [YouTube](https://www.youtube.com/@rafi.mp4) und [TikTok](https://www.tiktok.com/@00_rafi_999), meinem drehbaren RS-Logo und einer Zeichnungsgalerie unter «Über mich».

## Lokal ansehen

Starte im Hauptverzeichnis einen lokalen Webserver. Mit Python 3 geht das so.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Öffne [localhost:8000](http://localhost:8000) im Browser. Die Website benötigt keinen Build. Der lokale Server lädt die JavaScript-Module, die Shader und das 3D-Modell.

## Inhalte aktualisieren

- In `index.html` stehen die Videolinks, die drei Cover auf der Startseite und der Button «Neuester Edit». Die Auswahl wird von Hand gepflegt.
- `assets/edits/` enthält die Vorschaubilder. Die Videos selbst öffnen sich auf YouTube oder TikTok.
- `gallery.js` und `assets/drawings/` enthalten die Galerie und ihre Bilder.
- `assets/rs.glb` ist das 3D-Modell. `assets/rs-stroke.mp4` ist die stumme Webversion der Signatur. Das Original liegt in `source/RS-ANIMATION.mp4`.
- Die Schriftlizenzen liegen bei den Schriftdateien in `assets/`.

Für statisches Hosting ist das Hauptverzeichnis mit `index.html` das Webverzeichnis.
