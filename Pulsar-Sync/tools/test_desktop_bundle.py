#!/usr/bin/env python3
"""Kontrola paczek desktopowych po wstrzyknięciu synchronizacji.

  python Pulsar-Sync/tools/test_desktop_bundle.py

Sprawdza oba archiwa resources.neu (Windows i Linux) bez uruchamiania aplikacji:
  * sumy SHA-256 wszystkich plików zgadzają się z nagłówkiem,
  * index.html wczytuje OBA pliki warstwy synchronizacji: adapter
    (cloud-sync.js) i silnik (drive-sync.js) — w tej kolejności, bo adapter
    rejestruje się przed startem silnika,
  * oba znaczniki występują dokładnie raz i stoją zaraz za desktop.js,
  * pliki w archiwum są bajt w bajt takie same jak źródła w Pulsar-Sync/,
  * reszta aplikacji (index.html, tags.js, ikony, neutralino.js, desktop.js)
    nadal jest w środku.
"""
from __future__ import annotations

import hashlib
import json
import struct
import sys
from pathlib import Path

SYNC_DIR = Path(__file__).resolve().parents[1]
REPO = SYNC_DIR.parent
ENGINE = SYNC_DIR / "drive-sync.js"
ADAPTER = SYNC_DIR / "desktop-cloud-sync.js"

TARGETS = {
    "windows": REPO / "Pulsar-Windows" / "resources.neu",
    "linux": REPO / "Pulsar-Linux" / "resources.neu",
}

REQUIRED_FILES = [
    "neutralino.config.json",
    "resources/index.html",
    "resources/tags.js",
    "resources/neutralino.js",
    "resources/desktop.js",
    "resources/icons/appIcon.png",
    "resources/icons/trayIcon.png",
]

results: list[tuple[bool, str, str]] = []


def check(name: str, ok: bool, extra: str = "") -> None:
    results.append((bool(ok), name, extra))


def read(archive: Path):
    raw = archive.read_bytes()
    outer, header_size, inner_size, json_size = struct.unpack("<4I", raw[:16])
    header = json.loads(raw[16:16 + json_size].decode("utf-8"))
    base = 8 + header_size
    files: dict[str, bytes] = {}
    integrity: dict[str, dict] = {}

    def walk(node, prefix=""):
        for name, entry in node.get("files", {}).items():
            rel = prefix + name
            if "files" in entry:
                walk(entry, rel + "/")
            else:
                offset = base + int(entry["offset"])
                files[rel] = raw[offset:offset + int(entry["size"])]
                integrity[rel] = entry.get("integrity", {})
    walk(header)
    return files, integrity


