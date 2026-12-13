#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

for (const platform of ['Linux', 'Windows']) {
  const html = fs.readFileSync(path.join(__dirname, '..', platform, 'resources', 'index.html'), 'utf8');
  assert.match(html, /document\.body\.classList\.add\('dashboard-shell'\)/,
    `${platform}: the dashboard is the default desktop shell`);
  for (const id of ['homeDashboard', 'dashSidebar', 'dashSidebarPlaylists', 'dashSearch', 'dashFeaturePlay', 'dashRecentGrid', 'dashAlbumGrid', 'dashCenterPage', 'dashCenterList', 'dashboardNowPlaying', 'dashLyricsPreview', 'dashLyricsStage', 'dashStageCover', 'dashLyricsStageLines']) {
    assert.match(html, new RegExp(`id="${id}"`), `${platform}: dashboard includes ${id}`);
  }
  const library = html.match(/function renderLibrary\(\)\{([\s\S]*?)\n  \}\n[\s\S]*?function renderDashboard\(/);
  assert.ok(library, `${platform}: dashboard is rendered with the library state`);
  assert.match(library[1], /renderDashboard\(\)/,
    `${platform}: library changes refresh dashboard cards`);
  const dashboard = html.match(/function renderDashboard\(\)\{([\s\S]*?)\n  function syncDashboardNowPlaying\(/);
  assert.ok(dashboard, `${platform}: dashboard rendering is implemented`);
  const dashboardTranslations = [
    ['Twoja muzyka, Twój wszechświat', 'Your sound, your universe', 'Tu sonido, tu universo'],
    ['Dom dla każdego utworu w Twojej kolekcji.', 'A home for every track in your collection.', 'Un hogar para cada canción de tu colección.'],
    ['OSTATNIO DODANE', 'RECENTLY ADDED', 'AÑADIDO RECIENTEMENTE'],
    ['KONTYNUUJ TAM, GDZIE PRZERWAŁEŚ', 'PICK UP WHERE YOU LEFT OFF', 'CONTINÚA DONDE LO DEJASTE'],
    ['Ostatnio dodane', 'Recently added', 'Añadido recientemente'],
    ['TWOJA KOLEKCJA', 'YOUR COLLECTION', 'TU COLECCIÓN'],
    ['Albumy i playlisty', 'Albums & playlists', 'Álbumes y listas'],
    ['Zobacz wszystko', 'See all', 'Ver todo'],
    ['TERAZ ODTWARZANE', 'NOW PLAYING', 'REPRODUCIENDO'],
    ['AKTUALNY UTWÓR', 'CURRENT TRACK', 'CANCIÓN ACTUAL'],
    ['Teksty utworów', 'Lyrics', 'Letras'],
    ['BIBLIOTEKA LOKALNA', 'LOCAL LIBRARY', 'BIBLIOTECA LOCAL'],
    ['Przeglądaj bibliotekę', 'Browse your library', 'Explorar tu biblioteca'],
    ['PULSAR · DLA TWOJEJ MUZYKI', 'PULSAR · MADE FOR YOUR MUSIC', 'PULSAR · HECHO PARA TU MÚSICA'],
  ];
  for (const [pl, en, es] of dashboardTranslations) {
    assert.ok(html.includes(`data-i18n="${pl}"`),
      `${platform}: dashboard markup uses the Polish source string ${pl}`);
    assert.ok(html.includes(`'${pl}': { en: '${en}', es: '${es}' }`),
      `${platform}: dashboard has complete PL/EN/ES translations for ${pl}`);
  }
  for (const [pl, en, es] of [
    ['Dodaj pierwsze utwory', 'Add your first tracks', 'Añade tus primeras canciones'],
    ['Twoja muzyka pojawi się tutaj.', 'Your music will show up here.', 'Tu música aparecerá aquí.'],
    ['Wybierz utwór z biblioteki', 'Choose a track from your library', 'Elige una canción de tu biblioteca'],
    ['Na razie nic nie jest odtwarzane', 'Nothing playing yet', 'Aún no se reproduce nada'],
  ]) {
    assert.ok(html.includes(`'${pl}': { en: '${en}', es: '${es}' }`),
      `${platform}: dynamic dashboard text has complete PL/EN/ES translations for ${pl}`);
    assert.ok(html.includes(`t('${pl}')`),
      `${platform}: dynamic dashboard text is rendered through localization for ${pl}`);
  }
  assert.match(html, /data-i18n="Zacznij od swojej muzyki"/,
    `${platform}: the empty dashboard state uses the Polish source text`);
  assert.match(dashboard[1], /recentTrackEntries\(\)/,
    `${platform}: recent-track cards follow persisted recently-added ordering`);
  assert.match(dashboard[1], /t\('Twoja muzyka'\).*pluralTracks\(tracks\.length\)/,
    `${platform}: library counts use the selected language's pluralization`);
  assert.match(dashboard[1], /syncDashboardNowPlaying\(\)/,
    `${platform}: rendering keeps the now-playing rail current`);
  assert.match(html, /dashboardEl\.addEventListener\('click'/,
    `${platform}: dashboard track and album cards are interactive`);
  assert.match(html, /id="dashSidebarMore" type="button" data-library-view="net"/,
    `${platform}: More Library opens the discovery tabs starting on Web`);
  assert.match(html, /libraryPanel\.classList\.toggle\('discovery-mode',legacyView\.id==='dashSidebarMore'\)/,
    `${platform}: only More Library enters the discovery-library presentation`);
  assert.match(html, /library-panel\.discovery-mode \.lib-tab\[data-view="tracks"\][\s\S]*?library-panel\.discovery-mode \.lib-tab\[data-view="albums"\]/,
    `${platform}: discovery library hides only the classic Tracks and Albums tabs`);
  assert.match(html, /library-panel\.discovery-mode \.library-tabs \{ display:grid;grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/,
    `${platform}: For You, Web, and Listening use a compact three-tab row`);
  assert.doesNotMatch(html, /<div class="net-browse" id="netBrowse">/,
    `${platform}: the unused Browse genre section is removed from Web`);
  assert.match(html, /library-panel\.discovery-mode \.net-providers \{ display:grid;grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/,
    `${platform}: Web provider filters fit the narrow discovery panel without clipping`);
  assert.match(html, /body\.dashboard-shell:not\(\.retro-mode\) \.cover-display-stack > \.track-title \{\s*width:min\(92vw,1440px\);max-width:92vw;overflow:visible;overflow-wrap:anywhere;text-overflow:clip;white-space:normal/,
    `${platform}: long current-track titles wrap across the viewport instead of truncating at the artwork width`);
  assert.match(html, /body\.fullscreen-mode:not\(\.retro-mode\) \.cover-display-stack > \.track-title \{\s*width:var\(--fullscreen-art-size\);max-width:var\(--fullscreen-art-size\);overflow:hidden;overflow-wrap:normal;text-overflow:ellipsis;white-space:nowrap/,
    `${platform}: fullscreen track title uses the cover-aligned single-line style shown in the reference`);
  assert.match(html, /class="dash-sidebar-brand"><img class="dash-brand-mark" src="icons\/appIcon\.png" alt=""><span>Pulsar<\/span>/,
    `${platform}: the sidebar uses the official Pulsar app icon`);
  assert.doesNotMatch(html, /<div class="dash-brand"><span class="dash-brand-mark">/,
    `${platform}: the duplicate topbar logo is removed`);
  assert.match(html, /function playlistStatsText\(album\)[\s\S]*?formatPlaylistDuration\(totalSeconds\)/,
    `${platform}: playlist details include the track count and combined duration`);
  assert.match(html, /function scanPlaylistDurations\(album\)[\s\S]*?probePlaylistTrackDuration\(track\)/,
    `${platform}: playlists calculate duration from media metadata when track duration is not cached`);
  assert.match(html, /albumDetailMeta\.textContent = playlistStatsText\(album\);scanPlaylistDurations\(album\)/,
    `${platform}: classic playlist details start duration calculation and show its summary`);
  assert.ok(html.includes("escapeHtml(playlistStatsText(album))+'</small>"),
    `${platform}: dashboard playlist details also show the combined duration`);
  const durationFormatter = html.match(/function formatPlaylistDuration\(seconds\)\{[\s\S]*?\n  \}/);
  assert.ok(durationFormatter, `${platform}: playlist duration formatter is extractable`);
  const formatDuration = new Function('t', `${durationFormatter[0]}; return formatPlaylistDuration;`)(key => key);
  assert.equal(formatDuration(21 * 3600 + 10 * 60), '21 godz. 10 min',
    `${platform}: playlist durations format as hours and minutes`);
  assert.match(html, /\.dash-center-track \{ display:grid;grid-template-columns:minmax\(0,1fr\) auto;align-items:center/,
    `${platform}: track rows reserve a separate actions area without disturbing the song hit target`);
  assert.match(html, /\.dash-center-track-main \{ display:grid;grid-template-columns:28px 42px minmax\(0,1fr\) auto;align-items:center/,
    `${platform}: track artwork and metadata remain left-aligned with duration at the trailing edge`);
  assert.match(html, /\.dash-center-track img \{ display:block;align-self:center;width:42px;height:42px;margin:0/,
    `${platform}: playlist artwork is vertically centered in every row`);
  assert.match(html, /\.dash-center-track-main \{ grid-template-columns:24px 36px minmax\(0,1fr\) auto;min-height:40px/,
    `${platform}: compact track rows keep artwork and text aligned while exposing actions`);
  assert.match(html, /id="dashCenterAddMusic"[\s\S]*?addMusic.hidden=dashboardView!=='tracks'/,
    `${platform}: the all-tracks view exposes an add-music/import action`);
  assert.match(html, /dashCenterAddMusic\.addEventListener\('click',[^\n]*addMusicBtn\.click\(\)/,
    `${platform}: the all-tracks add-music action invokes the existing importer`);
  assert.match(html, /id="dashCenterNewPlaylist"[\s\S]*?newPlaylist.hidden=dashboardView!=='playlists'/,
    `${platform}: the playlists view exposes a create-playlist action`);
  assert.match(html, /dashCenterNewPlaylist\.addEventListener\('click',[^\n]*openCreateAlbumModal\(\[\],true\)/,
    `${platform}: the playlist-creation button opens the create flow and allows an empty playlist`);
  assert.match(html, /deleteDashboardPlaylist\(deletePlaylist\.dataset\.dashDeletePlaylist\)/,
    `${platform}: playlist deletion uses a playlist-specific confirmation and keeps its tracks in the library`);
  assert.match(html, /data-dash-track-action="add-to-playlist"[\s\S]*?data-dash-track-action="remove-from-library"/,
    `${platform}: all-tracks rows offer add-to-playlist and remove-from-library actions`);
  assert.match(html, /data-dash-track-action="remove-from-playlist"/,
    `${platform}: playlist rows can remove a track from the current playlist`);
  assert.match(html, /data-dash-delete-playlist=/,
    `${platform}: user playlists can be deleted from the playlist overview`);
  assert.match(html, /openAddToAlbumModal\(\[trackId\]\)[\s\S]*?removeTracks\(\[trackId\],true\)/,
    `${platform}: dashboard actions invoke existing playlist-add and library-remove workflows`);
  assert.match(html, /dashSearchEl\.addEventListener\('input'/,
    `${platform}: dashboard search opens and filters the library`);
  const loadTrack = html.match(/async function loadTrack\(index, opts\)\{([\s\S]*?)\n  function nextTrack/);
  assert.ok(loadTrack, `${platform}: local track loading exists`);
  assert.match(loadTrack[1], /currentIndex = index;[\s\S]*?try \{ syncDashboardNowPlaying\(\); \} catch\(e\)\{\}/,
    `${platform}: selecting a local track updates dashboard now-playing immediately`);
  assert.match(html, /function newestTrackIndex\(list\)[\s\S]*?normalizedAddedAt\(track\)/,
    `${platform}: one timestamp-normalized ordering selects the true newest track`);
  assert.match(html, /let startIdx = newestTrackIndex\(tracks\);[\s\S]*?loadTrack\(startIdx, \{ autoplay: false \}\)/,
    `${platform}: startup loads the newest track paused instead of a stale first entry`);
  const newestHelper = html.match(/(function normalizedAddedAt\(track\)\{[\s\S]*?)\n  function recentTrackEntries/);
  assert.ok(newestHelper, `${platform}: timestamp normalization and newest-index helpers exist`);
  const newestApi = new Function('tracks', `${newestHelper[1]}; return { newestTrackIndex };`)([]);
  assert.equal(newestApi.newestTrackIndex([
    { addedAt: 1_700_000_000_000 },
    { addedAt: 1_700_000_100 },
    { addedAt: 1_600_000_000_000 }
  ]), 1, `${platform}: Unix-second and millisecond timestamps sort consistently`);
  assert.match(html, /function refreshLyrics\(track\)\{\s*const current = track \|\| activeOnlineTrack \|\| tracks\[currentIndex\];\s*if \(current\) fetchLyrics\(current\);/,
    `${platform}: lyrics are fetched for the current track even when karaoke mode is off`);
  assert.match(html, /dashLyricsBtn\.addEventListener\('click',[\s\S]*?setDashboardLyricsFocus\(!document\.body\.classList\.contains\('lyrics-focus-mode'\)\)/,
    `${platform}: the dashboard lyrics button opens and closes the dedicated center view`);
  assert.match(html, /body\.lyrics-focus-mode \.dash-lyrics-stage \{ display:grid !important; \}/,
    `${platform}: focused lyrics replace the dashboard with the centered lyrics stage`);
  assert.match(html, /\.dash-lyrics-stage \{[^}]*place-items:center/,
    `${platform}: the lyrics stage uses viewport-based centering instead of content-height centering`);
  assert.match(html, /\.dash-stage-layout \{[^}]*height:auto;max-height:calc\(100vh - 230px\)/,
    `${platform}: lyrics and artwork stay centered as lyrics are loaded or replaced`);
  assert.match(html, /\.dash-stage-art \{[^}]*max\(160px,calc\(100vh - 260px\)\)/,
    `${platform}: artwork scales down to fit short displays without shifting the layout`);
  assert.match(html, /\.dash-stage-art \{[^}]*position:relative;[^}]*aspect-ratio:1/,
    `${platform}: album artwork provides a square positioning context for the transport`);
  assert.match(html, /\.dash-stage-transport \{ position:absolute;inset:0;z-index:2;pointer-events:none/,
    `${platform}: the artwork hosts a transparent control layer instead of a moved panel`);
  assert.match(html, /\.dash-stage-controls \{ position:absolute;top:50%;left:50%;display:flex;align-items:center/,
    `${platform}: the rebuilt transport is a centered row of independent controls`);
  assert.match(html, /\.dash-stage-control\.play \{ width:52px;height:52px;background:#fff;color:#101116/,
    `${platform}: the main play button is a prominent circular control`);
  assert.match(html, /\.dash-stage-volume \{ position:absolute;right:4%;top:50%/,
    `${platform}: the volume slider is vertical on the artwork edge`);
  assert.match(html, /class="dash-stage-art"><img class="dash-stage-cover"[\s\S]*?class="dash-stage-transport" id="dashStageTransport"[\s\S]*?id="dashStageShuffle"[\s\S]*?id="dashStageVolume"[\s\S]*?id="dashStageSeek"/,
    `${platform}: artwork contains the redesigned playback, seek, and volume controls`);
  assert.match(html, /body\.lyrics-focus-mode \.player,[\s\S]*?body\.lyrics-focus-mode \.bottombar \{ display:none !important; \}/,
    `${platform}: lyrics focus hides the complete dashboard and legacy player interface`);
  for (const control of ['dashStagePrev', 'dashStagePlay', 'dashStageNext', 'dashStageShuffle', 'dashStageRepeat', 'dashStageMic', 'dashStageClose', 'dashStageSeek', 'dashStageVolume']) {
    assert.match(html, new RegExp(`id="${control}"`), `${platform}: fullscreen lyrics include ${control}`);
  }
  assert.match(html, /dashStagePrev\.addEventListener\('click',[^\n]*prevTrack\(\)/,
    `${platform}: fullscreen previous control invokes player navigation`);
  assert.match(html, /dashStagePlay\.addEventListener\('click',[^\n]*togglePlay\(\)/,
    `${platform}: fullscreen play control invokes player playback`);
  assert.match(html, /dashStageNext\.addEventListener\('click',[^\n]*nextTrack\(false\)/,
    `${platform}: fullscreen next control invokes player navigation`);
  assert.match(html, /dashStageShuffle\.addEventListener\('click',[^\n]*toggleShuffle\(\)/,
    `${platform}: fullscreen shuffle control toggles the player's shuffle mode`);
  assert.match(html, /dashStageRepeat\.addEventListener\('click',[^\n]*cycleRepeat\(\)/,
    `${platform}: fullscreen repeat control cycles the player's repeat mode`);
  assert.match(html, /dashStageVolume\.addEventListener\('input',[^\n]*setVolume\(Number\(dashStageVolume\.value\)\)/,
    `${platform}: fullscreen volume slider controls the active player volume`);
  assert.match(html, /dashStageSeek\.addEventListener\('input',[\s\S]*?audio\.currentTime=\(Number\(dashStageSeek\.value\)\/1000\)\*audio\.duration/,
    `${platform}: fullscreen seek slider seeks the active audio`);
  assert.match(html, /dashStageMic\.addEventListener\('click',[^\n]*setDashboardLyricsFocus\(!document\.body\.classList\.contains\('lyrics-focus-mode'\)\)/,
    `${platform}: fullscreen microphone toggles lyrics without exiting fullscreen`);
  assert.match(html, /,body\.fullscreen-mode \.dash-stage-toolbar \{ display:flex; \}/,
    `${platform}: fullscreen toolbar remains visible with or without lyrics`);
  const resetHide = html.match(/function resetHideTimer\(\)\{([\s\S]*?)\n  \}/);
  assert.ok(resetHide, `${platform}: inactivity controls timer exists`);
  assert.doesNotMatch(resetHide[1], /bottomBar\.classList\.add\('hidden'\)|classList\.add\('bar-hidden'\)/,
    `${platform}: the regular playback panel stays visible until fullscreen is activated`);
  assert.match(html, /if\(on\)resetHideTimer\(\);else showBarPersistent\(\)/,
    `${platform}: fullscreen exit restores the persistent playback panel`);
  assert.match(html, /body\.fullscreen-mode:not\(\.lyrics-focus-mode\)\.fullscreen-controls-idle \.dash-stage-toolbar \{ opacity:0;pointer-events:none/,
    `${platform}: the no-lyrics fullscreen toolbar auto-hides when playback controls idle`);
  assert.match(html, /body\.fullscreen-mode:not\(\.lyrics-focus-mode\)\.fullscreen-controls-idle \.center-seek-row \{ opacity:0;transform:translateY\(10px\);pointer-events:none; \}/,
    `${platform}: the no-lyrics fullscreen seek row auto-hides with the toolbar`);
  assert.match(html, /fullscreenControlsTimer=setTimeout\(function\(\)[\s\S]*?classList\.add\('fullscreen-controls-idle'\)/,
    `${platform}: fullscreen controls auto-hide after inactivity even while paused`);
  assert.match(html, /body\.fullscreen-mode \.cover-wrap \{ width:var\(--fullscreen-art-size\);height:var\(--fullscreen-art-size\); \}[\s\S]*?body\.fullscreen-mode \.dash-stage-art \{ width:var\(--fullscreen-art-size\); \}/,
    `${platform}: fullscreen artwork has the same dimensions in both modes`);
  assert.match(html, /function prepareFullscreenArtworkSwap\(img\)[\s\S]*?function finishFullscreenArtworkSwap\(img\)[\s\S]*?function setDashboardArtwork\(img,url\)[\s\S]*?finishFullscreenArtworkSwap\(img\)/,
    `${platform}: fullscreen artwork crossfades old and new covers without a blank frame`);
  assert.match(html, /function setDashboardTrackLabel\(el,value\)[\s\S]*?fullscreen-track-label-in/,
    `${platform}: fullscreen track title and artist animate with the cover change`);
  assert.match(html, /\.fullscreen-art-outgoing\.leaving \{ animation:fullscreenArtOut \.58s ease both; \}/,
    `${platform}: old cover fades away smoothly after the new one loads`);
  assert.match(html, /\.fullscreen-track-label-in \{ animation:fullscreenTrackLabelIn \.58s/,
    `${platform}: title and artist transition duration matches the artwork`);
  assert.match(html, /class="fullscreen-cover-blur" aria-hidden="true"/,
    `${platform}: one shared artwork blur layer is present for fullscreen modes`);
  assert.match(html, /\.fullscreen-cover-blur::before \{[^}]*background-image:var\(--fullscreen-artwork,none\)[^}]*filter:blur\(10px\)/,
    `${platform}: fullscreen artwork uses a subtle 10px blur`);
  assert.match(html, /body\.fullscreen-mode \.fullscreen-cover-blur \{ display:block; \}/,
    `${platform}: the low-radius blur is visible in fullscreen`);
  assert.match(html, /document\.body\.style\.setProperty\('--fullscreen-artwork',fullscreenArtwork\)/,
    `${platform}: fullscreen blur follows the current track artwork`);
  assert.doesNotMatch(html, /--lyrics-artwork|dash-lyrics-stage::before/,
    `${platform}: lyrics focus does not add a second heavy artwork blur`);
  assert.match(html, /body\.fullscreen-mode\.three-d-mode \.ambient-3d-canvas \{ opacity:\.78; \}/,
    `${platform}: the 3D canvas remains prominent in fullscreen`);
  assert.match(html, /\.fullscreen-cover-blur \{ position:fixed;inset:-16%;z-index:-1;display:none;/,
    `${platform}: the artwork blur sits behind the 3D fullscreen scene`);
  assert.match(html, /background-size:cover;filter:blur\(10px\);opacity:\.18;/,
    `${platform}: fullscreen artwork is only a faint blurred color wash`);
  assert.match(html, /body\.fullscreen-mode \.vignette \{ opacity:\.1; \}/,
    `${platform}: fullscreen vignette overlay opacity is reduced to 10 percent`);
  assert.match(html, /body\.fullscreen-mode \.cover-controls \{ gap:clamp\(8px,2vw,22px\);opacity:1; \}[\s\S]*?body\.fullscreen-mode \.cover-control\.play-cover \{ width:52px;height:52px; \}/,
    `${platform}: standard fullscreen transport matches the lyrics-stage control row`);
  assert.match(html, /body\.fullscreen-mode \.cover-wrap > \.fullscreen-btn,body\.fullscreen-mode \.cover-wrap > \.cover-add-btn \{ display:none !important; \}/,
    `${platform}: fullscreen reuses the shared toolbar instead of stacking duplicate cover buttons`);
  assert.match(html, /body\.fullscreen-mode \.center-seek-row \{ position:fixed;left:50%;bottom:6%[\s\S]*?body\.fullscreen-mode \.dash-stage-seek \{ position:fixed;left:50%;right:auto;bottom:6%/,
    `${platform}: seek bars share the same full-screen position with and without lyrics`);
  assert.match(html, /<div class="dash-stage-toolbar" id="dashStageToolbar">[\s\S]*?<section class="dash-lyrics-stage" id="dashLyricsStage"/,
    `${platform}: shared fullscreen toolbar is outside the lyrics-only section`);
  assert.match(html, /body\.lyrics-focus-mode\.lyrics-toolbar-idle \.dash-stage-transport \{ opacity:0;pointer-events:none/,
    `${platform}: fullscreen playback and seek controls auto-hide with the toolbar`);
  assert.match(html, /window\.addEventListener\('keydown',revealLyricsToolbar/,
    `${platform}: keyboard activity reveals the lyrics controls even if focus was on a dashboard button`);
  assert.match(html, /id="dashStageBackground"[\s\S]*?dashStageBackground\.addEventListener\('click',[\s\S]*?ambientStyleBtn\.click\(\)/,
    `${platform}: the lyric stage keeps a control for switching the visual background`);
  assert.match(html, /body\.three-d-mode \.ambient-3d-canvas \{ z-index:0;opacity:1; \}/,
    `${platform}: the GPU background is layered above the page background in every view`);
  assert.match(html, /body\.dashboard-shell\.three-d-mode:not\(\.fullscreen-mode\) \.player \{ background:linear-gradient/,
    `${platform}: dashboard surfaces let the active 3D background show through`);
  assert.match(html, /function togglePlayerLyrics\(\)\{\s*if\(document\.body\.classList\.contains\('retro-mode'\)\)\{[\s\S]*?lyricsOn=!lyricsOn;[\s\S]*?lyricsSetBox\(\);[\s\S]*?if\(lyricsOn\)refreshLyrics\(\);[\s\S]*?return;\s*\}[\s\S]*?if\(document\.body\.classList\.contains\('lyrics-focus-mode'\)\)\{\s*setDashboardLyricsFocus\(false\);[\s\S]*?setFullscreen\(true\);[\s\S]*?\}else\{\s*setFullscreen\(true\);\s*setDashboardLyricsFocus\(true\);\s*\}/,
    `${platform}: standard microphone switches between lyrics focus and fullscreen without lyrics; retro microphone stays inline`);
  assert.match(html, /const migrateInlineLyrics=entering&&!document\.body\.classList\.contains\('retro-mode'\)&&lyricsOn;[\s\S]*?if\(migrateInlineLyrics\)clearClassicLyricsState\(\);[\s\S]*?if\(migrateInlineLyrics\)setDashboardLyricsFocus\(true\)/,
    `${platform}: entering fullscreen migrates active classic lyrics to the proper lyrics stage`);
  assert.match(html, /function clearClassicLyricsState\(\)[\s\S]*?lyricsOn=false;[\s\S]*?setItem\('playerLyricsOn','0'\);[\s\S]*?lyricsSetBox\(\);/,
    `${platform}: migrated lyrics clear the legacy overlay so toggling lyrics off stays off`);
  assert.match(html, /body\.lyrics-side \.lyrics-box \{\s*position: fixed; right: clamp\(24px, 5vw, 96px\); left: auto;/,
    `${platform}: standard player places lyrics on the right and leaves artwork on the left`);
  assert.match(html, /body\.retro-mode \.cover-display-stack > #lyricsBox[^}]*order:4[^}]*max-height:min\(25vh,220px\)[^}]*border:0[^}]*background:transparent/,
    `${platform}: classic lyrics render below the track metadata without a surrounding panel`);
  assert.match(html, /body\.retro-mode \.cover-display-stack \.lyrics-line \{[^}]*background:rgba\(4,15,22,\.28\)/,
    `${platform}: only individual lyric lines receive a subtle backdrop`);
  assert.match(html, /fsLyricsBtnEl\.addEventListener\('click',[^\n]*togglePlayerLyrics\(\)/,
    `${platform}: the cover microphone keeps the classic player in place while showing lyrics`);
  assert.match(html, /\.dash-lyrics-preview[^}]*overflow:auto/,
    `${platform}: the right-side lyrics preview can scroll through the full song`);
  assert.match(html, /\.dash-preview-line\.active[^}]*color:#fff/,
    `${platform}: the current sung line is highlighted in the right-side lyrics preview`);
  assert.match(html, /function dashboardLyricTimeline\(\)[\s\S]*?estimated:true/,
    `${platform}: unsynced plain lyrics get a duration-based progress highlight instead of remaining unhighlighted`);
  assert.match(html, /function dashboardLyricsWordsValid\(line\)[\s\S]*?line\.words/,
    `${platform}: word-timed lyric lines are detected instead of treated as one indivisible line`);
  assert.match(html, /function dashboardLyricsWordsForLine\(line,lineIndex\)[\s\S]*?return dashboardLyricsWordsValid\(line\)\?line\.words:null/,
    `${platform}: only real word-level timing creates per-word spans`);
  assert.match(html, /function dashboardLyricsLineDuration\(lineIndex\)[\s\S]*?const untilNext=nextLine[\s\S]*?mediaDuration-offset-start/,
    `${platform}: lines without word sync use their own line-level time range`);
  const lineDurationHelper = html.match(/  function dashboardLyricsLineDuration\(lineIndex\)\{[\s\S]*?\n  \}/);
  assert.ok(lineDurationHelper, `${platform}: line duration helper is extractable`);
  const getLineDuration = new Function('dashboardLyricTimeline', 'audio', 'tracks', 'currentIndex', 'activeOnlineTrack', 'lyricsOffset',
    `${lineDurationHelper[0]}; return dashboardLyricsLineDuration;`)(
      () => [{ t: 2, txt: 'First verse' }, { t: 6, txt: 'Second verse' }],
      { duration: 12 }, [], -1, null, () => 0
    );
  assert.equal(getLineDuration(0), 4,
    `${platform}: a line highlight lasts until the next lyric line`);
  assert.equal(getLineDuration(1), 6,
    `${platform}: final line highlight lasts through the remaining track duration`);
  assert.match(html, /function dashboardLyricsLineClass\(line,lineIndex\)[\s\S]*?has-line-timing/,
    `${platform}: unsynced lines use a distinct line-level highlight mode`);
  assert.match(html, /preview\._lyricsDuration!==mediaDuration/,
    `${platform}: preview rebuilds line timing when audio duration becomes available`);
  assert.match(html, /dash-preview-line.*?dashboardLyricsWordMarkup\(line,index\)/,
    `${platform}: right-rail lyrics render individual timestamped word spans`);
  assert.match(html, /dash-stage-line.*?dashboardLyricsWordMarkup\(line,index\)/,
    `${platform}: fullscreen lyrics render individual timestamped word spans`);
  assert.match(html, /function updateDashboardLyricsWordProgress\(\)[\s\S]*?--line-progress[\s\S]*?--word-progress/,
    `${platform}: line-only lyrics fill top-to-bottom while word-synced lyrics retain word progress`);
  assert.match(html, /function dashboardLyricsWordClock\(timestamp\)[\s\S]*?requestAnimationFrame\(dashboardLyricsWordClock\)/,
    `${platform}: lyric highlighting advances smoothly between audio timeupdate events`);
  assert.match(html, /\.dash-preview-line\.active\.has-line-timing,[^}]*linear-gradient\(180deg/,
    `${platform}: line-level highlighting sweeps from top to bottom`);
  assert.match(html, /\.dash-lyric-word\.sung \{[^}]*linear-gradient\(90deg/,
    `${platform}: word-level highlight uses a per-word left-to-right fill`);
  assert.match(html, /host\.dataset\.activeIndex='';[\s\S]*?updateDashboardLyricsProgress\(\)/,
    `${platform}: rebuilding the lyrics view resets its active line before repainting progress`);
  assert.match(html, /\.dash-stage-layout \{ position:relative;z-index:1;display:grid;grid-template-columns:minmax\(260px/,
    `${platform}: focused lyrics use the reference artwork-left, lyrics-right composition`);
  assert.match(html, /<div class="dash-now-track"><div class="dash-now-art-wrap">[\s\S]*?<div class="dash-now-meta">/,
    `${platform}: the playing track title and artist stay adjacent to their cover art`);
  assert.match(html, /lyrics-toolbar-idle \.dash-stage-toolbar \{ opacity:0;pointer-events:none/,
    `${platform}: focused lyrics controls auto-hide when the pointer is idle`);
  assert.match(html, /dashSettingsBtn\.addEventListener\('click',function\(event\)\{event\.stopPropagation\(\);settingsBtn\.click\(\);\}\)/,
    `${platform}: settings opener prevents the outside-click handler from immediately dismissing the settings panel`);
  assert.match(html, /\.dash-sidebar\s*\{[^}]*backdrop-filter:blur\(/,
    `${platform}: the playlist rail uses translucent glass styling`);
  assert.match(html, /background: linear-gradient\(145deg,rgba\(18,25,36,\.68\),rgba\(10,14,21,\.64\)\)/,
    `${platform}: the center dashboard panel remains visibly translucent over the ambient background`);
  assert.match(html, /background:linear-gradient\(160deg,rgba\(18,26,37,\.66\),rgba\(8,14,22,\.64\)\)/,
    `${platform}: the now-playing rail uses translucent glass rather than an opaque fill`);
  assert.match(html, /background:rgba\(8,12,18,\.74\);box-shadow:0 16px 42px/,
    `${platform}: the playback footer allows the background to show through`);
  assert.match(html, /\.dash-topbar \{[^}]*background:linear-gradient\(rgba\(14,20,29,\.98\),rgba\(14,20,29,\.96\)\)/,
    `${platform}: the sticky top bar stays opaque enough not to collide visually with scrolled cards`);
  assert.match(html, /body\.dashboard-shell:not\(\.retro-mode\):not\(\.fullscreen-mode\) \.home-dashboard \{[^}]*scrollbar-width:none;-ms-overflow-style:none/,
    `${platform}: the dashboard scrollbar is hidden in Firefox and legacy Microsoft browsers`);
  assert.match(html, /body\.dashboard-shell:not\(\.retro-mode\):not\(\.fullscreen-mode\) \.home-dashboard::\-webkit-scrollbar \{ display:none;width:0;height:0; \}/,
    `${platform}: the dashboard scrollbar is hidden in WebKit without disabling scrolling`);
  assert.match(html, /\.home-dashboard::-webkit-scrollbar-track[^}]*background-color:transparent !important/,
    `${platform}: the main dashboard scrollbar track is forcibly transparent in WebKit`);
  assert.match(html, /::-webkit-scrollbar-track[^}]*background:transparent/,
    `${platform}: dashboard scrollbar tracks have no opaque background`);
  assert.match(html, /body\.dashboard-shell:not\(\.retro-mode\):not\(\.fullscreen-mode\) \.home-dashboard \{[^}]*overflow-y:auto/,
    `${platform}: the dashboard scrolls within the player viewport`);
  assert.match(html, /body\.dashboard-shell\.fullscreen-mode \.home-dashboard \{ display:none !important; \}/,
    `${platform}: fullscreen hides the dashboard view`);
  assert.match(html, /html:fullscreen,html:fullscreen body,body\.fullscreen-mode \{ scrollbar-width:none/,
    `${platform}: fullscreen hides browser scrollbars that appear as white viewport edges`);
  assert.match(html, /body\.fullscreen-mode::-webkit-scrollbar \{ display:none;width:0;height:0;background:transparent; \}/,
    `${platform}: fullscreen hides WebKit horizontal and vertical scrollbar tracks`);
  assert.match(html, /id="dashFullscreenBtn"[\s\S]*?id="dashQueueBtn"[\s\S]*?id="dashSettingsBtn"/,
    `${platform}: fullscreen, queue and settings controls sit together in the now-playing header`);
  assert.match(html, /if \(currentIndex < 0\) loadTrack\(newestTrackIndex\(tracks\), \{ autoplay: false \}\)/,
    `${platform}: importing into an idle player loads the newest added track without autoplay`);
  assert.match(html, /target:'#dashSidebarTracks'[\s\S]*?dashView:'tracks'/,
    `${platform}: onboarding explains how to browse tracks in the new left-rail layout`);
  console.log(`${platform}: dashboard shell and interaction checks passed`);
}