def audit(platform: str, archive: Path) -> None:
    if not archive.is_file():
        check(f"[{platform}] paczka istnieje", False, str(archive))
        return
    check(f"[{platform}] paczka istnieje", True, f"{archive.stat().st_size} B")
    files, integrity = read(archive)

    bad = [rel for rel, meta in integrity.items()
           if meta.get("hash") and hashlib.sha256(files[rel]).hexdigest() != meta["hash"]]
    check(f"[{platform}] sumy SHA-256", not bad, ", ".join(bad) or f"{len(files)} plików OK")

    missing = [rel for rel in REQUIRED_FILES if rel not in files]
    check(f"[{platform}] pliki aplikacji na miejscu", not missing, ", ".join(missing))

    html = files.get("resources/index.html", b"").decode("utf-8", "replace")
    check(f"[{platform}] bundled dashboard uses translucent glass panels",
          "rgba(18,25,36,.68),rgba(10,14,21,.64)" in html
          and "rgba(18,26,37,.66),rgba(8,14,22,.64)" in html,
          "center and now-playing surfaces are transparent")
    check(f"[{platform}] word-timed lyrics render in both dashboard surfaces",
          html.count("dashboardLyricsWordMarkup(line,index)") >= 2
          and "function dashboardLyricsWordsValid(line)" in html,
          "word spans in right rail and fullscreen stage")
    check(f"[{platform}] word highlighting advances smoothly in both surfaces",
          "function dashboardLyricsWordClock(timestamp)" in html
          and "updateDashboardLyricsWordProgress()" in html
          and ".dash-lyric-word.sung" in html,
          "requestAnimationFrame timing plus per-word fill style")
    check(f"[{platform}] unsynced lyrics highlight as whole lines",
          "function dashboardLyricsLineDuration(lineIndex)" in html
          and "has-line-timing" in html
          and "linear-gradient(180deg" in html
          and "--line-progress" in html
          and "preview._lyricsDuration!==mediaDuration" in html
          and "weights[index]/total" not in html,
          "line progress fills top-to-bottom; word-by-word fill is reserved for synced lyrics")
    check(f"[{platform}] fullscreen transport matches artwork control layout",
          'class="dash-stage-art"><img class="dash-stage-cover"' in html
          and 'id="dashStageShuffle"' in html and 'id="dashStageRepeat"' in html
          and 'id="dashStageVolume"' in html and 'id="dashStageSeek"' in html
          and ".dash-stage-controls { position:absolute;top:50%;left:50%;display:flex;align-items:center" in html
          and ".dash-stage-control.play { width:52px;height:52px;background:#fff;color:#101116" in html,
          "icon row, prominent play button, volume and seek controls overlay the artwork")
    check(f"[{platform}] playlist branding and duration summary",
          'class="dash-sidebar-brand"><img class="dash-brand-mark" src="icons/appIcon.png" alt=""><span>Pulsar</span>' in html
          and '<div class="dash-brand"><span class="dash-brand-mark">' not in html
          and 'function playlistStatsText(album)' in html
          and 'formatPlaylistDuration(totalSeconds)' in html
          and 'scanPlaylistDurations(album)' in html
          and 'body.fullscreen-mode:not(.retro-mode) .cover-display-stack > .track-title' in html
          and 'if(on)resetHideTimer();else showBarPersistent();' in html
          and 'function resetHideTimer()' in html,
          "single official Pulsar logo, playlist track count, and lazily calculated total runtime")
    check(f"[{platform}] dashboard library and playlists have inline management actions",
          'id="dashCenterAddMusic"' in html
          and 'id="dashCenterNewPlaylist"' in html
          and "newPlaylist.hidden=dashboardView!=='playlists'" in html
          and 'dashCenterAddMusic.addEventListener(\'click\'' in html
          and 'data-dash-track-action="add-to-playlist"' in html
          and 'data-dash-track-action="remove-from-playlist"' in html
          and 'data-dash-track-action="remove-from-library"' in html
          and 'data-dash-delete-playlist=' in html
          and 'openCreateAlbumModal([],true)' in html
          and 'deleteDashboardPlaylist(deletePlaylist.dataset.dashDeletePlaylist)' in html,
          "create playlists, add/remove tracks, and delete playlists without leaving the dashboard")
    check(f"[{platform}] lyrics toggle keeps fullscreen player shell consistent",
          ",body.fullscreen-mode .dash-stage-toolbar { display:flex; }" in html
          and "body.fullscreen-mode .cover-wrap { width:var(--fullscreen-art-size);height:var(--fullscreen-art-size); }" in html
          and "body.fullscreen-mode .dash-stage-art { width:var(--fullscreen-art-size); }" in html
          and 'class="fullscreen-cover-blur" aria-hidden="true"' in html
          and "filter:blur(10px);opacity:.18;" in html
          and ".fullscreen-cover-blur { position:fixed;inset:-16%;z-index:-1;display:none;" in html
          and "body.fullscreen-mode .fullscreen-cover-blur { display:block; }" in html
          and "document.body.style.setProperty('--fullscreen-artwork',fullscreenArtwork)" in html
          and "dash-lyrics-stage::before" not in html
          and "--lyrics-artwork" not in html
          and "body.fullscreen-mode.three-d-mode .ambient-3d-canvas { opacity:.78; }" in html
          and "body.fullscreen-mode .vignette { opacity:.1; }" in html
          and "setDashboardLyricsFocus(!document.body.classList.contains('lyrics-focus-mode'))" in html
          and "body.fullscreen-mode:not(.lyrics-focus-mode).fullscreen-controls-idle .dash-stage-toolbar { opacity:0;pointer-events:none" in html
          and "body.fullscreen-mode:not(.lyrics-focus-mode).fullscreen-controls-idle .center-seek-row { opacity:0;transform:translateY(10px);pointer-events:none; }" in html
          and "fullscreenControlsTimer=setTimeout(function()" in html,
          "shared toolbar/art size/background and microphone toggles lyrics without leaving fullscreen")
    check(f"[{platform}] fullscreen track changes transition title and artwork smoothly",
          "function prepareFullscreenArtworkSwap(img)" in html
          and "function finishFullscreenArtworkSwap(img)" in html
          and "function setDashboardArtwork(img,url)" in html
          and "function setDashboardTrackLabel(el,value)" in html
          and ".fullscreen-art-outgoing.leaving { animation:fullscreenArtOut .58s ease both; }" in html
          and ".fullscreen-track-label-in { animation:fullscreenTrackLabelIn .58s cubic-bezier(.22,.8,.3,1) both; }" in html,
          "outgoing artwork crossfades while the next cover, title, and artist enter together")
    check(f"[{platform}] classic player microphone shows lyrics below the cover",
          "function togglePlayerLyrics()" in html
          and "if(document.body.classList.contains('retro-mode'))" in html
          and "const migrateInlineLyrics=entering&&!document.body.classList.contains('retro-mode')&&lyricsOn;" in html
          and "if(migrateInlineLyrics)setDashboardLyricsFocus(true);" in html
          and "function clearClassicLyricsState()" in html
          and "lyricsOn=!lyricsOn;" in html
          and "if(lyricsOn)refreshLyrics();" in html
          and "body.retro-mode .cover-display-stack > #lyricsBox[hidden] { display:none !important; }" in html
          and "align-self:stretch; order:4;" in html
          and "border:0; border-radius:0; background:transparent;" in html
          and "background:rgba(4,15,22,.28); backdrop-filter:blur(3px);" in html
          and "body.lyrics-side .lyrics-box {\n      position: fixed; right: clamp(24px, 5vw, 96px); left: auto;" in html
          and "if(document.body.classList.contains('lyrics-focus-mode')){\n      setDashboardLyricsFocus(false);" in html
          and "fsLyricsBtnEl.addEventListener('click', function(e){e.stopPropagation();togglePlayerLyrics();});" in html,
          "classic inline lyrics keep their text backdrop; standard fullscreen places lyrics right and the mic cycles fullscreen lyrics states")
    check(f"[{platform}] More Library exposes only For You, Web, and Listening",
          'id="dashSidebarMore" type="button" data-library-view="net"' in html
          and "libraryPanel.classList.toggle('discovery-mode',legacyView.id==='dashSidebarMore')" in html
          and 'library-panel.discovery-mode .lib-tab[data-view="tracks"]' in html
          and 'library-panel.discovery-mode .lib-tab[data-view="albums"]' in html
          and 'library-panel.discovery-mode .library-tabs { display:grid;grid-template-columns:repeat(3,minmax(0,1fr))' in html,
          "classic library stays separate while discovery tabs are filtered")
    check(f"[{platform}] Web search removes Browse and fits narrow panels",
          '<div class="net-browse" id="netBrowse">' not in html
          and 'library-panel.discovery-mode .net-providers { display:grid;grid-template-columns:repeat(4,minmax(0,1fr))' in html
          and 'library-panel.discovery-mode .net-tools { display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto' in html,
          "search remains, genre tiles are gone, and filters/actions wrap cleanly")
    check(f"[{platform}] fullscreen has no white scrollbar edges",
          "html:fullscreen,html:fullscreen body,body.fullscreen-mode { scrollbar-width:none" in html
          and "body.fullscreen-mode::-webkit-scrollbar { display:none;width:0;height:0;background:transparent; }" in html,
          "vertical and horizontal native scrollbars hidden in fullscreen")
    check(f"[{platform}] bundled sticky header does not expose scrolled content",
          "background:linear-gradient(rgba(14,20,29,.98),rgba(14,20,29,.96))" in html,
          "opaque sticky header background")
    check(f"[{platform}] bundled dashboard scrollbar is hidden without disabling scroll",
          "body.dashboard-shell:not(.retro-mode):not(.fullscreen-mode) .home-dashboard { display:block; width:100%;height:100%;min-height:100%;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;-ms-overflow-style:none; }" in html
          and "body.dashboard-shell:not(.retro-mode):not(.fullscreen-mode) .home-dashboard::-webkit-scrollbar { display:none;width:0;height:0; }" in html,
          "native scrollbar hidden while the dashboard remains vertically scrollable")
    adapter_tag = '<script src="cloud-sync.js"></script>'
    engine_tag = '<script src="drive-sync.js"></script>'
    check(f"[{platform}] index.html wczytuje oba pliki warstwy",
          html.count(adapter_tag) == 1 and html.count(engine_tag) == 1,
          f"adapter={html.count(adapter_tag)}x silnik={html.count(engine_tag)}x")
    check(f"[{platform}] adapter ładowany przed silnikiem",
          html.find(adapter_tag) < html.find(engine_tag),
          f"adapter@{html.find(adapter_tag)} silnik@{html.find(engine_tag)}")

    desktop_tag = '<script src="desktop.js"></script>'
    anchor = html.find(desktop_tag)
    expected = "\n  " + adapter_tag + "\n  " + engine_tag + "\n"
    block = html[anchor + len(desktop_tag):anchor + len(desktop_tag) + len(expected)]
    check(f"[{platform}] para znaczników stoi zaraz za desktop.js",
          anchor > -1 and block == expected,
          block.replace("\n", " \u23ce ")[:120])

    # Poprawki runtime'u: bez nich synchronizacja nie zna klucza (netId) ani
    # nie wie, kiedy się uruchomić.
    runtime_needs = {
        "zapis klucza netId (utwór)": "netId: track.netId",
        "zapis klucza netId (odczyt)": "netId: item.netId",
        "zdarzenie zmiany biblioteki": "CustomEvent('pulsar:library', { detail: { reason: 'track' } })",
        "zdarzenie skasowania": "reason: 'delete'",
        "zdarzenie zmiany albumu": "reason: 'album'",
        "hook scalania (snapshot)": "window.__pulsarSyncSnapshot",
        "hook scalania (apply)": "window.__pulsarSyncApply",
    }
    for label, needle in runtime_needs.items():
        check(f"[{platform}] runtime: {label}", html.count(needle) == 1, f"{html.count(needle)}x")

    host_tail = "x.srcPath = path; persistTrack(x); return true;"
    check(f"[{platform}] hooki scalania są w runtime (po API hosta)",
          host_tail in html and html.find(host_tail) < html.find("window.__pulsarSyncSnapshot"),
          f"host@{html.find(host_tail)} hook@{html.find('window.__pulsarSyncSnapshot')}")

    # Panel chmury jest wstawiany w locie do ustawień aplikacji. Jeśli zamknięty
    # UI zgubi te zaczepy, panel przestanie się w ogóle pojawiać — dlatego
    # pilnujemy ich obecności.
    footholds = {
        'menu ustawień': 'id="settingsMenu"',
        'treść ustawień': 'id="smBody"',
        'wyszukiwarka ustawień': 'id="smSearch"',
        'pasek zakładek': 'sm-nav',
        'zakładka': 'sm-tab',
        'strona ustawień': 'sm-pane',
    }
    absent = [label for label, needle in footholds.items() if needle not in html]
    check(f"[{platform}] panel chmury ma zaczepy w ustawieniach", not absent,
          ", ".join(absent) or f"{len(footholds)} zaczepów OK")

    # Przycisk „Pobierz tutaj" woła API sieciowe runtime'u. Jeśli zamknięta
    # aplikacja przestanie je wystawiać, przycisk przestanie działać — dlatego
    # sprawdzamy zaczepy, a nie tylko obecność naszego kodu.
    net_api = {
        'API sieciowe (__player.__net)': '__net: {',
        'import utworu (importIdx)': 'importIdx: (i) => netImport(i, null)',
        'klucz netId po imporcie': "netId: r.provider + ':' + r.id",
        'rozpoznanie linku YouTube': 'function ytIdFromText(t)',
    }
    net_missing = [label for label, needle in net_api.items() if needle not in html]
    check(f"[{platform}] runtime wystawia API potrzebne do pobrania utworu", not net_missing,
          ", ".join(net_missing) or f"{len(net_api)} zaczepów OK")

    check(f"[{platform}] silnik w archiwum = źródło",
          files.get("resources/drive-sync.js") == ENGINE.read_bytes(),
          f"{ENGINE.stat().st_size} B")
    # Sam znacznik hooków nie wystarcza: paczki (i zbudowany z nich projekt
    # Androida) muszą nieść dokładnie tę wersję, która leży w repozytorium.
    hooks_source = (SYNC_DIR / "cloud_sync_hooks.js").read_text(encoding="utf-8").strip()
    hooks_start = html.find("/* ---- Cloud sync hooks")
    hooks_end = html.find("/* ---- end cloud sync hooks ---- */", hooks_start)
    hooks_block = (html[hooks_start:hooks_end + len("/* ---- end cloud sync hooks ---- */")].strip()
                   if hooks_start > -1 and hooks_end > -1 else "")
    check(f"[{platform}] hooki scalania w archiwum = źródło",
          hooks_block == hooks_source,
          f"{len(hooks_block)} B vs {len(hooks_source)} B")

    check(f"[{platform}] adapter w archiwum = źródło",
          files.get("resources/cloud-sync.js") == ADAPTER.read_bytes(),
          f"{ADAPTER.stat().st_size} B")


def main() -> int:
    for platform, archive in sorted(TARGETS.items()):
        audit(platform, archive)
    for ok, name, extra in results:
        print(("PASS  " if ok else "FAIL  ") + name + (f"   [{extra}]" if extra else ""))
    failed = [row for row in results if not row[0]]
    print(f"\n{len(results) - len(failed)}/{len(results)} checks passed")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
