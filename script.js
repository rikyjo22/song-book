(() => {
  'use strict';

  const HTML_ESCAPE_MAP = Object.freeze({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' });
  // Pemutaran file Drive memakai endpoint media yang tersedia di backend manager.
  const API_URL = 'https://script.google.com/macros/s/AKfycbwVEY2kHBVjDSYYA5trip1IyOGk9QaqnBlhyn8DrVoFJHwZoeu4VcOJmJT3WOyUssIHIQ/exec';
  const CACHE_KEY = 'song-book:songs:v4';
  const VISIBLE_SONG_TAGS_CACHE_KEY = 'song-book:visible-tags:v1';
  const ACTIVE_TAG_FILTERS_KEY = 'song-book:active-tag-filters:v1';
  const SCHEDULE_KEY = 'song-book:worship-schedules:v1';
  // Dedicated database for score/partitur images. Reference audio/video uses a separate DB.
  const SCHEDULE_IMAGE_DB_NAME = 'song-book:schedule-images:v1';
  const ACTIVE_SCHEDULE_KEY = 'song-book:active-worship-schedule:v1';
  const SCHEDULES_DISABLED_KEY = 'song-book:worship-schedules-disabled:v1';
  const ACTIVE_SCHEDULE_SHARE_KEY = 'song-book:active-schedule-share:v1';
  const SCHEDULE_INTRO_CACHE_KEY = 'song-book:schedule-intros:v1';
  const INSTRUMENT_PROFILE_KEY = 'song-book:instrument-profile:v1';
  const PROFILE_USER_NAME_KEY = 'song-book:profile-user-name:v1';
  const PROFILE_USER_ID_KEY = 'song-book:profile-user-id:v1';
  const THEME_MODE_KEY = 'song-book:theme-mode:v1';
  const THEME_CHOICE_KEY = 'song-book:theme-choice:v1';
  const FONT_STYLE_KEY = 'song-book:font-style:v1';
  const FONT_SIZE_KEY = 'song-book:font-size:v1';
  const KEY_WATERMARK_SETTINGS_KEY = 'song-book:key-watermark-settings:v1';
  const SIDEBAR_ORDER_KEY = 'song-book:sidebar-order:v1';
  const OFFLINE_APP_ENABLED_KEY = 'song-book:offline-app-enabled:v1';
  const OFFLINE_DATA_CHOICE_KEY = 'song-book:offline-data-choice:v1';
  const OFFLINE_DOWNLOAD_STATE_KEY = 'song-book:offline-image-download:v1';
  // Use the same picker in every browser; native date controls differ widely.
  const DATE_INPUT_TYPE = 'text';
  const CATEGORIES = [
    { code: 'ALL', label: 'Semua' }, { code: 'PS', label: 'Psallo' },
    { code: 'NR', label: 'Nyanyian Rohani' }, { code: 'SP', label: 'Tambahan' },
    { code: 'ZR', label: 'Zangkoor' }, { code: 'KMR', label: 'Kaum Muda' },
    { code: 'SM', label: 'Sekolah Minggu' }, { code: 'OTH', label: 'Other' }
  ];
  const songList = document.getElementById('song-list');
  const status = document.getElementById('list-status');
  const count = document.getElementById('song-count');
  const syncStatus = document.getElementById('sync-status');
  const refreshButton = document.getElementById('refresh-button');
  const instrumentProfilePanel = document.getElementById('instrument-profile-panel');
  const instrumentFilterSelect = document.getElementById('instrument-filter-select');
  const profileUserNameInput = document.getElementById('profile-user-name');
  const instrumentFilterStatus = document.getElementById('instrument-filter-status');
  const offlineSettingsButton = document.getElementById('open-offline-settings');
  const offlineSettingsLabel = document.getElementById('offline-settings-label');
  const offlineStorageUsage = document.getElementById('offline-storage-usage');
  const offlineSettingsWarning = document.getElementById('offline-settings-warning');
  const offlineSettingsStatus = document.getElementById('offline-settings-status');
  const search = document.getElementById('search-input');
  const clearSearchButton = document.getElementById('clear-search');
  const searchBox = search?.closest('.search-box');
  const mySongsSearch = document.getElementById('my-songs-search');
  const mySongsCategoryFilter = document.getElementById('my-songs-category-filter');
  const mySongsSortSelect = document.getElementById('my-songs-sort-select');
  const collectionCategoryFilter = document.getElementById('collection-category-filter');
  const collectionSortSelect = document.getElementById('collection-sort-select');
  const mySongsCategoryChips = document.getElementById('my-songs-category-chips');
  const mySongsList = document.getElementById('my-songs-list');
  const mySongsStatus = document.getElementById('my-songs-status');
  const mySongsCount = document.getElementById('my-songs-count');
  const collectionActiveSchedule = document.getElementById('collection-active-schedule');
  const mySongsActiveSchedule = document.getElementById('my-songs-active-schedule');
  const appToast = document.getElementById('app-toast');
  const appToastHome = appToast?.parentElement || document.body;
  let appToastTimer = 0;
  const uploadMySongsButton = document.getElementById('upload-my-songs');
  const cancelMySongUploadButton = document.getElementById('cancel-my-song-upload');
  const mySongUploadAccessDialog = document.getElementById('my-song-upload-access-dialog');
  const mySongUploadAccessForm = document.getElementById('my-song-upload-access-form');
  const mySongUploadAccessCode = document.getElementById('my-song-upload-access-code');
  let isMySongUploadMode = false;
  const selectedMySongUploadIds = new Set();
  const mySongDialog = document.getElementById('my-song-dialog');
  const mySongForm = document.getElementById('my-song-form');
  const mySongInstrumentList = document.getElementById('my-song-instruments');
  const mySongReferenceList = document.getElementById('my-song-references');
  const mySongReferenceTemplate = document.getElementById('my-song-reference-template');
  let mySongReferenceRowCounter = 0;
  const mySongContentInput = document.getElementById('my-song-content');
  const mySongHighlight = document.getElementById('my-song-highlight');
  const MY_SONG_DB = 'song-book:local-library:v1';
  const MY_SONG_STORE = 'songs';
  const deleteMySongDialog = document.getElementById('delete-my-song-dialog');
  let editingMySongId = '';
  let editingMySong = null;
  let pendingMySongDeleteId = '';
  const filters = document.getElementById('category-filters');
  const tagFilters = document.getElementById('tag-filters');
  const dialog = document.getElementById('song-dialog');
  const preview = document.getElementById('song-preview');
  const scheduleList = document.getElementById('schedule-list');
  const scheduleStatus = document.getElementById('schedule-status');
  const scheduleEditDialog = document.getElementById('schedule-edit-dialog');
  const scheduleEditForm = document.getElementById('schedule-edit-form');
  const scheduleContentInput = document.getElementById('schedule-content-input');
  const scheduleContentHighlight = document.getElementById('schedule-content-highlight');
  const scheduleViewDialog = document.getElementById('schedule-view-dialog');
  const scheduleViewList = document.getElementById('schedule-view-list');
  const scheduleIntroDialog = document.getElementById('schedule-intro-dialog');
  const scheduleIntroForm = document.getElementById('schedule-intro-form');
  const removeScheduleIntroDialog = document.getElementById('remove-schedule-intro-dialog');
  const removeScheduleIntroMessage = document.getElementById('remove-schedule-intro-message');
  const deleteScheduleDialog = document.getElementById('delete-schedule-dialog');
  const deleteScheduleMessage = document.getElementById('delete-schedule-message');
  const scheduleIntroNameButton = document.getElementById('schedule-intro-name-button');
  const refreshScheduleIntroButton = document.getElementById('refresh-schedule-intro');
  const removeScheduleIntroButton = document.getElementById('remove-schedule-intro');
  const scheduleIntroActionsGroup = document.getElementById('schedule-intro-actions-group');
  const chordModeSelect = document.getElementById('chord-mode');
  const transposeControls = document.getElementById('transpose-controls');
  const transposeKeySelect = document.getElementById('transpose-key');
  const scoreSection = document.getElementById('score-section');
  const closeScorePreviewButton = document.getElementById('close-score-preview');
  const scoreInstruments = document.getElementById('score-instruments');
  const scorePages = document.getElementById('score-pages');
  const scoreCarouselControls = document.getElementById('score-carousel-controls');
  const scoreImageDialog = document.getElementById('score-image-dialog');
  const fullScoreImage = document.getElementById('score-image-full');
  const scoreImagePrevious = document.getElementById('score-image-previous');
  const scoreImageNext = document.getElementById('score-image-next');
  const scoreImageInstruments = document.getElementById('score-image-instruments');
  const scoreImageReferenceButton = document.getElementById('score-image-reference-button');
  const scoreImagePosition = document.getElementById('score-image-position');
  const scoreImageSource = document.getElementById('score-image-source');
  const scoreKeyWatermark = document.getElementById('score-key-watermark');
  const scoreKeyWatermarkValue = document.getElementById('score-key-watermark-value');
  const keyWatermarkDialog = document.getElementById('key-watermark-dialog');
  const keyWatermarkForm = document.getElementById('key-watermark-form');
  const keyWatermarkPreview = document.getElementById('key-watermark-preview');
  const scoreIntroBackButton = document.getElementById('score-intro-back-button');
  const scorePreviousGeneralSongButton = document.getElementById('score-previous-general-song-button');
  const scoreGeneralSongPosition = document.getElementById('score-general-song-position');
  const scoreNextGeneralSongButton = document.getElementById('score-next-general-song-button');
  const scoreNextGeneralSongLabel = document.getElementById('score-next-general-song-label');
  let songs = [];
  let mySongs = [];
  let mySongsLoaded = false;
  const collectionSearchTextCache = new WeakMap();
  const mySongSearchTextCache = new WeakMap();
  const songReferencesCache = new WeakMap();
  let collectionSearchRenderTimer = 0;
  // Song data stays indexed in memory; card elements are created only for the
  // current viewport and its scroll buffer.
  let collectionCardSource = null;
  let collectionCardSort = '';
  let collectionCardRecords = [];
  let collectionVisibleRecords = [];
  let collectionVirtualMode = false;
  let collectionWindowStart = -1;
  let collectionWindowEnd = -1;
  let collectionWindowVisibleCount = -1;
  let collectionWindowFrame = 0;
  let collectionTopSpacer = null;
  let collectionBottomSpacer = null;
  let mySongsRenderGeneration = 0;
  let activeCategory = 'ALL';
  const activeTagFilters = new Set();
  try {
    const savedTagFilters = JSON.parse(localStorage.getItem(ACTIVE_TAG_FILTERS_KEY) || '[]');
    if (Array.isArray(savedTagFilters)) savedTagFilters.forEach((id) => activeTagFilters.add(String(id)));
  } catch (ignored) {}
  let visibleSongTags = [];
  let collectionSort = 'title-asc';
  let mySongsSort = 'title-asc';
  let preferredInstrument = readInstrumentProfile();
  let offlineDataChoice = readOfflineDataChoice();
  let preferredUserName = readProfileUserName();
  let preferredUserId = readProfileUserId();
  let offlineAppEnabled = readOfflineAppEnabled();
  let offlineStorageUsageRequestId = 0;
  let currentSongIndex = -1;
  let currentPreviewSongs = [];
  let currentPreviewSong = null;
  let currentPreviewFromCollection = false;
  let previewRenderGeneration = 0;
  let previewZoom = 1;
  let pinchStart = null;
  let sourcePreviewKey = 'C';
  let selectedPreviewKey = 'C';
  let callbackCounter = 0;
  let instrumentOptionsLoaded = false;
  let mySongInstrumentNames = [];
  let cacheAvailable = false;
  let cachedSongsUpdatedAt = null;
  let isLoadingSongs = false;
  let schedules = [];
  let schedulesDisabled = false;
  let scheduleTitleBeforeEdit = null;
  let activeScheduleId = '';
  let draggedRow = null;
  let dragPointerId = null;
  let editingEntry = null;
  let viewedScheduleId = '';
  let scheduleIntroRequestId = 0;
  let scheduleIntroCameraStream = null;
  let capturedScheduleIntroFile = null;
  let introGeneralNavigationActive = false;
  let introGeneralSongIndex = -1;
  let scheduleIntros = readScheduleIntroCache();
  const pendingScheduleIntroUpdates = {};
  const songSectionPattern = /^(?:(?:\d+[.)]?\s*)?)(intro|opening|bait|verse|stanza|reff|refrain|chorus|pre[ -]?(?:reff|chorus)|post[ -]?(?:reff|chorus)|bridge|intermezzo|itermezzo|interlude|instrumental|music|musik|solo|coda|outro|ending|tag|vamp|reprise)(?:\s+(?:ke[- ]?)?\d+)?$/i;
  let activeScoreFiles = [];
  let activeScoreInstrument = '';
  let scoreViewerFromList = false;
  let activeScoreIndex = 0;
  let scoreImageMode = 'score';
  let activeScheduleIntro = null;
  let activeWorshipKeyWatermarkEnabled = false;
  let activeWorshipKeyWatermarkSettings = null;
  let preferredKeyWatermarkSettings = readKeyWatermarkSettings();
  let scoreImageReturnTarget = 'lyrics';
  let scoreControlsHideTimer = 0;
  let scoreSwipeStart = null;
  let scoreImageZoom = 1;
  let scoreImagePanX = 0;
  let scoreImagePanY = 0;
  let scoreImagePinchStart = null;
  let scoreImagePanStart = null;
  let resolveIntroRemovalConfirmation = null;
  let pendingScheduleDeletionId = '';
  const shareDialog = document.getElementById('schedule-share-dialog');
  const pullDialog = document.getElementById('schedule-pull-dialog');
  let shareTimer = 0;
  let sharePullerSyncInFlight = false;
  let lastSharePullerSyncAt = 0;
  let activeScheduleShare = readActiveScheduleShare();
  const scheduleImageObjectUrls = new Map();
  const offlineImageObjectUrls = new Map();
  const offlineImageKeys = new Set();
  const offlineImageSources = new Map();
  let offlineImageCacheLoaded = false;
  let offlineImageCacheLoadPromise = null;
  let offlineImageDownloadInFlight = false;
  let shareExpiresAt = activeScheduleShare ? activeScheduleShare.expiresAt : 0;

  const instrumentProfileButton = document.getElementById('instrument-filter-open');
  const profileSaveButton = document.getElementById('apply-instrument-filter');
  const requiredProfileDialog = document.getElementById('required-profile-dialog');
  const requiredProfileForm = document.getElementById('required-profile-form');
  const requiredProfileNameInput = document.getElementById('required-profile-name');
  const requiredProfileMessage = document.getElementById('required-profile-message');
  const requiredProfileStatus = document.getElementById('required-profile-status');
  const scheduleDatePicker = document.getElementById('schedule-date-picker');
  const scheduleDatePickerTitle = document.getElementById('schedule-date-picker-title');
  const scheduleDateDays = document.getElementById('schedule-date-days');
  let scheduleDatePickerScheduleId = '';
  let scheduleDatePickerMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const themeModeSelect = document.getElementById('theme-mode-select');
  const themeChoiceSelect = document.getElementById('theme-choice-select');
  const fontStyleSelect = document.getElementById('font-style-select');
  const fontSizeSelect = document.getElementById('font-size-select');
  const fontSizeValue = document.getElementById('font-size-value');
  const keyWatermarkSettingsButton = document.getElementById('open-key-watermark-settings');
  const scheduleKeyWatermarkEnabledInput = document.getElementById('schedule-key-watermark-enabled');
  const themeChoiceField = document.getElementById('theme-choice-field');
  let profileSaveFeedbackTimer = 0;
  const fontSizeBaselines = new WeakMap();
  const fontSizeOriginalInlineStyles = new WeakMap();
  const fontSizeScaledElements = new Set();
  let activeFontSizeMultiplier = 1;
  initializeThemePreferences();
  themeModeSelect.addEventListener('change', applyThemePreferences);
  themeChoiceSelect.addEventListener('change', applyThemePreferences);
  fontStyleSelect.addEventListener('change', applyThemePreferences);
  fontSizeSelect.addEventListener('input', applyThemePreferences);
  fontSizeSelect.addEventListener('change', applyThemePreferences);
  instrumentProfileButton.title = preferredInstrument ? `Profil: ${preferredInstrument}` : 'Profil';
  document.getElementById('refresh-instrument-filter').addEventListener('click', (event) => {
    loadInstrumentOptions(event.currentTarget);
  });
  function saveProfile(userName = profileUserNameInput.value.trim()) {
    const isFirstNameSave = !preferredUserName;
    if (!userName) {
      instrumentFilterStatus.textContent = 'Masukkan nama pengguna untuk menyimpan Profil.';
      requiredProfileStatus.textContent = 'Nama pengguna harus diisi.';
      (requiredProfileDialog.open ? requiredProfileNameInput : profileUserNameInput).focus();
      return false;
    }
    if (!saveInstrumentProfile(instrumentFilterSelect.value, userName)) {
      instrumentFilterStatus.textContent = 'Profil tidak dapat disimpan di perangkat ini.';
      requiredProfileStatus.textContent = 'Nama pengguna tidak dapat disimpan. Periksa penyimpanan perangkat lalu coba lagi.';
      return false;
    }
    if (isFirstNameSave) trackSuccessfulAction('user_name_set_success');
    profileUserNameInput.value = userName;
    window.clearTimeout(profileSaveFeedbackTimer);
    profileSaveButton.textContent = 'Tersimpan ✓';
    profileSaveButton.classList.add('is-saved');
    instrumentFilterStatus.textContent = 'Profil berhasil disimpan di perangkat ini.';
    requiredProfileStatus.textContent = '';
    if (requiredProfileDialog.open) requiredProfileDialog.close();
    profileSaveFeedbackTimer = window.setTimeout(() => {
      profileSaveButton.textContent = 'Simpan Profil';
      profileSaveButton.classList.remove('is-saved');
    }, 2500);
    return true;
  }
  profileSaveButton.addEventListener('click', () => saveProfile());
  requiredProfileForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const userName = requiredProfileNameInput.value.trim();
    if (!userName) {
      requiredProfileStatus.textContent = 'Nama pengguna harus diisi.';
      requiredProfileNameInput.focus();
      return;
    }
    profileUserNameInput.value = userName;
    saveProfile(userName);
  });
  requiredProfileDialog.addEventListener('cancel', (event) => event.preventDefault());
  requiredProfileDialog.addEventListener('click', (event) => {
    if (event.target === requiredProfileDialog) event.preventDefault();
  });
  requiredProfileDialog.addEventListener('close', () => {
    if (readProfileUserName()) return;
    window.setTimeout(() => {
      if (!requiredProfileDialog.open && !readProfileUserName()) openRequiredProfile();
    }, 0);
  });
  function setStatus(message) { status.textContent = message; }
  function setSyncStatus(message) { syncStatus.textContent = message; if (document.querySelector('.sidebar-nav-item.is-active')?.dataset.appView === 'collection' && typeof updateHeaderIdentity === 'function') updateHeaderIdentity('collection'); }
  function formatTempo(value) {
    const tempo = String(value == null ? '' : value).trim().replace(/\s*BPM\s*$/i, '').trim();
    if (!tempo) return '';
    return /^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(tempo) ? `${tempo} BPM` : tempo;
  }
  function displaySongNumber(value) {
    const number = String(value || '').trim();
    return number.match(/\d+/)?.[0] || '';
  }
  function songReferenceCount(song) {
    return getSongReferences(song).length;
  }
  function matchesSongCategoryFilter(song, selectedCategory) {
    if (selectedCategory === 'WITH_REFERENCE') return songReferenceCount(song) > 0;
    return selectedCategory === 'ALL' || song.category === selectedCategory;
  }
  function getSongReferences(song) {
    if (song && typeof song === 'object') {
      const cached = songReferencesCache.get(song);
      if (cached) return cached;
    }
    let references = song && (song.references ?? song.references_json ?? song.reference_json) || [];
    if (typeof references === 'string') {
      try { references = JSON.parse(references); } catch (error) { references = []; }
    }
    if (!Array.isArray(references)) references = [];
    references = references.filter((reference) => reference && typeof reference === 'object');
    const legacyUrl = String(song && (song.referenceUrl || song.reference_url) || '').trim();
    if (legacyUrl && !references.some((reference) => reference.url === legacyUrl)) {
      references.push({ name: 'YouTube', type: 'link', url: legacyUrl });
    }
    if (song && typeof song === 'object') songReferencesCache.set(song, references);
    return references;
  }
  function displaySongBookCode(song) {
    const value = String(song && song.category || '').trim();
    const category = CATEGORIES.find((entry) => entry.code === value
      || normalize(entry.label) === normalize(value));
    if (category && category.code !== 'ALL') return category.code;
    return value || String(song && song.number || '').trim().match(/^[A-Za-z]+/)?.[0] || '';
  }
  function songIndexMarkup(song) {
    const bookCode = escapeText(displaySongBookCode(song));
    const number = escapeText(displaySongNumber(song && song.number));
    const referenceCount = songReferenceCount(song);
    const referenceBadge = referenceCount ? `<span class="song-reference-count" aria-label="${referenceCount} referensi">${referenceCount}</span>` : '';
    return `<span class="song-index">${bookCode ? `<span class="song-index-category">${bookCode}</span>` : ''}<span class="song-index-number">${number || '&#9835;'}</span>${referenceBadge}</span>`;
  }
  function songListMetaMarkup(song) {
    const key = song && song.key ? `<span class="song-key">${escapeText(song.key)}</span>` : '';
    const genre = song && song.genre
      ? `<span class="song-genre">${key ? '&#183;&nbsp;' : ''}${escapeText(song.genre)}</span>`
      : '';
    const creatorValue = String(song && song.songCreator || '').trim();
    const creator = creatorValue
      ? `<span class="song-creator">${key || genre ? '&#183;&nbsp;' : ''}${escapeText(creatorValue)}</span>`
      : '';
    const tempoValue = formatTempo(song && song.tempo);
    const tempo = tempoValue
      ? `<span class="song-tempo">${key || genre || creator ? '&#183;&nbsp;' : ''}${escapeText(tempoValue)}</span>`
      : '';
    const uploaderName = String(song && song.uploader || '').trim();
    const uploader = uploaderName && uploaderName.toLowerCase() !== 'admin'
      ? `<span class="song-uploader">Uploader: ${escapeText(uploaderName)}</span>`
      : '';
    return `${key}${genre}${creator}${tempo}${uploader}`;
  }
  function displaySongTitle(song) {
    let title = String(song && song.title || '').trim();
    const category = String(song && song.category || '').trim();
    const rawNumber = String(song && song.number || '').trim();
    if (rawNumber && rawNumber !== displaySongNumber(rawNumber)) {
      const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      title = title.replace(new RegExp(`^(?:${escapeRegExp(category)}\\s+)?${escapeRegExp(rawNumber)}\\s*(?:[-\\u2013\\u2014:|]\\s*|\\s+)`, 'i'), '').trim();
    }
    return title;
  }
  function normalize(value) { return String(value || '').toLocaleLowerCase('id').normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function normalizeSearch(value) {
    return normalize(value).replace(/[^\p{L}\p{N}]+/gu, ' ').replace(/\s+/g, ' ').trim();
  }
  function compactBookNumberSpacing(value) {
    return String(value || '').replace(/\b([a-z]{1,4})\s+(\d+)\b/g, '$1$2');
  }
  function searchTextMatches(text, query) {
    if (!query) return true;
    if (text.includes(query)) return true;
    const compactText = compactBookNumberSpacing(text).replace(/\s+/g, '');
    const compactQuery = compactBookNumberSpacing(query).replace(/\s+/g, '');
    return compactText.includes(compactQuery);
  }
  function isBookNumberSearchQuery(query) {
    const codes = CATEGORIES.filter(({ code }) => code !== 'ALL').map(({ code }) => code.toLowerCase()).join('|');
    return new RegExp(`^(?:${codes})\\s*\\d+$`, 'i').test(String(query || '').trim());
  }
  function selectNumberSortForSearch(query, sortSelect) {
    if (!isBookNumberSearchQuery(query)) return false;
    sortSelect.value = 'number-asc';
    return true;
  }
  function getCollectionSearchText(song) {
    const cached = collectionSearchTextCache.get(song);
    if (cached !== undefined) return cached;
    const text = normalizeSearch([song.category, song.number, song.title, song.key, song.genre, song.songCreator, song.dateCreate, song.tempo, stripHtml(song.contentHtml)].join(' '));
    collectionSearchTextCache.set(song, text);
    return text;
  }
  function getMySongSearchText(song) {
    const cached = mySongSearchTextCache.get(song);
    if (cached !== undefined) return cached;
    const text = normalizeSearch([song.number, song.title, stripHtml(song.contentHtml)].join(' '));
    mySongSearchTextCache.set(song, text);
    return text;
  }
  function readInstrumentProfile() {
    try { return String(localStorage.getItem(INSTRUMENT_PROFILE_KEY) || '').trim(); }
    catch (error) { return ''; }
  }
  function readOfflineAppEnabled() {
    try { return localStorage.getItem(OFFLINE_APP_ENABLED_KEY) === '1'; }
    catch (error) { return false; }
  }
  function readOfflineDataChoice() {
    try { return localStorage.getItem(OFFLINE_DATA_CHOICE_KEY) === 'preferred' ? 'preferred' : 'all'; }
    catch (error) { return 'all'; }
  }
  function saveOfflineDataChoice(choice) {
    try { localStorage.setItem(OFFLINE_DATA_CHOICE_KEY, choice === 'preferred' ? 'preferred' : 'all'); }
    catch (error) { /* Keep the current session setting when storage is unavailable. */ }
  }
  function saveOfflineAppEnabled(enabled) {
    try { localStorage.setItem(OFFLINE_APP_ENABLED_KEY, enabled ? '1' : '0'); }
    catch (error) { /* Keep the current session state when storage is unavailable. */ }
  }
  function imageDataBytes(value) {
    if (typeof Blob !== 'undefined' && value instanceof Blob) return value.size;
    if (typeof ArrayBuffer !== 'undefined' && value instanceof ArrayBuffer) return value.byteLength;
    const source = typeof value === 'string'
      ? value
      : value && typeof value === 'object'
        ? String(value.url || value.dataUrl || value.data || '')
        : '';
    if (!/^data:image\/[^;,]+;base64,/i.test(source)) return 0;
    const base64 = source.slice(source.indexOf(',') + 1).replace(/\s/g, '');
    const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
    return Math.max(0, Math.floor(base64.length * 3 / 4) - padding);
  }
  function imageCollectionBytes(images) {
    return Object.values(images || {}).reduce((total, files) => total + (Array.isArray(files)
      ? files.reduce((sum, file) => sum + imageDataBytes(file), 0)
      : 0), 0);
  }
  function localImageBytes() {
    const mySongBytes = mySongs.reduce((total, song) => total + imageCollectionBytes(song.images), 0);
    const scheduleBytes = schedules.reduce((total, schedule) => total + (schedule.songs || []).reduce((sum, entry) => sum + imageCollectionBytes(entry.images), 0), 0);
    return mySongBytes + scheduleBytes;
  }
  function imageFileId(file) {
    return scoreImageId(file);
  }
  function allScoreImageFiles() {
    const result = new Map();
    // Without a saved instrument profile, keep the complete offline library available.
    const selectedInstrument = offlineDataChoice === 'preferred' ? preferredInstrument : '';
    const collect = (song) => {
      Object.entries(song?.images || {}).forEach(([instrument, files]) => {
        if (selectedInstrument && normalize(instrument) !== normalize(selectedInstrument)) return;
        (Array.isArray(files) ? files : []).forEach((file) => {
          const id = imageFileId(file);
          if (!id || result.has(id)) return;
          const source = typeof file === 'string' ? file : String(file?.url || file?.driveUrl || '');
          if (source && !/^data:image\//i.test(source)) result.set(id, { id, source, name: file?.name || id, mimeType: file?.mimeType || 'image/jpeg' });
        });
      });
    };
    songs.forEach(collect);
    mySongs.forEach(collect);
    schedules.forEach((schedule) => (schedule.songs || []).forEach(collect));
    if (!selectedInstrument) Object.values(scheduleIntros || {}).forEach((intro) => {
      const id = imageFileId(intro);
      const source = String(intro?.url || intro?.driveUrl || '');
      if (id && source && !result.has(id)) result.set(id, { id, source, name: intro?.name || id, mimeType: intro?.mimeType || 'image/jpeg' });
    });
    return [...result.values()];
  }
  async function readOfflineImageMetadata() {
    const db = await openScheduleImageDatabase();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['images', 'metadata'], 'readonly');
      const metadataRequest = transaction.objectStore('metadata').getAll();
      let metadata = null;
      let keys = null;
      const finish = () => {
        if (!metadata || !keys) return;
        db.close();
        resolve({ metadata, keys });
      };
      metadataRequest.onsuccess = () => {
        metadata = metadataRequest.result || [];
        if (metadata.length) {
          keys = metadata.map((entry) => entry.key || entry.fileId).filter(Boolean);
          finish();
          return;
        }
        const keysRequest = transaction.objectStore('images').getAllKeys();
        keysRequest.onsuccess = () => { keys = keysRequest.result || []; finish(); };
        keysRequest.onerror = () => { db.close(); reject(keysRequest.error); };
      };
      transaction.onerror = () => { db.close(); reject(transaction.error); };
    });
  }
  async function loadOfflineImageCache() {
    if (offlineImageCacheLoaded) return;
    if (offlineImageCacheLoadPromise) return offlineImageCacheLoadPromise;
    offlineImageCacheLoadPromise = (async () => {
      try {
        const { metadata, keys } = await readOfflineImageMetadata();
        keys.forEach((key) => offlineImageKeys.add(String(key)));
        metadata.forEach((entry) => {
          const id = String(entry?.fileId || entry?.key || '');
          if (id) {
            offlineImageKeys.add(id);
            offlineImageSources.set(id, String(entry.sourceUrl || ''));
          }
        });
        offlineImageCacheLoaded = true;
      } catch (error) {
        console.warn('Cache gambar offline tidak dapat dimuat:', error);
      }
    })();
    try { await offlineImageCacheLoadPromise; }
    finally { offlineImageCacheLoadPromise = null; }
  }
  async function readOfflineImageBlob(id) {
    const db = await openScheduleImageDatabase();
    return new Promise((resolve, reject) => {
      const request = db.transaction('images', 'readonly').objectStore('images').get(String(id));
      request.onsuccess = () => { db.close(); resolve(request.result?.blob instanceof Blob ? request.result.blob : null); };
      request.onerror = () => { db.close(); reject(request.error); };
    });
  }
  async function ensureOfflineImageObjectUrl(id) {
    const key = String(id || '');
    if (!key) return '';
    if (!offlineImageCacheLoaded) await loadOfflineImageCache();
    const existing = offlineImageObjectUrls.get(key);
    if (existing) return existing;
    if (!offlineImageKeys.has(key)) return '';
    try {
      const blob = await readOfflineImageBlob(key);
      if (!(blob instanceof Blob)) return '';
      const url = URL.createObjectURL(blob);
      offlineImageObjectUrls.set(key, url);
      return url;
    } catch (error) {
      return '';
    }
  }
  async function clearOfflineImageCache() {
    try {
      const db = await openScheduleImageDatabase();
      await new Promise((resolve, reject) => {
        const transaction = db.transaction(['images', 'metadata'], 'readwrite');
        transaction.objectStore('images').clear();
        transaction.objectStore('metadata').clear();
        transaction.oncomplete = resolve;
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error || new Error('Gagal menghapus gambar offline.'));
      });
      db.close();
    } finally {
      offlineImageObjectUrls.forEach((url) => URL.revokeObjectURL(url));
      offlineImageObjectUrls.clear();
      offlineImageKeys.clear();
      offlineImageSources.clear();
      try { localStorage.removeItem(OFFLINE_DOWNLOAD_STATE_KEY); } catch (error) {}
      offlineImageCacheLoaded = true;
      scheduleImageObjectUrls.forEach((url) => URL.revokeObjectURL(url));
      scheduleImageObjectUrls.clear();
    }
  }
  async function downloadOfflineImage(file) {
    const id = String(file?.id || '');
    if (!id) return false;
    if (offlineImageKeys.has(id) && offlineImageSources.get(id) === String(file.source || '')) return true;
    const source = String(file.source || '');
    const candidates = [
      `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w2000`,
      `https://lh3.googleusercontent.com/d/${encodeURIComponent(id)}=w2000`,
      `https://drive.google.com/uc?export=view&id=${encodeURIComponent(id)}`,
      source
    ].filter(Boolean);
    let blob = null;
    for (const url of [...new Set(candidates)]) {
      try {
        const response = await fetch(url, { mode: 'cors', credentials: 'omit', cache: 'no-store' });
        const contentType = (response.headers.get('content-type') || '').toLowerCase();
        if (!response.ok || !contentType.startsWith('image/')) continue;
        blob = await response.blob();
        if (blob.size) break;
      } catch (error) {}
    }
    if (!blob) return false;
    const db = await openScheduleImageDatabase();
    await new Promise((resolve, reject) => {
      const transaction = db.transaction(['images', 'metadata'], 'readwrite');
      transaction.objectStore('images').put({ key: id, fileId: id, blob, mimeType: blob.type || file.mimeType || 'image/jpeg', sourceUrl: source, fileName: file.name || id, updatedAt: Date.now() });
      transaction.objectStore('metadata').put({ key: id, fileId: id, sourceUrl: source, bytes: blob.size, mimeType: blob.type || file.mimeType || 'image/jpeg', updatedAt: Date.now() });
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error || new Error('Penyimpanan gambar offline penuh.'));
    });
    db.close();
    const oldUrl = offlineImageObjectUrls.get(id);
    if (oldUrl) URL.revokeObjectURL(oldUrl);
    offlineImageKeys.add(id);
    offlineImageSources.set(id, source);
    offlineImageObjectUrls.delete(id);
    return true;
  }
  async function downloadAllOfflineImages() {
    if (offlineImageDownloadInFlight) return;
    offlineImageDownloadInFlight = true;
    try {
      await loadOfflineImageCache();
      const files = allScoreImageFiles();
      let saved = 0;
      const completed = new Set();
      try {
        const stored = JSON.parse(localStorage.getItem(OFFLINE_DOWNLOAD_STATE_KEY) || 'null');
        (Array.isArray(stored?.completed) ? stored.completed : []).forEach((id) => completed.add(String(id)));
      } catch (error) {}
      const queue = files.map((file) => file.id);
      try { localStorage.setItem(OFFLINE_DOWNLOAD_STATE_KEY, JSON.stringify({ queue, completed: [...completed], updatedAt: Date.now() })); } catch (error) {}
      for (const file of files) {
        if (completed.has(file.id) && offlineImageKeys.has(file.id) && offlineImageSources.get(file.id) === String(file.source || '')) { saved += 1; continue; }
        if (offlineSettingsStatus) offlineSettingsStatus.textContent = `Mengunduh gambar ${saved + 1} dari ${files.length}…`;
        if (offlineStorageUsage) { offlineStorageUsage.hidden = false; offlineStorageUsage.textContent = `(Mengunduh gambar ${saved + 1} dari ${files.length}…)`; }
        if (await downloadOfflineImage(file)) {
          saved += 1;
          completed.add(file.id);
          try { localStorage.setItem(OFFLINE_DOWNLOAD_STATE_KEY, JSON.stringify({ queue, completed: [...completed], updatedAt: Date.now() })); } catch (error) {}
        }
      }
      try { localStorage.removeItem(OFFLINE_DOWNLOAD_STATE_KEY); } catch (error) {}
      offlineImageCacheLoaded = true;
      if (offlineSettingsStatus) offlineSettingsStatus.textContent = files.length ? `${saved} dari ${files.length} gambar disimpan offline.` : 'Belum ada gambar partitur untuk disimpan.';
      renderList();
      renderMySongs();
      if (scoreImageDialog?.open) renderFullScoreImage();
      void updateOfflineStorageUsage();
    } catch (error) {
      if (offlineSettingsStatus) offlineSettingsStatus.textContent = 'Unduhan gambar akan dilanjutkan saat aplikasi dibuka kembali.';
      console.warn('Unduhan gambar offline terhenti:', error);
    } finally {
      offlineImageDownloadInFlight = false;
    }
  }
  async function reconcileOfflineImageCache() {
    if (!offlineAppEnabled) return;
    await loadOfflineImageCache();
    const current = new Map(allScoreImageFiles().map((file) => [file.id, String(file.source || '')]));
    const removeIds = [...offlineImageKeys].filter((id) => !current.has(id) && mySongsLoaded);
    const changedIds = [...offlineImageKeys].filter((id) => current.has(id) && offlineImageSources.get(id) !== current.get(id));
    const idsToRemove = [...new Set([...removeIds, ...changedIds])];
    if (idsToRemove.length) {
      const db = await openScheduleImageDatabase();
      await new Promise((resolve, reject) => {
        const transaction = db.transaction(['images', 'metadata'], 'readwrite');
        idsToRemove.forEach((id) => { transaction.objectStore('images').delete(id); transaction.objectStore('metadata').delete(id); });
        transaction.oncomplete = resolve;
        transaction.onerror = () => reject(transaction.error);
      });
      db.close();
      idsToRemove.forEach((id) => {
        const url = offlineImageObjectUrls.get(id);
        if (url) URL.revokeObjectURL(url);
        offlineImageObjectUrls.delete(id);
        offlineImageKeys.delete(id);
        offlineImageSources.delete(id);
      });
    }
    if (idsToRemove.length) void updateOfflineStorageUsage();
  }
  async function readScheduleImageBytes() {
    try {
      const db = await openScheduleImageDatabase();
      const total = await new Promise((resolve, reject) => {
        const transaction = db.transaction(['images', 'metadata'], 'readonly');
        const metadataRequest = transaction.objectStore('metadata').getAll();
        metadataRequest.onsuccess = () => {
          const metadata = metadataRequest.result || [];
          const known = metadata.reduce((sum, entry) => sum + (Number(entry.bytes) || 0), 0);
          if (metadata.length) { resolve(known); return; }
          let bytes = 0;
          const cursorRequest = transaction.objectStore('images').openCursor();
          cursorRequest.onsuccess = () => {
            const cursor = cursorRequest.result;
            if (!cursor) { resolve(bytes); return; }
            bytes += imageDataBytes(cursor.value?.blob || cursor.value?.file || cursor.value?.data);
            cursor.continue();
          };
          cursorRequest.onerror = () => reject(cursorRequest.error);
        };
        transaction.onerror = () => reject(transaction.error);
      });
      db.close();
      return total;
    } catch (error) {
      return 0;
    }
  }
  function formatOfflineImageMemory(bytes) {
    const megabytes = Math.max(0, Number(bytes) || 0) / (1024 * 1024);
    return `${megabytes >= 10 ? megabytes.toFixed(0) : megabytes.toFixed(1)}Mb`;
  }
  async function updateOfflineStorageUsage() {
    if (!offlineAppEnabled || !offlineStorageUsage) return;
    const requestId = ++offlineStorageUsageRequestId;
    offlineStorageUsage.hidden = false;
    offlineStorageUsage.textContent = '(Memori gambar sedang dihitung…)';
    await new Promise((resolve) => window.setTimeout(resolve, 350));
    if (!offlineAppEnabled || requestId !== offlineStorageUsageRequestId) return;
    const totalBytes = localImageBytes() + await readScheduleImageBytes();
    if (!offlineAppEnabled || requestId !== offlineStorageUsageRequestId) return;
    offlineStorageUsage.textContent = `(Memori yang digunakan untuk gambar ${formatOfflineImageMemory(totalBytes)})`;
  }
  function renderOfflineAppStatus() {
    if (!offlineSettingsButton || !offlineSettingsLabel || !offlineStorageUsage) return;
    offlineSettingsLabel.textContent = offlineAppEnabled ? 'Offline App' : 'Aktifkan Offline App';
    offlineSettingsButton.title = offlineAppEnabled ? 'Offline App aktif' : 'Aktifkan Offline App';
    offlineSettingsButton.setAttribute('aria-label', offlineSettingsButton.title);
    offlineSettingsButton.classList.toggle('is-enabled', offlineAppEnabled);
    offlineStorageUsage.hidden = !offlineAppEnabled;
    if (offlineAppEnabled) void updateOfflineStorageUsage();
  }
  function readProfileUserName() {
    try { return String(localStorage.getItem(PROFILE_USER_NAME_KEY) || '').trim(); }
    catch (error) { return ''; }
  }
  function readProfileUserId() {
    try {
      let userId = String(localStorage.getItem(PROFILE_USER_ID_KEY) || '').trim();
      if (!userId) {
        const randomPart = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID().replace(/-/g, '')
          : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
        userId = `usr_${randomPart}`;
        localStorage.setItem(PROFILE_USER_ID_KEY, userId);
      }
      return userId;
    } catch (error) { return ''; }
  }
  function trackSuccessfulAction(event, details = {}) {
    window.dispatchEvent(new CustomEvent('songbook:analytics', { detail: { event, ...details } }));
  }
  function initializeThemePreferences() {
    let mode = 'light';
    let theme = 'ocean';
    let fontStyle = 'dm-sans';
    let fontSize = '100';
    try {
      mode = localStorage.getItem(THEME_MODE_KEY) || mode;
      theme = localStorage.getItem(THEME_CHOICE_KEY) || theme;
      fontStyle = localStorage.getItem(FONT_STYLE_KEY) || fontStyle;
      fontSize = localStorage.getItem(FONT_SIZE_KEY) || fontSize;
    } catch (error) { /* Keep the default theme when storage is unavailable. */ }
    if (!['light', 'dark', 'other'].includes(mode)) mode = 'light';
    if (!['ocean', 'forest', 'sunset', 'rose', 'lavender'].includes(theme)) theme = 'ocean';
    if (!['dm-sans', 'arial', 'georgia', 'trebuchet', 'verdana'].includes(fontStyle)) fontStyle = 'dm-sans';
    if (!/^\d+$/.test(String(fontSize)) || Number(fontSize) < 100 || Number(fontSize) > 130) fontSize = '100';
    themeModeSelect.value = mode;
    themeChoiceSelect.value = theme;
    fontStyleSelect.value = fontStyle;
    fontSizeSelect.value = fontSize;
    applyThemePreferences();
  }
  function applyThemePreferences() {
    const mode = ['light', 'dark', 'other'].includes(themeModeSelect.value) ? themeModeSelect.value : 'light';
    const theme = ['ocean', 'forest', 'sunset', 'rose', 'lavender'].includes(themeChoiceSelect.value) ? themeChoiceSelect.value : 'ocean';
    const fontStyle = ['dm-sans', 'arial', 'georgia', 'trebuchet', 'verdana'].includes(fontStyleSelect.value) ? fontStyleSelect.value : 'dm-sans';
    const fontSize = Math.max(100, Math.min(130, Number(fontSizeSelect.value) || 100));
    const activeTheme = mode === 'other' ? theme : mode;
    document.documentElement.dataset.theme = activeTheme;
    document.documentElement.dataset.fontStyle = fontStyle;
    document.documentElement.dataset.fontSize = fontSize;
    fontSizeValue.value = `${fontSize}%`;
    fontSizeValue.textContent = `${fontSize}%`;
    fontSizeSelect.setAttribute('aria-valuetext', `${fontSize}%`);
    applyUserFontScale(fontSize);
    themeChoiceField.hidden = mode !== 'other';
    try {
      localStorage.setItem(THEME_MODE_KEY, mode);
      localStorage.setItem(THEME_CHOICE_KEY, theme);
      localStorage.setItem(FONT_STYLE_KEY, fontStyle);
      localStorage.setItem(FONT_SIZE_KEY, fontSize);
    } catch (error) { /* Theme still applies for this page view. */ }
    syncNativeSystemBars();
  }
  function syncNativeSystemBars(forceScoreBackground = null) {
    const bridge = window.AndroidSystemBars;
    if (!bridge || typeof bridge.setSystemBars !== 'function') return;
    const scoreIsOpen = forceScoreBackground === null ? Boolean(scoreImageDialog?.open) : Boolean(forceScoreBackground);
    const activeTheme = document.documentElement.dataset.theme || 'light';
    const computedStyle = getComputedStyle(document.documentElement);
    const pageBackground = computedStyle.getPropertyValue('--page-bg').trim() || '#f5f7f3';
    const barColor = scoreIsOpen ? '#000000' : pageBackground;
    const darkIcons = !scoreIsOpen && activeTheme !== 'dark';
    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) themeColorMeta.setAttribute('content', barColor);
    try {
      bridge.setSystemBars(barColor, darkIcons);
    } catch (error) { /* The web app remains usable outside the Android wrapper. */ }
  }
  function applyUserFontScale(percent, addedRoots = null) {
    const multiplier = Math.max(1, Math.min(1.3, Number(percent) / 100 || 1));
    if (multiplier === 1 && activeFontSizeMultiplier === 1 && fontSizeScaledElements.size === 0) return;
    const isIncremental = Array.isArray(addedRoots);
    if (!isIncremental) {
      activeFontSizeMultiplier = multiplier;
      // Remove only declarations written by this feature before measuring the
      // whole document. This prevents nested elements from inheriting a
      // previously scaled parent and being scaled twice.
      fontSizeScaledElements.forEach((element) => {
        if (!element.isConnected) {
          fontSizeScaledElements.delete(element);
          return;
        }
        const original = fontSizeOriginalInlineStyles.get(element);
        if (!original || !original.value) element.style.removeProperty('font-size');
        else element.style.setProperty('font-size', original.value, original.priority);
      });
      fontSizeScaledElements.clear();
    }
    // Scale actual text-bearing elements. On DOM mutations, only inspect the
    // newly inserted subtrees; walking the entire body for every song-list
    // chunk was blocking taps in the Android WebView.
    const excluded = 'script, style, svg, path, circle, ellipse, line, polyline, polygon, rect, use, .song-content pre, .my-song-add-action, #song-list .add-to-schedule, #score-key-watermark, #score-key-watermark-value, #key-watermark-preview, #key-watermark-preview *';
    const scalableElements = [];
    const roots = isIncremental ? addedRoots : [document.body];
    const candidates = new Set();
    roots.forEach((root) => {
      if (!root || root.nodeType !== Node.ELEMENT_NODE || !root.isConnected) return;
      candidates.add(root);
      root.querySelectorAll('*').forEach((element) => candidates.add(element));
    });
    candidates.forEach((element) => {
      if (element.matches(excluded) || element.closest(excluded)) return;
      const hasDirectText = Array.from(element.childNodes).some((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
      const isTextControl = element.matches('button,select,textarea,input:not([type="checkbox"]):not([type="radio"]):not([type="file"])');
      if (!hasDirectText && !isTextControl) return;
      if (!fontSizeBaselines.has(element)) {
        const computed = getComputedStyle(element);
        let size = Number.parseFloat(computed.fontSize);
        // A newly inserted text node can inherit the already scaled size from
        // a button, label, or heading. If it matches that scaled ancestor,
        // restore the unscaled baseline before applying the multiplier.
        let ancestor = element.parentElement;
        while (ancestor && !fontSizeScaledElements.has(ancestor)) ancestor = ancestor.parentElement;
        if (ancestor && Number.isFinite(size)) {
          const ancestorSize = Number.parseFloat(getComputedStyle(ancestor).fontSize);
          if (Number.isFinite(ancestorSize) && Math.abs(size - ancestorSize) < 0.01) size /= activeFontSizeMultiplier;
        }
        if (Number.isFinite(size) && size > 0) fontSizeBaselines.set(element, size);
      }
      scalableElements.push(element);
    });
    // Capture all baselines before writing styles so a scaled parent cannot
    // accidentally become the baseline for a nested control.
    scalableElements.forEach((element) => {
      const baseline = fontSizeBaselines.get(element);
      if (baseline) {
        if (!fontSizeOriginalInlineStyles.has(element)) {
          fontSizeOriginalInlineStyles.set(element, {
            value: element.style.getPropertyValue('font-size'),
            priority: element.style.getPropertyPriority('font-size')
          });
        }
        element.style.setProperty('font-size', `${baseline * multiplier}px`, 'important');
        fontSizeScaledElements.add(element);
      }
    });
    // Refit preformatted lyrics after an explicit scale change. Incremental
    // list updates do not contain lyric blocks and should not trigger a full
    // layout pass.
    if (!isIncremental && typeof scheduleSongFit === 'function') window.requestAnimationFrame(() => scheduleSongFit());
  }
  let fontScaleObserverFrame = 0;
  const fontScaleObserverRoots = new Set();
  const fontSizeObserver = new MutationObserver((mutations) => {
    if (Number(fontSizeSelect.value) === 100) {
      fontScaleObserverRoots.clear();
      return;
    }
    mutations.forEach((mutation) => mutation.addedNodes.forEach((node) => {
      if (node.nodeType === Node.ELEMENT_NODE) fontScaleObserverRoots.add(node);
    }));
    if (fontScaleObserverFrame || !fontScaleObserverRoots.size) return;
    fontScaleObserverFrame = window.requestAnimationFrame(() => {
      fontScaleObserverFrame = 0;
      const roots = [...fontScaleObserverRoots];
      fontScaleObserverRoots.clear();
      applyUserFontScale(Number(fontSizeSelect.value) || 100, roots);
    });
  });
  fontSizeObserver.observe(document.body, { childList: true, subtree: true });
  function escapeText(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (character) => HTML_ESCAPE_MAP[character]);
  }

  function setRefreshLoading(loading) {
    document.querySelectorAll('[data-header-action="refresh-button"]').forEach((button) => {
      button.classList.toggle('is-loading', loading);
      button.disabled = loading;
      const label = button.querySelector('span:last-child');
      if (label) label.textContent = loading ? 'Memperbarui...' : 'Perbarui data';
    });
  }

  function loadSongs(forceFresh = false, trackRefresh = true) {
    if (isLoadingSongs) return;
    isLoadingSongs = true;
    setSyncStatus('Mengambil data terbaru dari database...');
    refreshButton.disabled = true;
    refreshButton.classList.add('is-loading');
    setRefreshLoading(true);
    const callbackName = `cb_${Date.now()}_${++callbackCounter}`;
    const script = document.createElement('script');
    let settled = false;
    const timeout = window.setTimeout(() => finish(new Error('Waktu koneksi habis. Periksa URL API dan deployment Apps Script.')), 20000);

    function finish(error, result) {
      if (settled) return;
      settled = true;
      isLoadingSongs = false;
      window.clearTimeout(timeout);
      refreshButton.disabled = false;
      refreshButton.classList.remove('is-loading');
      setRefreshLoading(false);
      delete window.SongBookCallbacks[callbackName];
      script.remove();
      if (error) {
        setSyncStatus(cacheAvailable ? 'Tidak tersambung · menampilkan data lokal terakhir' : 'Gagal memperbarui data');
        if (!cacheAvailable) setStatus(error.message || 'Gagal memuat daftar lagu.');
        return;
      }
      if (!result || !result.ok) {
        setSyncStatus(cacheAvailable ? 'Pembaruan gagal · menampilkan data lokal terakhir' : 'Gagal memperbarui data');
        if (!cacheAvailable) setStatus((result && result.error) || 'Apps Script gagal mengirim daftar lagu.');
        return;
      }
      songs = Array.isArray(result.songs) ? result.songs : [];
      songs.sort(compareSongs);
      if (forceFresh && trackRefresh && readProfileUserName()) {
        trackSuccessfulAction('collection_refresh_success', {
          collection: 'Koleksi Lagu',
          action: 'Perbarui koleksi lagu'
        });
      }
      const updatedAt = new Date().toISOString();
      cachedSongsUpdatedAt = updatedAt;
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify({ updatedAt, songs }));
        cacheAvailable = true;
        setSyncStatus(`Update terakhir: ${formatUpdatedAt(updatedAt)}`);
      } catch (storageError) {
        setSyncStatus('Data terbaru dimuat · penyimpanan lokal tidak tersedia');
      }
      count.textContent = String(songs.length);
      if (document.querySelector('.sidebar-nav-item.is-active')?.dataset.appView === 'collection') updateHeaderIdentity('collection');
      buildFilters();
      window.requestAnimationFrame(() => {
        renderList({ renderLocalSongs: false, allowInactive: true });
        renderSchedules();
      });
      if (offlineAppEnabled) void reconcileOfflineImageCache().finally(() => downloadAllOfflineImages());
    }

    window.SongBookCallbacks = window.SongBookCallbacks || {};
    window.SongBookCallbacks[callbackName] = (result) => finish(null, result);
    script.onerror = () => finish(new Error('Tidak dapat mengakses API Apps Script. Periksa akses deployment dan URL /exec.'));
    const url = new URL(API_URL);
    url.searchParams.set('action', 'songs');
    if (forceFresh) {
      url.searchParams.set('fresh', '1');
      url.searchParams.set('_refresh', callbackName);
    }
    url.searchParams.set('callback', `SongBookCallbacks.${callbackName}`);
    script.src = url.toString();
    document.head.append(script);
  }

  function loadInstrumentOptions(refreshButton = null) {
    const selectedBeforeRefresh = instrumentFilterSelect.value;
    const callbackName = `cb_${Date.now()}_${++callbackCounter}`;
    const script = document.createElement('script');
    let settled = false;
    instrumentFilterStatus.textContent = 'Memuat daftar instrumen…';
    instrumentFilterSelect.disabled = true;
    if (refreshButton) {
      refreshButton.disabled = true;
      refreshButton.classList.add('is-loading');
    }
    const timeout = window.setTimeout(() => finish(new Error('Waktu koneksi habis.')), 8000);
    function finish(error, result) {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeout);
      delete window.SongBookCallbacks[callbackName];
      script.remove();
      instrumentFilterSelect.disabled = false;
      if (refreshButton) {
        refreshButton.disabled = false;
        refreshButton.classList.remove('is-loading');
      }
      if (error || !result || !result.ok) {
        if (refreshButton) {
          instrumentFilterStatus.textContent = 'Daftar instrumen gagal diperbarui. Periksa koneksi lalu coba lagi.';
          return;
        }
        instrumentFilterSelect.replaceChildren(new Option('Belum memilih', ''));
        const localNames = new Set(['Flute', 'Clarinet', 'Violin', 'Saxophone', 'Alto Sax', 'Trumpet']);
        songs.forEach((song) => Object.keys(song.images || {}).forEach((name) => localNames.add(name)));
        if (preferredInstrument) localNames.add(preferredInstrument);
        [...localNames].forEach((name) => instrumentFilterSelect.add(new Option(name, name)));
        instrumentFilterSelect.value = preferredInstrument;
        instrumentFilterStatus.textContent = refreshButton
          ? 'Daftar instrumen gagal diperbarui. Periksa koneksi lalu coba lagi.'
          : 'Daftar online belum tersedia; pilihan lokal ditampilkan sementara.';
        return;
      }
      instrumentFilterSelect.replaceChildren(new Option('Belum memilih', ''));
      (Array.isArray(result.instruments) ? result.instruments : []).forEach((name) => {
        instrumentFilterSelect.add(new Option(name, name));
      });
      const selectionToKeep = selectedBeforeRefresh || preferredInstrument;
      if (selectionToKeep && ![...instrumentFilterSelect.options].some((option) => normalize(option.value) === normalize(selectionToKeep))) {
        instrumentFilterSelect.add(new Option(selectionToKeep, selectionToKeep));
      }
      instrumentFilterSelect.value = selectionToKeep;
      instrumentOptionsLoaded = true;
      instrumentFilterStatus.textContent = result.instruments && result.instruments.length
        ? 'Pilihan ini menentukan instrumen utama saat membuka partitur.'
        : 'Belum ada instrumen di sheet Instruments.';
      if (refreshButton) instrumentFilterStatus.textContent = `Daftar instrumen diperbarui (${result.instruments.length}).`;
    }
    window.SongBookCallbacks = window.SongBookCallbacks || {};
    window.SongBookCallbacks[callbackName] = (result) => finish(null, result);
    script.onerror = () => finish(new Error('Tidak dapat mengakses API Apps Script.'));
    const url = new URL(API_URL);
    url.searchParams.set('action', 'instruments');
    url.searchParams.set('callback', `SongBookCallbacks.${callbackName}`);
    url.searchParams.set('_refresh', String(Date.now()));
    script.src = url.toString();
    document.head.append(script);
  }

  function prepareInstrumentProfileOptions() {
    profileUserNameInput.value = preferredUserName;
    if (!instrumentOptionsLoaded) {
      instrumentFilterSelect.replaceChildren(new Option('Belum memilih', ''));
      if (preferredInstrument) instrumentFilterSelect.add(new Option(preferredInstrument, preferredInstrument));
      instrumentFilterStatus.textContent = 'Profil tersimpan di perangkat ini. Tekan perbarui untuk mengambil daftar terbaru.';
    }
    instrumentFilterSelect.value = preferredInstrument;
  }

  function loadCachedSongs() {
    try {
      const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
      if (!cached || !Array.isArray(cached.songs)) return;
      songs = cached.songs;
      songs.sort(compareSongs);
      cachedSongsUpdatedAt = cached.updatedAt || null;
      cacheAvailable = true;
      count.textContent = String(songs.length);
      if (document.querySelector('.sidebar-nav-item.is-active')?.dataset.appView === 'collection') updateHeaderIdentity('collection');
      setSyncStatus(`Update terakhir: ${formatUpdatedAt(cached.updatedAt)}`);
      buildFilters();
      window.requestAnimationFrame(() => {
        renderList({ renderLocalSongs: false, allowInactive: true });
        renderSchedules();
      });
      if (offlineAppEnabled) window.setTimeout(() => { if (offlineAppEnabled) void downloadAllOfflineImages(); }, 900);
      return true;
    } catch (error) {
      cacheAvailable = false;
    }
    return false;
  }

  function isSongCacheOlderThanOneDay(updatedAt) {
    const timestamp = Date.parse(updatedAt || '');
    return !Number.isFinite(timestamp) || Date.now() - timestamp >= 24 * 60 * 60 * 1000;
  }

  function formatUpdatedAt(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'waktu tidak diketahui';
    const parts = new Intl.DateTimeFormat('id-ID', {
      weekday: 'long', day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).formatToParts(date).reduce((result, part) => { result[part.type] = part.value; return result; }, {});
    return `${parts.weekday} ${parts.day} ${parts.month} ${parts.year} ${parts.hour}.${parts.minute}`;
  }

  function parseWorshipDate(value) {
    const text = String(value || '').trim();
    let match = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (match) return validateWorshipDate_(Number(match[1]), Number(match[2]), Number(match[3]));
    match = text.match(/^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4})$/);
    if (!match) return '';
    return validateWorshipDate_(Number(match[3]), Number(match[2]), Number(match[1]));
  }

  function validateWorshipDate_(year, month, day) {
    const date = new Date(year, month - 1, day);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return '';
    return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }

  function fallbackDateValue(value) {
    const isoDate = parseWorshipDate(value);
    if (!isoDate) return '';
    const [year, month, day] = isoDate.split('-');
    return `${day}/${month}/${year}`;
  }

  function renderScheduleDatePicker() {
    scheduleDatePickerTitle.textContent = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(scheduleDatePickerMonth);
    scheduleDateDays.replaceChildren();
    const year = scheduleDatePickerMonth.getFullYear();
    const month = scheduleDatePickerMonth.getMonth();
    const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const previousMonthDays = new Date(year, month, 0).getDate();
    const selectedDate = schedules.find((item) => item.id === scheduleDatePickerScheduleId)?.date || '';
    for (let cell = 0; cell < 42; cell += 1) {
      const day = cell - firstWeekday + 1;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'schedule-date-day';
      if (day < 1) {
        button.textContent = String(previousMonthDays + day);
        button.classList.add('is-outside-month');
      } else if (day > daysInMonth) {
        button.textContent = String(day - daysInMonth);
        button.classList.add('is-outside-month');
      } else {
        const dateValue = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        button.textContent = String(day);
        button.dataset.scheduleDate = dateValue;
        if (dateValue === selectedDate) button.classList.add('is-selected');
      }
      scheduleDateDays.append(button);
    }
  }

  function openScheduleDatePicker(scheduleId) {
    const schedule = schedules.find((item) => item.id === scheduleId);
    if (!schedule) return;
    scheduleDatePickerScheduleId = scheduleId;
    const parsedDate = parseWorshipDate(schedule.date);
    const parts = parsedDate ? parsedDate.split('-').map(Number) : [new Date().getFullYear(), new Date().getMonth() + 1, new Date().getDate()];
    scheduleDatePickerMonth = new Date(parts[0], parts[1] - 1, 1);
    renderScheduleDatePicker();
    scheduleDatePicker.hidden = false;
  }

  document.getElementById('schedule-date-previous').addEventListener('click', () => {
    scheduleDatePickerMonth = new Date(scheduleDatePickerMonth.getFullYear(), scheduleDatePickerMonth.getMonth() - 1, 1);
    renderScheduleDatePicker();
  });
  document.getElementById('schedule-date-next').addEventListener('click', () => {
    scheduleDatePickerMonth = new Date(scheduleDatePickerMonth.getFullYear(), scheduleDatePickerMonth.getMonth() + 1, 1);
    renderScheduleDatePicker();
  });
  scheduleDateDays.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-schedule-date]');
    if (!button) return;
    const schedule = schedules.find((item) => item.id === scheduleDatePickerScheduleId);
    if (!schedule) return;
    schedule.date = button.dataset.scheduleDate;
    saveSchedules();
    scheduleDatePicker.hidden = true;
    renderSchedules();
  });
  document.getElementById('schedule-date-cancel').addEventListener('click', () => { scheduleDatePicker.hidden = true; });
  scheduleDatePicker.addEventListener('click', (event) => {
    if (event.target === scheduleDatePicker) scheduleDatePicker.hidden = true;
  });

  function formatWorshipDate(value) {
    if (!value) return '';
    const isoDate = parseWorshipDate(value);
    if (!isoDate) return String(value);
    const [year, month, day] = isoDate.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return String(value);
    const parts = new Intl.DateTimeFormat('en-US', {
      weekday: 'long', day: 'numeric', month: 'short', year: 'numeric'
    }).formatToParts(date).reduce((result, part) => {
      result[part.type] = part.value;
      return result;
    }, {});
    return `${parts.weekday}, ${parts.day} ${parts.month} ${parts.year}`;
  }

  function readScheduleIntroCache() {
    try {
      const cached = JSON.parse(localStorage.getItem(SCHEDULE_INTRO_CACHE_KEY) || '{}');
      return cached && typeof cached === 'object' && !Array.isArray(cached) ? cached : {};
    } catch (error) { return {}; }
  }

  function defaultKeyWatermarkSettings() {
    return { showKey: true, showGenre: true, showNote: true, textAlign: 'center', fontSize: 19, genreFontSize: 6, noteFontSize: 5, color: '#176b4b', genreColor: '#176b4b', noteColor: '#176b4b', keyTransparency: 45, genreTransparency: 45, noteTransparency: 45, keyOutlineWidth: 0, genreOutlineWidth: 0, noteOutlineWidth: 0, keyOutlineColor: '#000000', genreOutlineColor: '#000000', noteOutlineColor: '#000000', keyOutlinePosition: 'outer', genreOutlinePosition: 'outer', noteOutlinePosition: 'outer', keyShadowWidth: 2, genreShadowWidth: 2, noteShadowWidth: 2, keyShadowColor: '#000000', genreShadowColor: '#000000', noteShadowColor: '#000000', keyShadowX: 0, genreShadowX: 0, noteShadowX: 0, keyShadowY: 2, genreShadowY: 2, noteShadowY: 2, keyShadowBlur: 9, genreShadowBlur: 9, noteShadowBlur: 9 };
  }

  function readKeyWatermarkSettings() {
    try { return normalizeKeyWatermarkSettings(JSON.parse(localStorage.getItem(KEY_WATERMARK_SETTINGS_KEY) || 'null')); }
    catch (error) { return defaultKeyWatermarkSettings(); }
  }

  function saveKeyWatermarkSettings(value) {
    preferredKeyWatermarkSettings = normalizeKeyWatermarkSettings(value);
    try { localStorage.setItem(KEY_WATERMARK_SETTINGS_KEY, JSON.stringify(preferredKeyWatermarkSettings)); }
    catch (error) { console.warn('Pengaturan watermark tidak dapat disimpan di perangkat ini:', error); }
    return preferredKeyWatermarkSettings;
  }

  function normalizeKeyWatermarkSettings(value) {
    const defaults = defaultKeyWatermarkSettings();
    const rawSource = value && typeof value === 'object' ? value : {};
    // Migrate settings saved before per-line controls were introduced.
    const source = { ...rawSource };
    ['Transparency', 'OutlineWidth', 'OutlineColor', 'OutlinePosition', 'ShadowWidth', 'ShadowColor', 'ShadowX', 'ShadowY', 'ShadowBlur'].forEach((suffix) => {
      const legacy = rawSource[suffix[0].toLowerCase() + suffix.slice(1)];
      if (legacy !== undefined) ['key', 'genre', 'note'].forEach((prefix) => { if (source[`${prefix}${suffix}`] === undefined) source[`${prefix}${suffix}`] = legacy; });
    });
    const normalized = Object.fromEntries(Object.entries(defaults).map(([name, fallback]) => {
      if (name.toLowerCase().includes('color')) return [name, /^#[0-9a-f]{6}$/i.test(String(source[name] || '')) ? String(source[name]) : fallback];
      if (name === 'showKey' || name === 'showGenre' || name === 'showNote') return [name, source[name] === undefined ? fallback : Boolean(source[name])];
      if (name === 'textAlign') return [name, ['left', 'center', 'right'].includes(source[name]) ? source[name] : fallback];
      if (name.toLowerCase().includes('position')) return [name, source[name] === 'inner' ? 'inner' : 'outer'];
      const number = Number(source[name]);
      return [name, Number.isFinite(number) ? number : fallback];
    }));
    ['keyTransparency', 'genreTransparency', 'noteTransparency'].forEach((name) => { normalized[name] = Math.max(0, Math.min(100, normalized[name])); });
    normalized.genreFontSize = Math.max(2, Math.min(20, normalized.genreFontSize));
    normalized.noteFontSize = Math.max(2, Math.min(20, normalized.noteFontSize));
    return normalized;
  }

  function persistScheduleIntroCache() {
    try { localStorage.setItem(SCHEDULE_INTRO_CACHE_KEY, JSON.stringify(scheduleIntros)); }
    catch (error) { console.warn('Cache intro jadwal tidak dapat disimpan:', error); }
  }

  function readActiveScheduleShare() {
    try {
      const share = JSON.parse(localStorage.getItem(ACTIVE_SCHEDULE_SHARE_KEY) || 'null');
      if (!share || !/^[A-Z0-9]{3}$/.test(String(share.code || '')) || !share.scheduleId || !Number.isFinite(Number(share.expiresAt))) return null;
      return { scheduleId: String(share.scheduleId), code: String(share.code), expiresAt: Number(share.expiresAt) };
    } catch (error) { return null; }
  }

  function persistActiveScheduleShare() {
    try {
      if (activeScheduleShare) localStorage.setItem(ACTIVE_SCHEDULE_SHARE_KEY, JSON.stringify(activeScheduleShare));
      else localStorage.removeItem(ACTIVE_SCHEDULE_SHARE_KEY);
    } catch (error) { console.warn('Status berbagi tidak dapat disimpan di perangkat ini:', error); }
  }

  function loadSchedules() {
    try {
      const saved = JSON.parse(localStorage.getItem(SCHEDULE_KEY) || '[]');
      schedules = Array.isArray(saved) ? saved.filter((item) => item && typeof item.id === 'string').map((item) => ({
        id: item.id,
        title: String(item.title || 'Ibadah Baru'),
        date: String(item.date || ''),
        compactView: item.compactView === undefined ? true : Boolean(item.compactView),
        keyWatermarkEnabled: item.keyWatermarkEnabled === undefined ? true : Boolean(item.keyWatermarkEnabled),
        keyWatermarkSettings: normalizeKeyWatermarkSettings(item.keyWatermarkSettings),
        isOpen: Boolean(item.isOpen),
        sharedIntro: item.sharedIntro && typeof item.sharedIntro === 'object' ? item.sharedIntro : null,
        pulledBy: Array.isArray(item.pulledBy) ? item.pulledBy.map((name) => String(name || '').trim()).filter(Boolean) : [],
        songs: Array.isArray(item.songs) ? item.songs.filter((song) => song && typeof song.id === 'string').map((song, index) => ({ ...song, entryId: String(song.entryId || `entry_legacy_${item.id}_${index}`), contentHtml: String(song.contentHtml || ''), note: normalizeScheduleNote(song.note), overrides: song.overrides && typeof song.overrides === 'object' ? song.overrides : {} })) : []
      })) : [];
      activeScheduleId = localStorage.getItem(ACTIVE_SCHEDULE_KEY) || '';
      schedulesDisabled = localStorage.getItem(SCHEDULES_DISABLED_KEY) === '1';
      if (schedulesDisabled) activeScheduleId = '';
      else if (!schedules.some((schedule) => schedule.id === activeScheduleId)) activeScheduleId = schedules[0]?.id || '';
    } catch (error) {
      schedules = [];
    }
  }

  function saveSchedules() {
    try {
      localStorage.setItem(SCHEDULE_KEY, JSON.stringify(schedules));
      if (!schedulesDisabled && activeScheduleId && schedules.some((item) => item.id === activeScheduleId)) localStorage.setItem(ACTIVE_SCHEDULE_KEY, activeScheduleId);
      else localStorage.removeItem(ACTIVE_SCHEDULE_KEY);
      if (schedulesDisabled) localStorage.setItem(SCHEDULES_DISABLED_KEY, '1');
      else localStorage.removeItem(SCHEDULES_DISABLED_KEY);
      scheduleStatus.textContent = schedules.length ? `${schedules.length} jadwal tersimpan di perangkat ini.` : 'Jadwal tersimpan di perangkat ini.';
      updateActiveScheduleInfo();
      return true;
    } catch (error) {
      scheduleStatus.textContent = 'Jadwal tidak dapat disimpan. Penyimpanan browser mungkin penuh atau dinonaktifkan.';
      return false;
    }
  }

  function todayString() {
    const date = new Date();
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 10);
  }

  function callScheduleApi(action, params) {
    return new Promise((resolve, reject) => {
      const callbackName = `cb_${Date.now()}_${++callbackCounter}`;
      const script = document.createElement('script');
      const timeout = window.setTimeout(() => finish(new Error('Koneksi ke server habis.')), 20000);
      let settled = false;
      function finish(error, result) {
        if (settled) return;
        settled = true;
        window.clearTimeout(timeout);
        delete window.SongBookCallbacks[callbackName];
        script.remove();
        if (error) reject(error); else if (!result || !result.ok) reject(new Error((result && result.error) || 'Permintaan gagal.')); else resolve(result);
      }
      window.SongBookCallbacks = window.SongBookCallbacks || {};
      window.SongBookCallbacks[callbackName] = (result) => finish(null, result);
      script.onerror = () => finish(new Error('Tidak dapat mengakses API Apps Script.'));
      const url = new URL(API_URL);
      url.searchParams.set('action', action);
      url.searchParams.set('callback', `SongBookCallbacks.${callbackName}`);
      Object.entries(params || {}).forEach(([key, value]) => url.searchParams.set(key, typeof value === 'string' ? value : JSON.stringify(value)));
      script.src = url.toString();
      document.head.append(script);
    });
  }

  function postScheduleApi(action, data, timeoutMs = 25000) {
    return new Promise((resolve, reject) => {
      const nonce = `share_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const frame = document.createElement('iframe');
      frame.name = `schedule_share_${nonce}`;
      frame.hidden = true;
      const form = document.createElement('form');
      form.method = 'POST';
      form.action = API_URL;
      form.target = frame.name;
      form.hidden = true;
      const input = document.createElement('input');
      input.name = 'payload';
      input.value = JSON.stringify({ action, requestNonce: nonce, ...data });
      form.append(input);
      const timeout = window.setTimeout(() => finish(new Error('Koneksi ke server habis.')), timeoutMs);
      function onMessage(event) {
        const reply = event.data;
        if (!reply || reply.nonce !== nonce) return;
        window.removeEventListener('message', onMessage);
        finish(reply.ok ? null : new Error(reply.error || 'Permintaan gagal.'), reply.result);
      }
      function finish(error, result) {
        window.clearTimeout(timeout);
        window.removeEventListener('message', onMessage);
        form.remove();
        frame.remove();
        if (error) reject(error); else resolve(result);
      }
      window.addEventListener('message', onMessage);
      document.body.append(frame, form);
      form.submit();
    });
  }

  function fillShareSchedules() {
    const select = document.getElementById('share-schedule-select');
    const options = document.getElementById('share-schedule-options');
    const label = document.getElementById('share-schedule-picker-label');
    const previousId = select.value;
    select.replaceChildren();
    options.replaceChildren();
    schedules.forEach((schedule) => {
      const option = document.createElement('option');
      option.value = schedule.id;
      option.textContent = `${schedule.title || 'Jadwal ibadah'}${schedule.date ? ` · ${formatWorshipDate(schedule.date)}` : ''}`;
      select.append(option);
      const choice = document.createElement('button');
      choice.type = 'button';
      choice.className = 'share-schedule-option';
      choice.setAttribute('role', 'option');
      choice.dataset.scheduleId = schedule.id;
      choice.textContent = option.textContent;
      options.append(choice);
    });
    if (schedules.length) {
      const defaultId = schedules.some((schedule) => schedule.id === activeScheduleId)
        ? activeScheduleId
        : schedules.some((schedule) => schedule.id === previousId) ? previousId : schedules[0].id;
      select.value = defaultId;
      const selected = schedules.find((schedule) => schedule.id === select.value);
      label.textContent = selected
        ? `${selected.title || 'Jadwal ibadah'}${selected.date ? ` · ${formatWorshipDate(selected.date)}` : ''}`
        : 'Pilih jadwal';
      options.querySelector(`[data-schedule-id="${select.value}"]`)?.setAttribute('aria-selected', 'true');
    } else label.textContent = 'Belum ada jadwal';
    document.getElementById('share-schedule-submit').disabled = !schedules.length;
  }

  function updateShareCountdown() {
    if (!activeScheduleShare) return;
    shareExpiresAt = activeScheduleShare.expiresAt;
    const remaining = Math.max(0, Math.ceil((shareExpiresAt - Date.now()) / 1000));
    const countdown = formatShareCountdown(remaining);
    document.getElementById('share-countdown').textContent = countdown;
    const cardCountdown = scheduleList.querySelector(`[data-schedule-share-countdown="${CSS.escape(activeScheduleShare.scheduleId)}"]`);
    if (cardCountdown) cardCountdown.textContent = countdown;
    renderShareButtonState();
    if (remaining && Date.now() - lastSharePullerSyncAt >= 5000) syncSchedulePullers();
    if (!remaining) stopSharing(true);
  }

  async function syncSchedulePullers() {
    if (!activeScheduleShare || sharePullerSyncInFlight) return;
    sharePullerSyncInFlight = true;
    lastSharePullerSyncAt = Date.now();
    try {
      const result = await callScheduleApi('getScheduleShareStatus', { code: activeScheduleShare.code });
      const schedule = schedules.find((item) => item.id === activeScheduleShare.scheduleId);
      const pulledBy = Array.isArray(result.pulledBy) ? result.pulledBy.map((name) => String(name || '').trim()).filter(Boolean) : [];
      if (schedule && JSON.stringify(schedule.pulledBy || []) !== JSON.stringify(pulledBy)) {
        schedule.pulledBy = pulledBy;
        saveSchedules();
        renderSchedules();
      }
    } catch (error) {
      // Status penerima bersifat tambahan; jangan mengganggu jadwal yang sedang dibagikan.
      console.warn('Status penarik jadwal tidak dapat disinkronkan:', error);
    } finally {
      sharePullerSyncInFlight = false;
    }
  }

  function formatShareCountdown(totalSeconds) {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  function renderShareButtonState() {
    const button = document.getElementById('share-schedule-open');
    const isActive = Boolean(activeScheduleShare && activeScheduleShare.expiresAt > Date.now());
    button.textContent = isActive ? `Berhenti bagikan (${activeScheduleShare.code})` : 'Bagikan jadwal';
    button.classList.toggle('is-sharing', isActive);
    button.setAttribute('aria-label', isActive ? `Berhenti membagikan jadwal dengan kode ${activeScheduleShare.code}` : 'Bagikan jadwal');
    document.getElementById('share-schedule-submit').disabled = isActive || !schedules.length;
  }

  async function stopSharing(expired) {
    window.clearInterval(shareTimer);
    shareTimer = 0;
    const headerButton = document.getElementById('share-schedule-open');
    headerButton.disabled = true;
    const code = activeScheduleShare?.code || document.getElementById('share-code').textContent;
    if (code) {
      try { await callScheduleApi('stopScheduleShare', { code }); }
      catch (error) {
        console.warn(error);
        if (!expired) {
          document.getElementById('share-status').textContent = `Gagal menghentikan berbagi: ${error.message}`;
          headerButton.disabled = false;
          shareTimer = window.setInterval(updateShareCountdown, 1000);
          return;
        }
      }
    }
    activeScheduleShare = null;
    shareExpiresAt = 0;
    persistActiveScheduleShare();
    renderShareButtonState();
    renderSchedules();
    headerButton.disabled = false;
    document.getElementById('share-result').hidden = true;
    document.getElementById('share-status').textContent = expired ? 'Waktu berbagi habis. Data sementara telah dihapus.' : 'Berbagi dihentikan dan data sementara telah dihapus.';
  }

  async function shareSelectedSchedule() {
    if (activeScheduleShare && activeScheduleShare.expiresAt > Date.now()) return;
    const schedule = schedules.find((item) => item.id === document.getElementById('share-schedule-select').value);
    if (!schedule) return;
    const button = document.getElementById('share-schedule-submit');
    button.disabled = true;
    document.getElementById('share-status').textContent = 'Mengirim jadwal…';
    try {
      let intro = schedule.sharedIntro || (Object.prototype.hasOwnProperty.call(scheduleIntros, schedule.id) ? scheduleIntros[schedule.id] : undefined);
      if (intro === undefined) {
        const introResult = await callScheduleApi('getScheduleIntro', { scheduleId: schedule.id, uploaderId: preferredUserId });
        intro = introResult.intro || null;
        scheduleIntros[schedule.id] = intro;
        persistScheduleIntroCache();
      }
      const sharedByName = String(profileUserNameInput.value || preferredUserName || '').trim();
      if (!sharedByName) {
        document.getElementById('share-status').textContent = 'Simpan nama pengguna di Profil sebelum membagikan jadwal.';
        openRequiredProfile('membagikan jadwal');
        return;
      }
      const durationMinutes = Number(document.getElementById('share-duration-select').value) || 15;
      const sharedSongs = (schedule.songs || []).map((entry) => ({
        ...entry,
        ...(String(entry.id || '').startsWith('local_') ? { localSourceName: sharedByName } : {}),
        note: normalizeScheduleNote(entry.note),
        images: imagesForScheduleShare(entry.images || {})
      }));
      const result = await postScheduleApi('shareSchedule', { sharedByName, durationMinutes, schedule: { ...schedule, sharedByName, songs: sharedSongs, intro: intro || null } });
      document.getElementById('share-code').textContent = result.code;
      document.getElementById('share-result').hidden = false;
      document.getElementById('share-status').textContent = 'Bagikan kode ini kepada penerima.';
      activeScheduleShare = { scheduleId: schedule.id, code: result.code, expiresAt: Number(result.expiresAt) };
      schedule.pulledBy = [];
      saveSchedules();
      shareExpiresAt = activeScheduleShare.expiresAt;
      persistActiveScheduleShare();
      window.clearInterval(shareTimer);
      document.getElementById('share-schedule-submit').disabled = true;
      renderShareButtonState();
      renderSchedules();
      updateShareCountdown();
      syncSchedulePullers();
      shareTimer = window.setInterval(updateShareCountdown, 1000);
      trackSuccessfulAction('schedule_share_success', { scheduleName: schedule.title || 'Jadwal tanpa nama' });
    } catch (error) {
      document.getElementById('share-status').textContent = error.message;
    } finally { button.disabled = Boolean(activeScheduleShare && activeScheduleShare.expiresAt > Date.now()); }
  }

  function restoreActiveScheduleShare() {
    if (!activeScheduleShare) {
      renderShareButtonState();
      return;
    }
    if (activeScheduleShare.expiresAt <= Date.now()) {
      stopSharing(true);
      return;
    }
    document.getElementById('share-code').textContent = activeScheduleShare.code;
    document.getElementById('share-schedule-submit').disabled = true;
    renderShareButtonState();
    updateShareCountdown();
    syncSchedulePullers();
    shareTimer = window.setInterval(updateShareCountdown, 1000);
  }

  async function pullSharedSchedule() {
    const code = document.getElementById('pull-schedule-code').value.trim().toUpperCase();
    const statusEl = document.getElementById('pull-status');
    if (!/^[A-Z0-9]{3}$/.test(code)) { statusEl.textContent = 'Masukkan kode 3 karakter yang valid.'; return; }
    const pullerName = readProfileUserName();
    if (!pullerName) {
      statusEl.textContent = 'Simpan nama pengguna di Profil sebelum menarik jadwal.';
      openRequiredProfile('menarik jadwal');
      return;
    }
    const button = document.getElementById('pull-schedule-submit');
    button.disabled = true;
    statusEl.textContent = 'Mengambil jadwal…';
    try {
      const result = await callScheduleApi('pullSchedule', { code, pullerName });
      const received = result.schedule;
      const rawSharerName = String(received.sharedByName || '').trim() || 'Pengguna';
      const sharerName = `${rawSharerName.charAt(0).toLocaleUpperCase('id')}${rawSharerName.slice(1)}`;
      const sourceTitle = String(received.title || 'Jadwal ibadah').replace(/\s*\(salinan(?:\s+dari[^)]*)?\)\s*$/i, '').trim() || 'Jadwal ibadah';
      const imported = { ...received, id: `schedule_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`, title: `${sourceTitle} (salinan dari ${sharerName})`, compactView: true, keyWatermarkEnabled: received.keyWatermarkEnabled === undefined ? true : Boolean(received.keyWatermarkEnabled), keyWatermarkSettings: normalizeKeyWatermarkSettings(received.keyWatermarkSettings), sharedIntro: received.intro && typeof received.intro === 'object' ? received.intro : null, songs: Array.isArray(received.songs) ? received.songs.map((song, index) => ({ ...song, entryId: `entry_${Date.now()}_${index}`, note: normalizeScheduleNote(song.note), overrides: song.overrides && typeof song.overrides === 'object' ? song.overrides : {} })) : [] };
      schedules.unshift(imported);
      schedulesDisabled = false;
      activeScheduleId = imported.id;
      const saved = saveSchedules();
      renderSchedules();
      refreshScheduleTargetControls();
      document.getElementById('pull-schedule-code').value = '';
      pullDialog.close();
      highlightNewSchedule(imported.id);
      if (saved) trackSuccessfulAction('schedule_pull_success', { scheduleName: imported.title });
    } catch (error) { statusEl.textContent = error.message; }
    finally { button.disabled = false; }
  }

  function renderSchedules() {
    // Keep the schedule DOM current even while its screen is hidden. Screen
    // navigation only changes visibility, so opening Jadwal never waits for
    // a deferred card rebuild.
    if (typeof updateHeaderIdentity === 'function' && document.querySelector('.sidebar-nav-item.is-active')?.dataset.appView === 'schedule') updateHeaderIdentity('schedule');
    renderShareButtonState();
    renderScheduleTargets();
    updateActiveScheduleInfo();
    scheduleList.classList.toggle('has-single-schedule', schedules.length === 1);
    scheduleList.classList.toggle('has-multiple-schedules', schedules.length > 1);
    scheduleList.replaceChildren();
    if (!schedules.length) {
      const empty = document.createElement('div');
      empty.className = 'schedule-empty';
      empty.textContent = 'Belum ada jadwal. Buat jadwal untuk mulai menyusun lagu ibadah.';
      scheduleList.append(empty);
      scheduleStatus.textContent = 'Jadwal disimpan hanya di browser/perangkat ini.';
      return;
    }

    const fragment = document.createDocumentFragment();
    schedules.forEach((schedule) => {
      const card = document.createElement('article');
      card.className = `schedule-card${schedule.id === activeScheduleId ? ' is-active-schedule' : ''}`;
      card.dataset.scheduleId = schedule.id;
      const shareCountdown = activeScheduleShare && activeScheduleShare.scheduleId === schedule.id && activeScheduleShare.expiresAt > Date.now()
        ? `<div class="schedule-share-status"><span>Jadwal dibagikan · kode ${escapeText(activeScheduleShare.code)}</span><strong data-schedule-share-countdown="${escapeText(schedule.id)}">${formatShareCountdown(Math.max(0, Math.ceil((activeScheduleShare.expiresAt - Date.now()) / 1000)))}</strong></div>`
        : '';
      const pulledBy = formatSchedulePullers(schedule.pulledBy);
      card.innerHTML = `
        <label class="active-schedule-choice"><input type="radio" name="active-worship-schedule" value="${escapeText(schedule.id)}" ${schedule.id === activeScheduleId ? 'checked' : ''}><span>${schedule.id === activeScheduleId ? 'Aktif' : 'Tidak Aktif'}</span></label>
        <div class="schedule-card-header">
          <label class="schedule-field">NAMA JADWAL<input class="schedule-title-input" data-field="title" type="text" maxlength="80" value="${escapeText(schedule.title)}" placeholder="Contoh: Ibadah Minggu Pagi"></label>
          <label class="schedule-field">TANGGAL<span class="schedule-date-control${DATE_INPUT_TYPE === 'text' ? ' is-date-fallback' : ''}"><span class="schedule-date-display">${escapeText(formatWorshipDate(schedule.date) || 'Pilih tanggal')}</span><input data-field="date" type="${DATE_INPUT_TYPE}" value="${escapeText(DATE_INPUT_TYPE === 'date' ? parseWorshipDate(schedule.date) : fallbackDateValue(schedule.date))}" ${DATE_INPUT_TYPE === 'text' ? 'placeholder="DD/MM/YYYY" readonly' : ''} aria-label="Tanggal ibadah"${DATE_INPUT_TYPE === 'date' ? '' : ' title="Klik untuk memilih tanggal"'}>${DATE_INPUT_TYPE === 'text' ? `<button class="schedule-date-picker-open" type="button" data-schedule-date-picker="${escapeText(schedule.id)}" aria-label="Pilih tanggal ibadah" title="Pilih tanggal">&#128197;</button>` : ''}</span>${pulledBy ? `<span class="schedule-pullers">${escapeText(pulledBy)}</span>` : ''}</label>
          <button class="schedule-view-button" type="button" data-action="view-schedule">Lihat jadwal</button>
        </div>${shareCountdown}`;
      fragment.append(card);
    });
    scheduleList.append(fragment);
    scheduleStatus.textContent = `${schedules.length} jadwal tersimpan di perangkat ini.`;
  }

  function formatSchedulePullers(names) {
    const values = Array.isArray(names) ? names.map((name) => String(name || '').trim()).filter(Boolean) : [];
    if (!values.length) return '';
    if (values.length === 1) return `${values[0]} sudah menarik data.`;
    if (values.length === 2) return `${values[0]} dan ${values[1]} sudah menarik data.`;
    return `${values.slice(0, -1).join(', ')}, dan ${values[values.length - 1]} sudah menarik data.`;
  }

  function renderScheduleView(scheduleId) {
    const schedule = schedules.find((item) => item.id === scheduleId);
    if (!schedule) return;
    viewedScheduleId = schedule.id;
    document.getElementById('schedule-view-title').textContent = schedule.title || 'Jadwal ibadah';
    document.getElementById('schedule-view-date').textContent = schedule.date
      ? formatWorshipDate(schedule.date)
      : 'Tanggal belum ditentukan';
    document.getElementById('refresh-schedule-songs-status').textContent = '';
    const compactButton = document.getElementById('toggle-schedule-compact');
    compactButton.setAttribute('aria-pressed', String(Boolean(schedule.compactView)));
    compactButton.setAttribute('aria-label', schedule.compactView ? 'Tampilan lengkap' : 'Tampilan ringkas');
    compactButton.title = schedule.compactView ? 'Tampilan lengkap' : 'Tampilan ringkas';
    const keyWatermarkEnabled = Boolean(schedule.keyWatermarkEnabled);
    scheduleKeyWatermarkEnabledInput.checked = keyWatermarkEnabled;
    document.getElementById('schedule-view-dialog').classList.toggle('is-compact', Boolean(schedule.compactView));
    const startButton = document.getElementById('start-worship');
    startButton.disabled = schedule.songs.length === 0;
    loadScheduleIntro(schedule.id);
    const list = document.getElementById('schedule-view-list');
    const rows = schedule.songs.map((entry, index) => {
      const song = getEffectiveScheduledSong(entry);
      const visibleNumber = displaySongNumber(song.number || entry.number);
      const sourceClass = String(entry.id || '').startsWith('local_') ? ' is-local-song' : ' is-database-song';
      const localAttribution = entry.localSourceName ? `<span class="schedule-song-attribution">Diambil dari data lokal “${escapeText(entry.localSourceName)}”</span>` : '';
      const songLabel = [song.category || entry.category, visibleNumber, displaySongTitle({ ...song, title: song.title || entry.title })].filter(Boolean).join(' ');
      const scheduleNote = normalizeScheduleNote(entry.note);
      const fullSongLabel = `${songLabel}${song.key ? ` (${song.key})` : ''}${song.genre ? ` - ${song.genre}` : ''}${scheduleNote ? ` - ${scheduleNote}` : ''}`;
      return `<li class="schedule-song-row${sourceClass}${entry.preWorship ? ' is-pre-worship' : ''}" data-entry-id="${escapeText(entry.entryId)}">
        <div class="schedule-song-top-row"><span class="schedule-song-order">${index + 1}</span><button type="button" class="schedule-song-name" data-action="preview-song" title="Buka preview"><span class="schedule-song-full-name">${escapeText(fullSongLabel)}</span><span class="schedule-song-compact-name"><span class="schedule-song-compact-copy"><span class="schedule-song-compact-text">${escapeText(songLabel)}${song.key ? ` (${escapeText(song.key)})` : ''}${song.genre ? ` - ${escapeText(song.genre)}` : ''}</span>${scheduleNote ? `<span class="schedule-song-compact-note"><em> - ${escapeText(scheduleNote)}</em></span>` : ''}</span>${entry.preWorship ? '<span class="schedule-song-pre-label">(Pra)</span>' : ''}</span>${localAttribution}</button><button type="button" class="schedule-note-button${entry.note ? ' has-note' : ''}" data-action="edit-note" data-entry-id="${escapeText(entry.entryId)}" aria-label="${entry.note ? 'Edit catatan lagu' : 'Tambah catatan lagu'}" title="${entry.note ? 'Edit catatan' : 'Tambah catatan'}" aria-expanded="false">Catatan</button></div>
        <div class="schedule-song-bottom-row"><button type="button" class="schedule-drag-handle" aria-label="Seret untuk mengurutkan lagu" title="Seret untuk mengatur urutan">&#8942;</button><span class="schedule-song-actions">
          <label class="pre-worship-toggle"><input type="checkbox" data-action="toggle-pre-worship" data-entry-id="${escapeText(entry.entryId)}" ${entry.preWorship ? 'checked' : ''}><span>Pra-ibadah</span></label>
          <button type="button" data-action="copy-to-my-songs" data-entry-id="${escapeText(entry.entryId)}" aria-label="Add to Laguku: ${escapeText(song.title || entry.title || '')}" title="Add to Laguku">Laguku</button>
          <button type="button" data-action="move-up" data-entry-id="${escapeText(entry.entryId)}" aria-label="Pindahkan lagu ke atas" ${index === 0 ? 'disabled' : ''}>&#8593;</button>
          <button type="button" data-action="move-down" data-entry-id="${escapeText(entry.entryId)}" aria-label="Pindahkan lagu ke bawah" ${index === schedule.songs.length - 1 ? 'disabled' : ''}>&#8595;</button>
          <button type="button" data-action="edit-song" data-entry-id="${escapeText(entry.entryId)}" aria-label="Edit lagu di jadwal">&#9998;</button>
          <button type="button" class="remove-scheduled-song" data-action="remove-song" data-entry-id="${escapeText(entry.entryId)}" aria-label="Hapus lagu dari jadwal" title="Hapus lagu"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 7h16M10 11v6m4-6v6M5 7l1 14h12l1-14M9 7V4h6v3"/></svg></button>
        </span></div>
        <div class="schedule-note-editor" data-note-editor="${escapeText(entry.entryId)}" hidden><label for="schedule-note-${escapeText(entry.entryId)}">Catatan lagu <span class="schedule-note-count">${normalizeScheduleNote(entry.note).trim() ? normalizeScheduleNote(entry.note).trim().split(/\s+/).length : 0}/20 kata</span></label><textarea id="schedule-note-${escapeText(entry.entryId)}" data-note-entry-id="${escapeText(entry.entryId)}" maxlength="300" rows="2" placeholder="Contoh: Intro Biola">${escapeText(entry.note || '')}</textarea><div class="schedule-note-actions"><button type="button" data-action="cancel-note" data-entry-id="${escapeText(entry.entryId)}">Batal</button><button type="button" class="schedule-note-save" data-action="save-note" data-entry-id="${escapeText(entry.entryId)}">Simpan catatan</button></div></div>
      </li>`;
    }).join('');
    list.innerHTML = `<article class="schedule-card" data-schedule-id="${escapeText(schedule.id)}">${schedule.songs.length
      ? `<ol class="schedule-song-list">${rows}</ol>`
      : '<p class="schedule-no-songs">Belum ada lagu di jadwal ini. Tambahkan lagu dari koleksi menggunakan tombol +.</p>'}</article>`;
  }

  async function refreshViewedScheduleSongsFromLibrary() {
    const schedule = schedules.find((item) => item.id === viewedScheduleId);
    const status = document.getElementById('refresh-schedule-songs-status');
    if (!schedule) return;
    let updatedCount = 0;
    let missingCount = 0;
    for (const entry of schedule.songs) {
      const latestSong = songs.find((song) => String(song.id) === String(entry.id));
      if (!latestSong) {
        missingCount += 1;
        continue;
      }
      const entryId = entry.entryId;
      const preWorship = Boolean(entry.preWorship);
      const note = normalizeScheduleNote(entry.note);
      Object.assign(entry, createScheduledEntry(latestSong), { entryId, preWorship, note, overrides: {} });
      updatedCount += 1;
    }
    if (!updatedCount) {
      status.textContent = missingCount ? 'Tidak ada lagu jadwal yang cocok dengan data lokal.' : 'Jadwal ini belum memiliki lagu.';
      return;
    }
    saveSchedules();
    renderSchedules();
    renderScheduleView(schedule.id);
    status.textContent = `${updatedCount} lagu diperbarui dari data lokal${missingCount ? ` · ${missingCount} lagu tidak ditemukan` : ''}.`;
  }

  async function loadScheduleIntro(scheduleId) {
    const requestId = ++scheduleIntroRequestId;
    if (!scheduleId || viewedScheduleId !== scheduleId) return;
    const schedule = schedules.find((item) => item.id === scheduleId);
    if (schedule && schedule.sharedIntro) {
      delete pendingScheduleIntroUpdates[scheduleId];
      scheduleIntros[scheduleId] = schedule.sharedIntro;
      showScheduleIntro(schedule.sharedIntro, false);
      if (offlineAppEnabled) window.setTimeout(() => { if (offlineAppEnabled) void downloadAllOfflineImages(); }, 900);
      return;
    }
    const hasCachedIntro = Object.prototype.hasOwnProperty.call(scheduleIntros, scheduleId);
    const cachedIntro = hasCachedIntro ? scheduleIntros[scheduleId] : null;
    delete pendingScheduleIntroUpdates[scheduleId];
    showScheduleIntro(cachedIntro, false);
    try {
      const result = await callScheduleApi('getScheduleIntro', { scheduleId, uploaderId: preferredUserId });
      if (requestId !== scheduleIntroRequestId || viewedScheduleId !== scheduleId || !scheduleViewDialog.open) return;
      const latestIntro = result.intro || null;
      const cachedUpdatedAt = introUpdatedTimestamp(cachedIntro);
      const latestUpdatedAt = introUpdatedTimestamp(latestIntro);
      const hasNewerIntro = Boolean(cachedIntro && latestIntro
        && (latestUpdatedAt > cachedUpdatedAt
          || (latestUpdatedAt > 0 && latestUpdatedAt === cachedUpdatedAt && latestIntro.fileId !== cachedIntro.fileId)));
      const serverIsOlder = Boolean(cachedIntro && latestIntro && cachedUpdatedAt > 0
        && latestUpdatedAt > 0 && latestUpdatedAt < cachedUpdatedAt);
      if (hasNewerIntro) {
        pendingScheduleIntroUpdates[scheduleId] = latestIntro;
        showScheduleIntro(cachedIntro, true);
        return;
      }
      if (serverIsOlder) {
        showScheduleIntro(cachedIntro, false);
        return;
      }
      delete pendingScheduleIntroUpdates[scheduleId];
      if (latestIntro || !cachedIntro) {
        scheduleIntros[scheduleId] = latestIntro;
        persistScheduleIntroCache();
        showScheduleIntro(latestIntro, false);
        if (offlineAppEnabled) void downloadAllOfflineImages();
      }
    } catch (error) {
      console.warn('Intro jadwal tidak dapat dimuat:', error);
    }
  }

  function introUpdatedTimestamp(intro) {
    if (!intro) return 0;
    const value = intro.updatedAt || intro.createdAt || '';
    const parsed = Date.parse(String(value));
    return Number.isFinite(parsed) ? parsed : Number(value) || 0;
  }

  function showScheduleIntro(intro, updateAvailable = false) {
    if (!intro) {
      scheduleIntroActionsGroup.hidden = true;
      scheduleIntroNameButton.textContent = '';
      refreshScheduleIntroButton.hidden = true;
      return;
    }
    scheduleIntroNameButton.textContent = intro.name || 'Intro';
    scheduleIntroNameButton.setAttribute('aria-label', `Buka gambar intro ${intro.name || ''}`);
    refreshScheduleIntroButton.hidden = !updateAvailable;
    refreshScheduleIntroButton.title = updateAvailable ? 'Muat intro terbaru dari server' : '';
    scheduleIntroActionsGroup.hidden = false;
  }

  function openScheduleIntroForm() {
    document.getElementById('schedule-intro-file').value = '';
    document.getElementById('schedule-intro-camera').value = '';
    capturedScheduleIntroFile = null;
    document.getElementById('schedule-intro-file-name').textContent = 'Pilih gambar dari perangkat atau ambil foto dengan kamera.';
    document.getElementById('schedule-intro-status').textContent = '';
    if (!scheduleIntroDialog.open) scheduleIntroDialog.showModal();
  }

  function openScheduleIntroImage(intro, fromActiveSong = false, scheduleContext = null) {
    if (!intro || !intro.url) return;
    if (scheduleContext) {
      const activeEntryId = currentPreviewSong && currentPreviewSong.entryId;
      currentPreviewSongs = scheduleContext.songs.map((item) => ({
        ...getEffectiveScheduledSong(item),
        preWorship: Boolean(item.preWorship),
        scheduleNote: normalizeScheduleNote(item.note),
        scheduleIntro: intro,
        scheduleKeyWatermark: Boolean(scheduleContext.keyWatermarkEnabled),
        scheduleKeyWatermarkSettings: preferredKeyWatermarkSettings || normalizeKeyWatermarkSettings(scheduleContext.keyWatermarkSettings)
      }));
      const activeIndex = activeEntryId
        ? currentPreviewSongs.findIndex((song) => song.entryId === activeEntryId && findDefaultScoreInstrument(song))
        : -1;
      const firstScoreIndex = currentPreviewSongs.findIndex((song) => findDefaultScoreInstrument(song));
      currentSongIndex = activeIndex >= 0
        ? activeIndex
        : firstScoreIndex >= 0 ? firstScoreIndex : (currentPreviewSongs.length ? 0 : -1);
      currentPreviewSong = currentPreviewSongs[currentSongIndex] || null;
      introGeneralSongIndex = currentSongIndex;
      introGeneralNavigationActive = Boolean(findDefaultScoreInstrument(currentPreviewSong));
      scoreImageReturnTarget = 'schedule';
    } else {
      if (fromActiveSong) {
        introGeneralSongIndex = currentSongIndex;
        introGeneralNavigationActive = Boolean(findDefaultScoreInstrument(currentPreviewSong));
      }
      scoreImageReturnTarget = fromActiveSong ? 'lyrics' : 'schedule';
    }
    showScheduleIntroInScoreViewer(intro);
  }

  function showScheduleIntroInScoreViewer(intro) {
    if (!intro || !intro.url) return;
    activeScheduleIntro = intro;
    scoreImageMode = 'intro';
    activeScoreInstrument = 'Intro';
    activeScoreFiles = [{ id: intro.fileId, url: intro.url }];
    activeScoreIndex = 0;
    scoreImageInstruments.hidden = true;
    const closeLabel = document.querySelector('#close-score-image span');
    const returnLabel = scoreImageReturnTarget === 'schedule' ? 'Kembali ke jadwal' : 'Kembali ke lirik';
    if (closeLabel) closeLabel.textContent = returnLabel;
    document.getElementById('close-score-image').setAttribute('aria-label', `Tutup gambar dan ${returnLabel.toLowerCase()}`);
    if (!scoreImageDialog.open) scoreImageDialog.showModal();
    syncNativeSystemBars(true);
    renderFullScoreImage();
    showScoreImageControls();
  }

  async function saveScheduleIntro(event) {
    event.preventDefault();
    const schedule = schedules.find((item) => item.id === viewedScheduleId);
    const name = 'Intro';
    const file = document.getElementById('schedule-intro-file').files[0]
      || document.getElementById('schedule-intro-camera').files[0]
      || capturedScheduleIntroFile;
    const uploader = preferredUserName || readProfileUserName();
    const statusEl = document.getElementById('schedule-intro-status');
    if (!schedule || !file) { statusEl.textContent = 'Pilih gambar intro.'; return; }
    if (!uploader) { statusEl.textContent = 'Isi nama pengguna di Profil sebelum mengunggah intro.'; return; }
    if (!preferredUserId) { statusEl.textContent = 'ID pengguna tidak tersedia. Periksa penyimpanan browser lalu coba lagi.'; return; }
    if (!file.type.startsWith('image/')) { statusEl.textContent = 'Pilih file gambar yang valid.'; return; }
    if (file.size > 8 * 1024 * 1024) { statusEl.textContent = 'Ukuran gambar maksimal 8 MB.'; return; }
    const submit = document.getElementById('save-schedule-intro');
    submit.disabled = true;
    statusEl.textContent = 'Upload gambar…';
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Gambar tidak dapat dibaca.'));
        reader.readAsDataURL(file);
      });
      const base64 = dataUrl.split(',')[1] || '';
      const result = await postScheduleApi('saveScheduleIntro', { intro: {
        scheduleId: schedule.id, name,
        scheduleName: schedule.title || 'Jadwal ibadah', scheduleDate: schedule.date || 'Tanpa tanggal',
        uploader,
        uploaderId: preferredUserId,
        image: { originalName: file.name, mimeType: file.type, base64 }
      } });
      scheduleIntros[schedule.id] = result;
      delete pendingScheduleIntroUpdates[schedule.id];
      schedule.sharedIntro = null;
      persistScheduleIntroCache();
      saveSchedules();
      scheduleIntroDialog.close();
      await loadScheduleIntro(schedule.id);
    } catch (error) {
      statusEl.textContent = error.message || 'Intro gagal disimpan.';
    } finally { submit.disabled = false; }
  }

  async function removeScheduleIntro() {
    const scheduleId = viewedScheduleId;
    const intro = scheduleIntros[scheduleId];
    if (!scheduleId || !intro) return;
    const schedule = schedules.find((item) => item.id === scheduleId);
    const removesSharedCopy = Boolean(schedule && schedule.sharedIntro);
    removeScheduleIntroMessage.textContent = `Hapus semua data "${intro.name}"?`;
    const confirmed = await new Promise((resolve) => {
      resolveIntroRemovalConfirmation = resolve;
      removeScheduleIntroDialog.showModal();
    });
    if (!confirmed) return;
    removeScheduleIntroButton.disabled = true;
    try {
      if (removesSharedCopy) {
        schedule.sharedIntro = null;
        saveSchedules();
      } else {
        await postScheduleApi('deleteScheduleIntro', { scheduleId, uploaderId: preferredUserId });
      }
      delete scheduleIntros[scheduleId];
      delete pendingScheduleIntroUpdates[scheduleId];
      persistScheduleIntroCache();
      scheduleIntroActionsGroup.hidden = true;
      if (scoreImageDialog.open && scoreImageMode === 'intro') scoreImageDialog.close();
      scheduleStatus.textContent = 'Intro berhasil dihapus.';
    } catch (error) {
      scheduleStatus.textContent = error.message || 'Intro gagal dihapus.';
    } finally {
      removeScheduleIntroButton.disabled = false;
    }
  }

  function finishIntroRemovalConfirmation(confirmed) {
    const resolve = resolveIntroRemovalConfirmation;
    resolveIntroRemovalConfirmation = null;
    if (removeScheduleIntroDialog.open) removeScheduleIntroDialog.close();
    if (resolve) resolve(confirmed);
  }

  function confirmScheduleDeletion(schedule) {
    if (!schedule) return;
    const title = schedule.title || 'Jadwal ibadah';
    const date = schedule.date ? formatWorshipDate(schedule.date) : 'tanpa tanggal';
    pendingScheduleDeletionId = schedule.id;
    deleteScheduleMessage.textContent = `Hapus jadwal "${title}" tanggal ${date}?`;
    deleteScheduleDialog.showModal();
  }

  async function finishScheduleDeletion(confirmed) {
    const scheduleId = pendingScheduleDeletionId;
    pendingScheduleDeletionId = '';
    if (deleteScheduleDialog.open) deleteScheduleDialog.close();
    if (!confirmed || !scheduleId) return;
    const removedSchedule = schedules.find((schedule) => schedule.id === scheduleId);
    if (removedSchedule) await removeScheduleOfflineImages(removedSchedule.songs || []);
    schedules = schedules.filter((schedule) => schedule.id !== scheduleId);
    saveSchedules();
    renderSchedules();
    refreshScheduleTargetControls();
    if (viewedScheduleId === scheduleId && scheduleViewDialog.open) scheduleViewDialog.close();
  }

  async function removeScheduleOfflineImages(entries) {
    const keys = new Set();
    (entries || []).forEach((entry) => {
      Object.values(entry.images || {}).forEach((files) => {
        (Array.isArray(files) ? files : []).forEach((file) => {
          if (file && typeof file === 'object' && file.localCacheKey) keys.add(String(file.localCacheKey));
        });
      });
    });
    if (!keys.size) return;
    try {
      const db = await openScheduleImageDatabase();
      await new Promise((resolve, reject) => {
        const transaction = db.transaction(['images', 'metadata'], 'readwrite');
        const store = transaction.objectStore('images');
        const metadataStore = transaction.objectStore('metadata');
        keys.forEach((key) => { store.delete(key); metadataStore.delete(key); });
        transaction.oncomplete = resolve;
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error || new Error('Gagal menghapus salinan gambar jadwal.'));
      });
      db.close();
    } catch (error) {
      console.warn('Salinan gambar offline jadwal tidak dapat dibersihkan:', error);
    }
    keys.forEach((key) => {
      const objectUrl = scheduleImageObjectUrls.get(key);
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      scheduleImageObjectUrls.delete(key);
    });
  }

  function renderScheduleTargets() {
    if (schedulesDisabled) {
      activeScheduleId = '';
      try { localStorage.removeItem(ACTIVE_SCHEDULE_KEY); } catch (error) { /* Ignore unavailable storage. */ }
      updateScheduleDeactivateActionState();
      refreshScheduleTargetControls();
      return;
    }
    if (!schedules.some((schedule) => schedule.id === activeScheduleId)) activeScheduleId = schedules[0] ? schedules[0].id : '';
    try {
      if (activeScheduleId) localStorage.setItem(ACTIVE_SCHEDULE_KEY, activeScheduleId);
      else localStorage.removeItem(ACTIVE_SCHEDULE_KEY);
    } catch (error) { console.warn('Jadwal aktif tidak dapat disimpan:', error); }
    updateScheduleDeactivateActionState();
    refreshScheduleTargetControls();
  }

  function updateScheduleDeactivateActionState() {
    const enabled = Boolean(activeScheduleId) && !schedulesDisabled;
    document.querySelectorAll('[data-header-action="deactivate-schedule"]').forEach((button) => {
      button.disabled = !enabled;
      button.setAttribute('aria-disabled', String(!enabled));
      button.title = enabled ? 'Nonaktifkan semua jadwal ibadah' : 'Tidak ada jadwal ibadah yang aktif';
    });
  }

  function updateActiveScheduleInfo() {
    const activeSchedule = schedules.find((schedule) => schedule.id === activeScheduleId);
    const containers = [collectionActiveSchedule, mySongsActiveSchedule].filter(Boolean);
    containers.forEach((container) => {
      if (!activeSchedule) {
        container.hidden = true;
        container.replaceChildren();
        return;
      }
      const title = activeSchedule.title || 'Jadwal tanpa nama';
      const date = activeSchedule.date ? formatWorshipDate(activeSchedule.date) : 'Tanggal belum ditentukan';
      const songCount = Array.isArray(activeSchedule.songs) ? activeSchedule.songs.length : 0;
      container.hidden = false;
      container.innerHTML = `<span class="active-schedule-info-icon" aria-hidden="true">&#128197;</span><span class="active-schedule-info-copy"><strong>Jadwal yang Aktif</strong><span>${escapeText(title)} <span aria-hidden="true">&#183;</span> ${escapeText(date)} <span aria-hidden="true">&#183;</span> ${songCount} lagu</span></span>`;
    });
  }
  let collectionScheduleControlsRefreshFrame = 0;
  let collectionScheduleControlsRefreshGeneration = 0;
  function scheduleCollectionScheduleControlsRefresh() {
    window.cancelAnimationFrame(collectionScheduleControlsRefreshFrame);
    const generation = ++collectionScheduleControlsRefreshGeneration;
    const buttons = collectionVirtualMode
      ? collectionCardRecords.map((record) => record.card?.querySelector('.add-to-schedule')).filter(Boolean)
      : [...document.querySelectorAll('#song-list .add-to-schedule')];
    const enabled = Boolean(activeScheduleId) && !schedulesDisabled && schedules.length > 0;
    let index = 0;
    const updateChunk = () => {
      if (generation !== collectionScheduleControlsRefreshGeneration) return;
      const end = Math.min(buttons.length, index + 160);
      for (; index < end; index += 1) buttons[index].hidden = !enabled;
      if (index < buttons.length) {
        collectionScheduleControlsRefreshFrame = window.requestAnimationFrame(updateChunk);
      } else {
        collectionScheduleControlsRefreshFrame = 0;
      }
    };
    collectionScheduleControlsRefreshFrame = window.requestAnimationFrame(updateChunk);
  }
  function refreshScheduleTargetControls() {
    // Refresh in short animation-frame batches so large libraries never block
    // a sidebar switch. Cards created during the refresh use the current state.
    scheduleCollectionScheduleControlsRefresh();
    const enabled = Boolean(activeScheduleId) && !schedulesDisabled && schedules.length > 0;
    document.querySelectorAll('#my-songs-list .my-song-add-action').forEach((button) => { button.disabled = !enabled; });
    updateActiveScheduleInfo();
  }

  function showAppToast(message) {
    if (!appToast) return;
    window.clearTimeout(appToastTimer);
    const activeDialogs = [...document.querySelectorAll('dialog[open]')];
    const topDialog = activeDialogs[activeDialogs.length - 1];
    if (topDialog && appToast.parentElement !== topDialog) topDialog.append(appToast);
    appToast.textContent = message;
    appToast.hidden = false;
    appToast.classList.remove('is-visible');
    window.requestAnimationFrame(() => appToast.classList.add('is-visible'));
    appToastTimer = window.setTimeout(() => {
      appToast.classList.remove('is-visible');
      window.setTimeout(() => {
        appToast.hidden = true;
        if (appToast.parentElement !== appToastHome) appToastHome.append(appToast);
      }, 180);
    }, 2600);
  }

  function openActiveScheduleFromInfo(event) {
    if (event.type === 'keydown' && !['Enter', ' '].includes(event.key)) return;
    if (event.type === 'keydown') event.preventDefault();
    const activeSchedule = schedules.find((schedule) => schedule.id === activeScheduleId);
    if (!activeSchedule) return;
    renderScheduleView(activeSchedule.id);
    if (!scheduleViewDialog.open) {
      scheduleViewDialog.showModal();
      document.body.classList.add('schedule-view-open');
    }
  }

  function addSchedule() {
    const date = todayString();
    const schedule = { id: `schedule_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`, title: 'Ibadah Baru', date, compactView: true, keyWatermarkEnabled: true, keyWatermarkSettings: defaultKeyWatermarkSettings(), songs: [] };
    schedules.unshift(schedule);
    schedulesDisabled = false;
    activeScheduleId = schedule.id;
    if (saveSchedules()) trackSuccessfulAction('schedule_create_success', { scheduleName: schedule.title });
    renderSchedules();
    refreshScheduleTargetControls();
    highlightNewSchedule(schedule.id);
    const titleInput = scheduleList.querySelector('.schedule-card:first-child .schedule-title-input');
    if (titleInput) { titleInput.focus(); titleInput.select(); }
  }

  function highlightNewSchedule(scheduleId) {
    const card = scheduleList.querySelector(`[data-schedule-id="${scheduleId}"]`);
    if (!card) return;
    card.classList.add('schedule-just-imported');
    window.setTimeout(() => card.classList.remove('schedule-just-imported'), 7000);
  }

  function addSongToSchedule(songId) {
    const schedule = schedules.find((item) => item.id === activeScheduleId);
    const song = songs.find((item) => item.id === songId) || mySongs.find((item) => item.id === songId);
    if (!schedule || !song) return;
    const currentSchedule = schedules.find((item) => item.id === schedule.id);
    if (!currentSchedule) return;
    currentSchedule.songs.push(createScheduledEntry(song));
    currentSchedule.isOpen = true;
    if (saveSchedules()) trackSuccessfulAction('song_add_to_schedule_success', {
      scheduleName: currentSchedule.title || 'Jadwal tanpa nama',
      songTitle: song.title || '', songCategory: song.category || '', songNumber: song.number || ''
    });
    renderSchedules();
    scheduleStatus.textContent = `${song.title} ditambahkan ke "${currentSchedule.title || 'Jadwal tanpa nama'}".`;
    showAppToast(`"${song.title}" sudah ditambahkan ke jadwal "${currentSchedule.title || 'Jadwal tanpa nama'}".`);
  }

  function handleCollectionClick(event) {
    const openButton = event.target.closest('[data-open-collection-song]');
    if (openButton) {
      const song = songs.find((item) => String(item.id) === String(openButton.dataset.openCollectionSong));
      if (song) {
        const visibleQueue = collectionVisibleRecords.map((record) => record.song);
        const queueIndex = visibleQueue.findIndex((item) => String(item.id) === String(song.id));
        openSongFromList(song, visibleQueue.length ? visibleQueue : [song], queueIndex >= 0 ? queueIndex : 0, true);
      }
      return;
    }
    const saveLocalButton = event.target.closest('[data-save-song-to-my-songs]');
    if (saveLocalButton) {
      event.preventDefault();
      event.stopPropagation();
      const song = songs.find((item) => String(item.id) === String(saveLocalButton.dataset.saveSongToMySongs));
      if (song) addSongToMySongs(song, song.id);
      return;
    }
    const addButton = event.target.closest('[data-add-song]');
    if (!addButton) return;
    event.preventDefault();
    event.stopPropagation();
    addSongToSchedule(addButton.dataset.addSong);
  }

  function handleMySongListClick(event) {
    const button = event.target.closest('button[data-my-song-action]');
    if (!button) return;
    const song = mySongs.find((item) => item.id === button.dataset.songId);
    if (!song) return;
    const action = button.dataset.mySongAction;
    if (action === 'edit') openMySongEditor(song);
    if (action === 'delete') confirmMySongDeletion(song);
    if (action === 'add') addSongToSchedule(song.id);
  }

  function handleActiveScheduleChange(event) {
    const radio = event.target.closest('input[name="active-worship-schedule"]');
    if (!radio || !schedules.some((item) => item.id === radio.value)) return;
    activeScheduleId = radio.value;
    schedulesDisabled = false;
    saveSchedules();
    refreshScheduleTargetControls();
    window.requestAnimationFrame(() => renderSchedules());
    const selected = schedules.find((item) => item.id === activeScheduleId);
    scheduleStatus.textContent = `Jadwal aktif: ${selected.title || 'Jadwal tanpa nama'}.`;
  }

  function deactivateAllSchedules() {
    schedulesDisabled = true;
    activeScheduleId = '';
    if (saveSchedules()) {
      refreshScheduleTargetControls();
      window.requestAnimationFrame(() => renderSchedules());
      scheduleStatus.textContent = schedules.length
        ? 'Semua jadwal dinonaktifkan. Pilih jadwal untuk mengaktifkan kembali.'
        : 'Belum ada jadwal ibadah.';
      showAppToast('Semua jadwal ibadah dinonaktifkan.');
    }
  }

  function normalizeScheduleNote(value) {
    const words = String(value || '').trim().split(/\s+/).filter(Boolean);
    return words.slice(0, 20).join(' ');
  }

  function createScheduledEntry(song, images = song.images || {}) {
    return {
      entryId: `entry_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      id: song.id,
      category: song.category,
      number: song.number,
      title: song.title,
      key: song.key || '',
      genre: song.genre || '',
      songCreator: song.songCreator || '',
      dateCreate: song.dateCreate || '',
      tempo: song.tempo || '',
      referenceUrl: song.referenceUrl || '',
      contentHtml: normalizeSongContentHtml(song.contentHtml),
      images: images && typeof images === 'object' ? images : {},
      note: '',
      overrides: {}
    };
  }

  function getEffectiveScheduledSong(entry) {
    // Entries created before local snapshots only contain a spreadsheet song ID.
    // Use the cached library record as their base, then apply the schedule copy.
    const sourceSong = songs.find((song) => song.id === entry.id) || mySongs.find((song) => song.id === entry.id) || {};
    const entryImages = entry.images && typeof entry.images === 'object' && Object.keys(entry.images).length ? entry.images : sourceSong.images || {};
    return { ...sourceSong, ...entry, ...(entry.overrides || {}), images: entryImages };
  }

  function openScheduleImageDatabase() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(SCHEDULE_IMAGE_DB_NAME, 2);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains('images')) request.result.createObjectStore('images', { keyPath: 'key' });
        if (!request.result.objectStoreNames.contains('metadata')) request.result.createObjectStore('metadata', { keyPath: 'key' });
        if (request.transaction && request.transaction.objectStoreNames.contains('images')) {
          const images = request.transaction.objectStore('images');
          const metadata = request.transaction.objectStore('metadata');
          images.openCursor().onsuccess = (event) => {
            const cursor = event.target.result;
            if (!cursor) return;
            const value = cursor.value || {};
            metadata.put({ key: String(value.fileId || value.key || cursor.key), fileId: String(value.fileId || value.key || cursor.key), sourceUrl: String(value.sourceUrl || ''), bytes: Number(value.blob?.size) || 0, mimeType: value.mimeType || value.blob?.type || 'image/jpeg', updatedAt: value.updatedAt || Date.now() });
            cursor.continue();
          };
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Penyimpanan gambar jadwal tidak tersedia.'));
    });
  }

  function imagesForScheduleShare(images) {
    const shareable = {};
    Object.entries(images || {}).forEach(([instrument, files]) => {
      if (!Array.isArray(files)) return;
      shareable[instrument] = files.map((file) => {
        if (typeof file === 'string') return /^data:image\//i.test(file) ? '' : file;
        const image = { ...file };
        if (/^data:image\//i.test(String(image.url || ''))) image.url = image.driveUrl || '';
        delete image.driveUrl;
        delete image.localCacheKey;
        return image;
      });
    });
    return shareable;
  }

  function handleScheduleClick(event) {
    const fallbackDateInput = event.target.closest('input[data-field="date"][readonly]');
    if (fallbackDateInput) {
      openScheduleDatePicker(fallbackDateInput.closest('.schedule-card')?.dataset.scheduleId);
      return;
    }
    const datePickerButton = event.target.closest('[data-schedule-date-picker]');
    if (datePickerButton) {
      event.preventDefault();
      openScheduleDatePicker(datePickerButton.dataset.scheduleDatePicker);
      return;
    }
    const preWorshipCheckbox = event.target.closest('input[data-action="toggle-pre-worship"]');
    const button = event.target.closest('button[data-action]');
    const card = event.target.closest('.schedule-card');
    if (!card) return;
    const scheduleIndex = schedules.findIndex((item) => item.id === card.dataset.scheduleId);
    if (scheduleIndex < 0) return;
    const schedule = schedules[scheduleIndex];
    if (preWorshipCheckbox) {
      const entry = schedule.songs.find((item) => item.entryId === preWorshipCheckbox.dataset.entryId);
      if (!entry) return;
      entry.preWorship = preWorshipCheckbox.checked;
      preWorshipCheckbox.closest('.schedule-song-row')?.classList.toggle('is-pre-worship', entry.preWorship);
      saveSchedules();
      return;
    }
    const action = button ? button.dataset.action : '';

    if (action === 'edit-note') {
      const row = button.closest('.schedule-song-row');
      const editor = row?.querySelector('.schedule-note-editor');
      if (!row || !editor) return;
      const opening = editor.hidden;
      editor.hidden = !opening;
      button.setAttribute('aria-expanded', String(opening));
      if (opening) row.querySelector('textarea[data-note-entry-id]')?.focus();
      return;
    }

    if (action === 'cancel-note') {
      const row = button.closest('.schedule-song-row');
      const entry = schedule.songs.find((item) => item.entryId === button.dataset.entryId);
      const editor = row?.querySelector('.schedule-note-editor');
      const toggle = row?.querySelector('[data-action="edit-note"]');
      const textarea = row?.querySelector('textarea[data-note-entry-id]');
      if (textarea) textarea.value = entry?.note || '';
      if (editor) editor.hidden = true;
      toggle?.setAttribute('aria-expanded', 'false');
      return;
    }

    if (action === 'save-note') {
      const row = button.closest('.schedule-song-row');
      const entry = schedule.songs.find((item) => item.entryId === button.dataset.entryId);
      if (!entry || !row) return;
      entry.note = normalizeScheduleNote(row.querySelector('textarea[data-note-entry-id]')?.value);
      saveSchedules();
      renderScheduleView(schedule.id);
      return;
    }

    if (action === 'copy-to-my-songs') {
      const entry = schedule.songs.find((item) => item.entryId === button.dataset.entryId);
      if (!entry) return;
      const effectiveSong = getEffectiveScheduledSong(entry);
      const sourceSong = songs.find((item) => String(item.id) === String(entry.id))
        || mySongs.find((item) => String(item.id) === String(entry.id))
        || effectiveSong;
      addSongToMySongs({ ...sourceSong, ...effectiveSong, images: sourceSong.images || effectiveSong.images || {} }, entry.id);
      return;
    }

    if (action === 'view-schedule') {
      if (!scheduleViewDialog.open) {
        scheduleViewDialog.showModal();
        document.body.classList.add('schedule-view-open');
      }
      window.requestAnimationFrame(() => renderScheduleView(schedule.id));
      return;
    } else if (action === 'delete-schedule') {
      confirmScheduleDeletion(schedule);
      return;
    } else if (action === 'edit-song') {
      openScheduleSongEditor(schedule.id, button.dataset.entryId);
      return;
    } else if (action === 'preview-song') {
      const row = button.closest('.schedule-song-row');
      const entry = schedule.songs.find((item) => item.entryId === row.dataset.entryId);
      if (entry) openScheduledSong(schedule, entry);
      return;
    } else if (action === 'remove-song' || action === 'move-up' || action === 'move-down') {
      const index = schedule.songs.findIndex((item) => item.entryId === button.dataset.entryId);
      if (index < 0) return;
      if (action === 'remove-song') schedule.songs.splice(index, 1);
      if (action === 'move-up' && index > 0) [schedule.songs[index - 1], schedule.songs[index]] = [schedule.songs[index], schedule.songs[index - 1]];
      if (action === 'move-down' && index < schedule.songs.length - 1) [schedule.songs[index + 1], schedule.songs[index]] = [schedule.songs[index], schedule.songs[index + 1]];
    } else {
      return;
    }
    saveSchedules();
    renderSchedules();
    if (scheduleViewDialog.open) {
      if (schedules.some((item) => item.id === viewedScheduleId)) renderScheduleView(viewedScheduleId);
      else scheduleViewDialog.close();
    }
    refreshScheduleTargetControls();
  }

  function handleScheduleRowClick(event) {
    if (event.target.closest('button, input, label, .schedule-note-editor')) return;
    const row = event.target.closest('.schedule-song-row');
    const card = row && row.closest('.schedule-card');
    if (!row || !card) return;
    const schedule = schedules.find((item) => item.id === card.dataset.scheduleId);
    const entry = schedule && schedule.songs.find((item) => item.entryId === row.dataset.entryId);
    if (entry) openScheduledSong(schedule, entry);
  }

  async function openScheduledSong(schedule, entry, startImmediately = false) {
    activeWorshipKeyWatermarkEnabled = Boolean(schedule.keyWatermarkEnabled);
    activeWorshipKeyWatermarkSettings = preferredKeyWatermarkSettings || normalizeKeyWatermarkSettings(schedule.keyWatermarkSettings);
    let intro = schedule.sharedIntro || (Object.prototype.hasOwnProperty.call(scheduleIntros, schedule.id) ? scheduleIntros[schedule.id] : undefined);
    if (intro === undefined && startImmediately) {
      intro = null;
      callScheduleApi('getScheduleIntro', { scheduleId: schedule.id, uploaderId: preferredUserId }).then((result) => {
        const latestIntro = result.intro || null;
        scheduleIntros[schedule.id] = latestIntro;
        persistScheduleIntroCache();
        if (!scoreImageDialog.open || scoreImageReturnTarget !== 'schedule' || currentPreviewSong?.entryId !== entry.entryId) return;
        currentPreviewSongs.forEach((song) => { song.scheduleIntro = latestIntro; });
        activeScheduleIntro = latestIntro;
        scoreIntroBackButton.hidden = !latestIntro;
        if (latestIntro) {
          scoreIntroBackButton.textContent = 'Intro';
          scoreIntroBackButton.title = 'Kembali ke Intro';
          scoreIntroBackButton.setAttribute('aria-label', 'Kembali ke Intro');
        }
      }).catch((error) => console.warn('Intro jadwal tidak dapat dimuat:', error));
    } else if (intro === undefined) {
      try {
        const result = await callScheduleApi('getScheduleIntro', { scheduleId: schedule.id, uploaderId: preferredUserId });
        intro = result.intro || null;
        scheduleIntros[schedule.id] = intro;
        persistScheduleIntroCache();
      } catch (error) { console.warn('Intro jadwal tidak dapat dimuat:', error); }
    }
    const queue = schedule.songs.map((item) => ({ ...getEffectiveScheduledSong(item), preWorship: Boolean(item.preWorship), scheduleNote: normalizeScheduleNote(item.note), scheduleIntro: intro, scheduleKeyWatermark: Boolean(schedule.keyWatermarkEnabled), scheduleKeyWatermarkSettings: preferredKeyWatermarkSettings || normalizeKeyWatermarkSettings(schedule.keyWatermarkSettings) }));
    const index = schedule.songs.findIndex((item) => item.entryId === entry.entryId);
    if (index >= 0) {
      if (startImmediately) {
        const instrument = findDefaultScoreInstrument(queue[index]);
        if (instrument) {
          // Prepare the reader state without opening the lyric dialog, then
          // show the first score page directly in the full-screen viewer.
          openSong(queue[index], queue, index, false);
          introGeneralNavigationActive = true;
          introGeneralSongIndex = index;
          if (scheduleViewDialog.open) scheduleViewDialog.close();
          openFullScoreImage(instrument, 0, true, 'schedule');
        } else {
          openSong(queue[index], queue, index);
        }
      } else {
        openSong(queue[index], queue, index);
      }
    }
  }

  async function startWorship() {
    const schedule = schedules.find((item) => item.id === viewedScheduleId);
    const entry = schedule?.songs?.[0];
    if (!schedule || !entry) {
      document.getElementById('refresh-schedule-songs-status').textContent = 'Tambahkan lagu ke jadwal sebelum memulai ibadah.';
      return;
    }
    try {
      await openScheduledSong(schedule, entry, true);
    } catch (error) {
      console.error('Ibadah tidak dapat dimulai:', error);
      document.getElementById('refresh-schedule-songs-status').textContent = 'Tampilan ibadah gagal dibuka. Coba lagi.';
    }
  }

  function openScheduleSongEditor(scheduleId, entryId) {
    const schedule = schedules.find((item) => item.id === scheduleId);
    const entry = schedule && schedule.songs.find((item) => item.entryId === entryId);
    if (!entry) return;
    editingEntry = { scheduleId, entryId };
    const song = getEffectiveScheduledSong(entry);
    scheduleEditForm.elements.title.value = song.title || '';
    scheduleEditForm.elements.number.value = song.number || '';
    scheduleEditForm.elements.key.value = song.key || '';
    scheduleEditForm.elements.genre.value = song.genre || '';
    scheduleEditForm.elements.tempo.value = song.tempo || '';
    scheduleContentInput.value = htmlToEditableText(song.contentHtml || '');
    updateScheduleContentHighlight();
    scheduleEditDialog.showModal();
    scheduleEditForm.elements.title.focus();
  }

  function scheduleSectionLabel(line) {
    const trimmed = line.trim();
    const bracketed = trimmed.match(/^\[([^\]\n]{1,60})\]\s*:?[ \t]*$/) || trimmed.match(/^\{([^}\n]{1,60})\}\s*:?[ \t]*$/);
    if (bracketed) return bracketed[1].trim();
    const plain = trimmed.replace(/:$/, '').trim();
    return songSectionPattern.test(plain) ? plain.replace(/^\d+[.)]?\s*/, '') : '';
  }

  function updateScheduleContentHighlight() {
    const value = scheduleContentInput.value || '[Intro]\nG   D   Em\n\n[Bait 1]\nG       C\nLirik lagu\n\n[Reff]\nC   D   G';
    scheduleContentHighlight.classList.toggle('is-placeholder', !scheduleContentInput.value);
    scheduleContentHighlight.innerHTML = value.split('\n').map((line) => {
      return scheduleSectionLabel(line)
        ? `<span class="schedule-section-marker">${escapeText(line)}</span>`
        : escapeText(line);
    }).join('\n') + '\n';
    scheduleContentHighlight.style.transform = `translate(${-scheduleContentInput.scrollLeft}px, ${-scheduleContentInput.scrollTop}px)`;
  }

  function htmlToEditableText(html) {
    const parsed = new DOMParser().parseFromString(String(html || ''), 'text/html');
    const sections = [...parsed.querySelectorAll('.song-section')];
    if (!sections.length) return parsed.body.textContent || '';
    return sections.map((section) => {
      const heading = section.dataset.section || section.querySelector('h3')?.textContent || '';
      const body = section.querySelector('.song-section-body') || section;
      return `${heading ? `[${heading}]\n` : ''}${textWithBreaks(body)}`.trimEnd();
    }).join('\n\n');
  }

  function textWithBreaks(node) {
    if (node.nodeType === Node.TEXT_NODE) return node.nodeValue || '';
    if (node.nodeType !== Node.ELEMENT_NODE) return '';
    if (node.tagName === 'BR') return '\n';
    return [...node.childNodes].map(textWithBreaks).join('');
  }

  function editableTextToHtml(text) {
    const sections = [];
    let current = { label: 'Lagu', lines: [] };
    String(text || '').split('\n').forEach((line) => {
      const sectionLabel = scheduleSectionLabel(line);
      if (sectionLabel) {
        if (current.lines.length || current.label !== 'Lagu' || sections.length) sections.push(current);
        current = { label: sectionLabel, lines: [] };
      } else {
        current.lines.push(line);
      }
    });
    if (current.lines.length || !sections.length) sections.push(current);
    return `<div class="song-content">${sections.map((section) => {
      const label = escapeText(section.label);
      const body = escapeText(section.lines.join('\n'));
      return `<section class="song-section" data-section="${label}"><h3 class="song-section-title">${label}</h3><div class="song-section-body">${body}</div></section>`;
    }).join('')}</div>`;
  }

  function normalizeSongContentHtml(contentHtml) {
    const editableText = htmlToEditableText(contentHtml);
    return editableText.trim() ? editableTextToHtml(editableText) : '';
  }

  function saveScheduleSongEdit(event) {
    event.preventDefault();
    if (!scheduleEditForm.reportValidity() || !editingEntry) return;
    const schedule = schedules.find((item) => item.id === editingEntry.scheduleId);
    const entry = schedule && schedule.songs.find((item) => item.entryId === editingEntry.entryId);
    if (!entry) return;
    entry.overrides = {
      title: scheduleEditForm.elements.title.value.trim(),
      number: scheduleEditForm.elements.number.value.trim(),
      key: scheduleEditForm.elements.key.value.trim(),
      genre: scheduleEditForm.elements.genre.value.trim(),
      tempo: scheduleEditForm.elements.tempo.value.trim(),
      contentHtml: editableTextToHtml(scheduleContentInput.value)
    };
    const saved = saveSchedules();
    if (saved) trackSuccessfulAction('song_edit_success', {
      songTitle: entry.overrides.title || entry.title || '', songCategory: entry.category || '', songNumber: entry.overrides.number || entry.number || '',
      scheduleName: schedule.title || 'Jadwal tanpa nama'
    });
    renderSchedules();
    if (scheduleViewDialog.open) renderScheduleView(editingEntry.scheduleId);
    scheduleEditDialog.close();
    editingEntry = null;
  }

  function handleScheduleDragStart(event) {
    const handle = event.target.closest('.schedule-drag-handle');
    if (!handle) return;
    const row = handle.closest('.schedule-song-row');
    if (!row) return;
    event.preventDefault();
    draggedRow = row;
    dragPointerId = event.pointerId;
    row.classList.add('is-dragging');
    try { handle.setPointerCapture(event.pointerId); } catch (ignored) {}
  }

  function handleScheduleDragMove(event) {
    if (!draggedRow || event.pointerId !== dragPointerId) return;
    event.preventDefault();
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest('.schedule-song-row');
    if (!target || target === draggedRow || target.closest('.schedule-card') !== draggedRow.closest('.schedule-card')) return;
    const bounds = target.getBoundingClientRect();
    target.parentNode.insertBefore(draggedRow, event.clientY < bounds.top + bounds.height / 2 ? target : target.nextSibling);
  }

  function finishScheduleDrag(event) {
    if (!draggedRow || (event && event.pointerId !== dragPointerId)) return;
    const row = draggedRow;
    row.classList.remove('is-dragging');
    const card = row.closest('.schedule-card');
    const schedule = schedules.find((item) => item.id === card?.dataset.scheduleId);
    if (schedule) {
      const byId = new Map(schedule.songs.map((entry) => [entry.entryId, entry]));
      const ordered = [...card.querySelectorAll('.schedule-song-row')].map((item) => byId.get(item.dataset.entryId)).filter(Boolean);
      if (ordered.length === schedule.songs.length) schedule.songs = ordered;
      saveSchedules();
    }
    draggedRow = null;
    dragPointerId = null;
    renderSchedules();
    if (scheduleViewDialog.open) renderScheduleView(viewedScheduleId);
  }

  function handleSearchInput() {
    const query = normalizeSearch(search.value);
    if (selectNumberSortForSearch(query, collectionSortSelect)) collectionSort = 'number-asc';
    if (collectionSearchRenderTimer) window.clearTimeout(collectionSearchRenderTimer);
    collectionSearchRenderTimer = window.setTimeout(() => {
      collectionSearchRenderTimer = 0;
      renderList({ renderLocalSongs: false });
    }, 60);
  }
  function handleScheduleNoteInput(event) {
    const textarea = event.target.closest('textarea[data-note-entry-id]');
    if (!textarea) return;
    const words = textarea.value.trim().split(/\s+/).filter(Boolean);
    if (words.length > 20) {
      textarea.value = words.slice(0, 20).join(' ');
    }
    const count = textarea.closest('.schedule-note-editor')?.querySelector('.schedule-note-count');
    if (count) count.textContent = `${textarea.value.trim() ? textarea.value.trim().split(/\s+/).filter(Boolean).length : 0}/20 kata`;
  }

  function handleScheduleInput(event) {
    const input = event.target.closest('input[data-field]');
    const card = event.target.closest('.schedule-card');
    if (!input || !card) return;
    const schedule = schedules.find((item) => item.id === card.dataset.scheduleId);
    if (!schedule) return;
    schedule[input.dataset.field] = input.dataset.field === 'date'
      ? parseWorshipDate(input.value) || schedule.date
      : input.value;
    if (input.dataset.field === 'date') {
      const display = input.closest('.schedule-date-control')?.querySelector('.schedule-date-display');
      const parsedDate = parseWorshipDate(input.value);
      if (DATE_INPUT_TYPE === 'text') {
        input.setCustomValidity(input.value && !parsedDate ? 'Gunakan format DD/MM/YYYY, misalnya 24/10/2026.' : '');
        if (parsedDate) schedule.date = parsedDate;
      }
      if (display && DATE_INPUT_TYPE === 'date') display.textContent = formatWorshipDate(schedule.date) || 'Pilih tanggal';
    }
    // Keep typing local to the current input. Persist on `change` after the
    // user finishes editing so each keystroke does not serialize all schedules
    // and refresh related UI.
    if (input.dataset.field === 'title') return;
    if (input.dataset.field === 'date') return;
  }

  function compareSongs(a, b) {
    const categoryOrder = CATEGORIES.findIndex((entry) => entry.code === a.category) - CATEGORIES.findIndex((entry) => entry.code === b.category);
    if (categoryOrder) return categoryOrder;
    const numberOrder = String(a.number || '').localeCompare(String(b.number || ''), 'id', { numeric: true, sensitivity: 'base' });
    return numberOrder || String(a.title || '').localeCompare(String(b.title || ''), 'id', { sensitivity: 'base' });
  }

  function compareSongNumbers(a, b) {
    const aNumber = displaySongNumber(a.number);
    const bNumber = displaySongNumber(b.number);
    if (!aNumber && !bNumber) return displaySongTitle(a).localeCompare(displaySongTitle(b), 'id', { sensitivity: 'base' });
    if (!aNumber) return 1;
    if (!bNumber) return -1;
    return aNumber.localeCompare(bNumber, 'id', { numeric: true, sensitivity: 'base' })
      || displaySongTitle(a).localeCompare(displaySongTitle(b), 'id', { sensitivity: 'base' });
  }

  function compareSongTitles(a, b) {
    return displaySongTitle(a).localeCompare(displaySongTitle(b), 'id', { sensitivity: 'base', numeric: true })
      || compareSongNumbers(a, b);
  }

  function songInputTime(song) {
    const value = song.updatedAt || song.updated_at || song.localUpdatedAt || song.createdAt || song.created_at || song.storedAt || 0;
    const timestamp = typeof value === 'number' ? value : Date.parse(value);
    return Number.isFinite(timestamp) ? timestamp : 0;
  }

  function sortSongsForDisplay(list, mode) {
    const sorted = [...list];
    if (mode === 'title-asc') return sorted.sort(compareSongTitles);
    if (mode === 'title-desc') return sorted.sort((a, b) => compareSongTitles(b, a));
    if (mode === 'number-desc') return sorted.sort((a, b) => compareSongNumbers(b, a));
    if (mode === 'last-update') return sorted.sort((a, b) => songInputTime(b) - songInputTime(a) || compareSongNumbers(a, b));
    return sorted.sort(compareSongNumbers);
  }

  function buildFilters() {
    filters.replaceChildren();
    if (collectionCategoryFilter) collectionCategoryFilter.value = activeCategory;
    CATEGORIES.forEach(({ code, label }) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'category-chip';
      button.textContent = label;
      button.setAttribute('aria-pressed', String(activeCategory === code));
      button.addEventListener('click', () => {
        activeCategory = code;
        buildFilters();
        renderList();
      });
      filters.append(button);
    });
    buildTagFilters();
  }

  function buildTagFilters() {
    if (!tagFilters) return;
    tagFilters.replaceChildren();
    const tags = visibleSongTags.filter((tag) => tag && tag.tampil === true);
    tagFilters.hidden = !tags.length;
    const availableTagIds = new Set(tags.map((tag) => String(tag.tag_id)));
    activeTagFilters.forEach((id) => { if (!availableTagIds.has(id)) activeTagFilters.delete(id); });
    try { localStorage.setItem(ACTIVE_TAG_FILTERS_KEY, JSON.stringify([...activeTagFilters])); } catch (ignored) {}
    tags.forEach((tag) => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'category-chip song-tag-filter-chip';
      const tagId = String(tag.tag_id);
      button.setAttribute('aria-pressed', String(activeTagFilters.has(tagId)));
      const icon = document.createElement('span'); icon.className = 'song-tag-filter-icon'; icon.setAttribute('aria-hidden', 'true');
      icon.innerHTML = '<svg viewBox="0 0 16 16"><path d="M2.2 8.2 8 2.4h5.6V8l-5.8 5.8a1.3 1.3 0 0 1-1.8 0L2.2 10a1.3 1.3 0 0 1 0-1.8Z"/><circle cx="11" cy="5" r=".8"/></svg>';
      button.append(icon, document.createTextNode(tag.tag_name));
      button.addEventListener('click', () => {
        if (activeTagFilters.has(tagId)) activeTagFilters.delete(tagId);
        else activeTagFilters.add(tagId);
        try { localStorage.setItem(ACTIVE_TAG_FILTERS_KEY, JSON.stringify([...activeTagFilters])); } catch (ignored) {}
        songList.scrollTop = 0;
        collectionWindowStart = -1;
        collectionWindowEnd = -1;
        buildTagFilters(); renderList();
      });
      tagFilters.append(button);
    });
  }

  function loadVisibleSongTags(forceRefresh = false) {
    if (!forceRefresh) {
      try {
        const cachedText = localStorage.getItem(VISIBLE_SONG_TAGS_CACHE_KEY);
        if (cachedText !== null) {
          const cachedTags = JSON.parse(cachedText);
          if (Array.isArray(cachedTags)) {
            visibleSongTags = cachedTags;
            buildTagFilters();
            renderList();
            return;
          }
        }
      } catch (ignored) {}
    }
    const callbackName = `cb_${Date.now()}_${++callbackCounter}`;
    const script = document.createElement('script');
    let settled = false;
    const timeout = window.setTimeout(() => finish(new Error('Waktu memuat tag habis.')), 12000);
    function finish(error, result) {
      if (settled) return;
      settled = true; window.clearTimeout(timeout); delete window.SongBookCallbacks[callbackName]; script.remove();
      if (error || !result || !result.ok) return;
      const latest = (Array.isArray(result.tags) ? result.tags : []).filter((tag) => tag && tag.tampil === true);
      let changed = true;
      try { changed = JSON.stringify(visibleSongTags) !== JSON.stringify(latest); } catch (ignored) {}
      let hasLocalCache = false;
      try { hasLocalCache = localStorage.getItem(VISIBLE_SONG_TAGS_CACHE_KEY) !== null; } catch (ignored) {}
      if (changed || !hasLocalCache) {
        visibleSongTags = latest;
        try { localStorage.setItem(VISIBLE_SONG_TAGS_CACHE_KEY, JSON.stringify(latest)); } catch (ignored) {}
        buildTagFilters(); renderList();
      }
    }
    window.SongBookCallbacks = window.SongBookCallbacks || {};
    window.SongBookCallbacks[callbackName] = (result) => finish(null, result);
    script.onerror = () => finish(new Error('Tidak dapat memuat tag.'));
    const url = new URL(API_URL); url.searchParams.set('action', 'tags'); url.searchParams.set('callback', `SongBookCallbacks.${callbackName}`); url.searchParams.set('_tags', String(Date.now()));
    script.src = url.toString(); document.head.append(script);
  }

  function activeSidebarView() {
    return document.querySelector('.sidebar-nav-item.is-active')?.dataset.appView || '';
  }

  function isSidebarViewActive(view) {
    return activeSidebarView() === view;
  }

  function createCollectionCard(song) {
    const card = document.createElement('article');
    card.className = 'song-card';
    const songIndex = songIndexMarkup(song);
    const songMeta = songListMetaMarkup(song);
    const openButton = document.createElement('button');
    openButton.type = 'button';
    openButton.className = 'song-card-main';
    openButton.dataset.openCollectionSong = String(song.id);
    const referenceCount = songReferenceCount(song);
    openButton.setAttribute('aria-label', `Buka ${song.category} ${displaySongNumber(song.number)}, ${song.title}${referenceCount ? `, ${referenceCount} referensi` : ''}`);
    openButton.innerHTML = `${songIndex}<span class="song-details"><span class="song-title">${escapeText(displaySongTitle(song))}</span><span class="song-subtitle">${songMeta}</span></span><span class="song-open" aria-hidden="true">&#8250;</span>`;
    card.append(openButton);
    const quickActions = document.createElement('span');
    quickActions.className = 'song-card-quick-actions';
    const addButton = document.createElement('button');
    addButton.type = 'button';
    addButton.className = 'add-to-schedule';
    addButton.dataset.addSong = song.id;
    addButton.setAttribute('aria-label', `Tambahkan ${song.title} ke jadwal terpilih`);
    addButton.title = 'Add to Jadwal';
    addButton.textContent = 'Add to Jadwal';
    addButton.hidden = !(schedules.length && activeScheduleId && !schedulesDisabled);
    quickActions.append(addButton);
    const saveLocalButton = document.createElement('button');
    saveLocalButton.type = 'button';
    saveLocalButton.className = 'add-to-my-songs';
    saveLocalButton.dataset.saveSongToMySongs = song.id;
    saveLocalButton.textContent = 'Add to Laguku';
    saveLocalButton.setAttribute('aria-label', `Add ${song.category} ${displaySongNumber(song.number)} ${song.title} to Laguku`);
    saveLocalButton.title = 'Simpan salinan lagu ini ke Laguku di perangkat';
    quickActions.append(saveLocalButton);
    card.append(quickActions);
    return card;
  }

  function updateCollectionCardVisibility() {
    const query = normalizeSearch(search.value);
    let visibleCount = 0;
    const visibleRecords = [];
    collectionCardRecords.forEach((record) => {
      const visible = matchesSongCategoryFilter(record.song, activeCategory)
        && (!activeTagFilters.size || visibleSongTags.some((tag) => activeTagFilters.has(String(tag.tag_id)) && (tag.list_lagu || []).some((id) => String(id) === String(record.song.id))))
        && (!query || searchTextMatches(getCollectionSearchText(record.song), query));
      if (visible) {
        visibleCount += 1;
        visibleRecords.push(record);
      }
    });
    collectionVisibleRecords = visibleRecords;
    if (!songs.length) {
      setStatus('Belum ada lagu di database. Tambahkan lagu melalui Song Manager.');
    } else if (!visibleCount) {
      setStatus('Tidak ada lagu yang cocok. Coba kata kunci atau kategori lain.');
    } else {
      setStatus('');
    }
    if (collectionVirtualMode) updateCollectionVirtualWindow(true);
    return visibleCount;
  }

  function updateCollectionVirtualWindow(force = false) {
    if (!collectionVirtualMode) return;
    const estimatedRowHeight = window.matchMedia('(max-width: 600px)').matches ? 80 : 90;
    const total = collectionVisibleRecords.length;
    const prefixHeights = new Array(total + 1);
    prefixHeights[0] = 0;
    for (let index = 0; index < total; index += 1) {
      prefixHeights[index + 1] = prefixHeights[index] + (collectionVisibleRecords[index].height || estimatedRowHeight);
    }
    const totalHeight = prefixHeights[total];
    const viewportHeight = songList.clientHeight || estimatedRowHeight * 8;
    // Estimated virtual heights can temporarily be shorter than the real list
    // on mobile. Never clamp scrollTop from that estimate or a touch scroll can
    // be forced back to zero before the visible rows finish measuring.
    const scrollTop = Math.max(0, songList.scrollTop);
    const overscan = 8;
    let low = 0; let high = total;
    while (low < high) {
      const middle = Math.floor((low + high) / 2);
      if (prefixHeights[middle + 1] <= scrollTop) low = middle + 1;
      else high = middle;
    }
    const anchorIndex = low;
    const start = Math.max(0, anchorIndex - overscan);
    const viewportEnd = scrollTop + viewportHeight;
    low = anchorIndex; high = total;
    while (low < high) {
      const middle = Math.floor((low + high) / 2);
      if (prefixHeights[middle] < viewportEnd) low = middle + 1;
      else high = middle;
    }
    const end = Math.min(total, low + overscan);
    if (!force && start === collectionWindowStart && end === collectionWindowEnd && total === collectionWindowVisibleCount) return;

    if (!collectionTopSpacer) {
      collectionTopSpacer = document.createElement('div');
      collectionTopSpacer.className = 'collection-virtual-spacer';
      collectionTopSpacer.setAttribute('aria-hidden', 'true');
    }
    if (!collectionBottomSpacer) {
      collectionBottomSpacer = document.createElement('div');
      collectionBottomSpacer.className = 'collection-virtual-spacer';
      collectionBottomSpacer.setAttribute('aria-hidden', 'true');
    }
    const fragment = document.createDocumentFragment();
    if (start > 0) {
      collectionTopSpacer.style.height = `${prefixHeights[start]}px`;
      fragment.append(collectionTopSpacer);
    }
    for (let index = start; index < end; index += 1) {
      const record = collectionVisibleRecords[index];
      if (!record.card) record.card = createCollectionCard(record.song);
      record.card.classList.toggle('is-zebra', index % 2 === 1);
      fragment.append(record.card);
    }
    if (end < total) {
      collectionBottomSpacer.style.height = `${totalHeight - prefixHeights[end]}px`;
      fragment.append(collectionBottomSpacer);
    }
    songList.replaceChildren(fragment);
    collectionWindowStart = start;
    collectionWindowEnd = end;
    collectionWindowVisibleCount = total;
    let heightsChanged = false;
    for (let index = start; index < end; index += 1) {
      const record = collectionVisibleRecords[index];
      if (!record.card) continue;
      const measuredHeight = record.card.getBoundingClientRect().height;
      if (!measuredHeight || Math.abs((record.height || estimatedRowHeight) - measuredHeight) < 1) continue;
      record.height = measuredHeight;
      heightsChanged = true;
    }
    if (heightsChanged) {
      let measuredTopHeight = 0;
      for (let index = 0; index < start; index += 1) {
        measuredTopHeight += collectionVisibleRecords[index].height || estimatedRowHeight;
      }
      let measuredBottomHeight = 0;
      for (let index = end; index < total; index += 1) {
        measuredBottomHeight += collectionVisibleRecords[index].height || estimatedRowHeight;
      }
      if (start > 0) collectionTopSpacer.style.height = `${measuredTopHeight}px`;
      if (end < total) collectionBottomSpacer.style.height = `${measuredBottomHeight}px`;
    }
  }

  function renderList(options = {}) {
    const renderLocalSongs = options.renderLocalSongs !== false;
    if (!isSidebarViewActive('collection') && !options.allowInactive) {
      return;
    }
    updateActiveScheduleInfo();
    if (renderLocalSongs) {
      if (isSidebarViewActive('my-songs')) window.requestAnimationFrame(() => renderMySongs());
    }

    const needsSourceRebuild = collectionCardSource !== songs
      || collectionCardRecords.length !== songs.length;
    if (!needsSourceRebuild && collectionCardSort !== collectionSort) {
      const recordsBySong = new Map(collectionCardRecords.map((record) => [record.song, record]));
      const sortedRecords = sortSongsForDisplay(songs, collectionSort)
        .map((song) => recordsBySong.get(song) || { song, card: null });
      collectionCardRecords = sortedRecords;
      collectionCardSort = collectionSort;
      updateCollectionCardVisibility();
      return;
    }
    if (!needsSourceRebuild) {
      updateCollectionCardVisibility();
      return;
    }

    collectionCardSource = songs;
    collectionCardSort = collectionSort;
    collectionCardRecords = sortSongsForDisplay(songs, collectionSort)
      .map((song) => ({ song, card: null }));
    collectionVisibleRecords = [];
    collectionVirtualMode = true;
    collectionWindowStart = -1;
    collectionWindowEnd = -1;
    collectionWindowVisibleCount = -1;
    updateCollectionCardVisibility();
  }

  function renderMySongs() {
    updateActiveScheduleInfo();
    const query = normalizeSearch(mySongsSearch.value);
    const selectedCategory = mySongsCategoryFilter.value || 'ALL';
    const visibleSongs = mySongs.filter((song) => matchesSongCategoryFilter(song, selectedCategory)
      && searchTextMatches(getMySongSearchText(song), query));
    const visible = sortSongsForDisplay(visibleSongs, mySongsSort);
    mySongsCount.textContent = String(mySongs.length);
    mySongsList.classList.toggle('is-upload-request-mode', isMySongUploadMode);
    mySongsList.replaceChildren();
    if (!mySongs.length) {
      mySongsStatus.textContent = 'Belum ada lagu lokal. Tekan “Lagu baru” untuk menambahkan.';
      return;
    }
    if (!visible.length) {
      mySongsStatus.textContent = 'Tidak ada lagu yang cocok dengan pencarian.';
      return;
    }
    mySongsStatus.textContent = '';
    const generation = ++mySongsRenderGeneration;
    const appendChunk = (start) => {
      if (generation !== mySongsRenderGeneration) return;
      const fragment = document.createDocumentFragment();
      const end = Math.min(visible.length, start + 40);
      for (let index = start; index < end; index += 1) {
        const song = visible[index];
        const card = document.createElement('article');
        card.className = 'song-card';
        card.classList.toggle('is-zebra', index % 2 === 1);
        const songMeta = songListMetaMarkup(song);
        if (isMySongUploadMode) {
          const choice = document.createElement('label');
          choice.className = 'my-song-upload-choice';
          choice.innerHTML = `<input type="checkbox" data-upload-song-id="${escapeText(song.id)}" ${selectedMySongUploadIds.has(song.id) ? 'checked' : ''}>${songIndexMarkup(song)}<span class="song-details"><span class="song-title">${escapeText(displaySongTitle(song))}</span><span class="song-subtitle">${songMeta}</span></span>`;
          card.append(choice);
          fragment.append(card);
          continue;
        }
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'song-card-main';
        const referenceCount = songReferenceCount(song);
        button.setAttribute('aria-label', `Buka ${song.category} ${displaySongNumber(song.number)}, ${song.title}${referenceCount ? `, ${referenceCount} referensi` : ''}`);
        button.innerHTML = `${songIndexMarkup(song)}<span class="song-details"><span class="song-title">${escapeText(displaySongTitle(song))}</span><span class="song-subtitle">${songMeta}</span></span><span class="song-open" aria-hidden="true">&#8250;</span>`;
        button.addEventListener('click', () => openSongFromList(song, visible, index));
        card.append(button);
        const actions = document.createElement('span');
        actions.className = 'my-song-list-actions';
        actions.innerHTML = `<button class="add-to-schedule my-song-add-action" type="button" data-my-song-action="add" data-song-id="${escapeText(song.id)}" aria-label="Tambahkan ${escapeText(song.title)} ke jadwal aktif" title="Tambahkan ke jadwal aktif" ${activeScheduleId ? '' : 'disabled'}>Add to Jadwal</button><span class="my-song-edit-actions"><button type="button" data-my-song-action="edit" data-song-id="${escapeText(song.id)}" aria-label="Edit ${escapeText(song.title)}" title="Edit">&#9998;</button><button type="button" data-my-song-action="delete" data-song-id="${escapeText(song.id)}" aria-label="Hapus ${escapeText(song.title)}" title="Hapus"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 7h16M10 11v6m4-6v6M5 7l1 14h12l1-14M9 7V4h6v3"/></svg></button></span>`;
        card.append(actions);
        fragment.append(card);
      }
      mySongsList.append(fragment);
      if (end < visible.length) window.requestAnimationFrame(() => appendChunk(end));
    };
    appendChunk(0);
  }

  function handleMySongsSearchInput() {
    const query = normalizeSearch(mySongsSearch.value);
    if (selectNumberSortForSearch(query, mySongsSortSelect)) mySongsSort = 'number-asc';
    renderMySongs();
  }
  mySongsSearch.addEventListener('input', handleMySongsSearchInput);
  mySongsCategoryFilter.addEventListener('change', () => {
    mySongsCategoryChips.querySelectorAll('[data-my-songs-category]').forEach((item) => {
      const selected = item.dataset.mySongsCategory === mySongsCategoryFilter.value;
      item.classList.toggle('is-selected', selected);
      item.setAttribute('aria-pressed', String(selected));
    });
    renderMySongs();
  });
  mySongsSortSelect.addEventListener('change', () => {
    mySongsSort = mySongsSortSelect.value || 'title-asc';
    renderMySongs();
  });
  collectionCategoryFilter.addEventListener('change', () => {
    activeCategory = collectionCategoryFilter.value || 'ALL';
    buildFilters();
    renderList();
  });
  collectionSortSelect.addEventListener('change', () => {
    collectionSort = collectionSortSelect.value || 'title-asc';
    renderList();
  });
  [collectionActiveSchedule, mySongsActiveSchedule].filter(Boolean).forEach((container) => {
    container.addEventListener('click', openActiveScheduleFromInfo);
    container.addEventListener('keydown', openActiveScheduleFromInfo);
  });
  mySongsCategoryChips.addEventListener('click', (event) => {
    const chip = event.target.closest('[data-my-songs-category]');
    if (!chip) return;
    mySongsCategoryFilter.value = chip.dataset.mySongsCategory;
    mySongsCategoryChips.querySelectorAll('[data-my-songs-category]').forEach((item) => {
      const selected = item === chip;
      item.classList.toggle('is-selected', selected);
      item.setAttribute('aria-pressed', String(selected));
    });
    renderMySongs();
  });
  mySongsList.addEventListener('change', (event) => {
    const checkbox = event.target.closest('input[data-upload-song-id]');
    if (!checkbox) return;
    if (checkbox.checked) selectedMySongUploadIds.add(checkbox.dataset.uploadSongId);
    else selectedMySongUploadIds.delete(checkbox.dataset.uploadSongId);
    mySongsStatus.textContent = `${selectedMySongUploadIds.size} lagu dipilih.`;
  });

  function setMySongUploadMode(enabled) {
    isMySongUploadMode = enabled;
    selectedMySongUploadIds.clear();
    const uploadMarkup = enabled
      ? '<span class="upload-button-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12a7 7 0 1 0 2-5M5 5v5h5"/></svg></span><span>Request</span>'
      : '<span class="upload-button-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 16V4m0 0L7 9m5-5 5 5M5 14v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4"/></svg></span><span>Upload ke koleksi lagu</span>';
    document.querySelectorAll('[data-header-action="upload-my-songs"], #upload-my-songs').forEach((button) => { button.innerHTML = uploadMarkup; });
    cancelMySongUploadButton.hidden = !enabled;
    const songActionsBar = document.querySelector('[data-song-actions-bar]');
    if (songActionsBar) songActionsBar.classList.toggle('is-uploading', enabled);
    document.querySelectorAll('[data-header-action="cancel-my-song-upload"]').forEach((button) => { button.hidden = !enabled; });
    document.querySelectorAll('[data-header-action="add-my-song"], #add-my-song').forEach((button) => {
      button.hidden = enabled;
    });
    document.querySelectorAll('.my-songs-heading-actions').forEach((actions) => actions.classList.toggle('is-uploading', enabled));
    if (typeof updateHeaderActions === 'function') {
      updateHeaderActions(document.querySelector('.sidebar-nav-item.is-active')?.dataset.appView || 'my-songs');
    }
    renderMySongs();
    if (enabled) mySongsStatus.textContent = 'Pilih lagu yang ingin diunggah ke Koleksi Lagu.';
  }

  async function buildDatabaseSongPayload(song) {
    const instruments = {};
    for (const [instrument, files] of Object.entries(song.images || {})) {
      const uploadFiles = [];
      for (const file of (Array.isArray(files) ? files : [])) {
        const dataUrl = typeof file === 'string' ? file : String(file?.url || file?.dataUrl || file?.data || '');
        const match = dataUrl.match(/^data:([^;,]+)?;base64,([\s\S]+)$/i);
        if (!match) throw new Error(`Gambar “${file?.name || instrument}” tidak memiliki data lokal yang bisa diunggah.`);
        uploadFiles.push({
          originalName: String(file?.name || `${song.title || 'Lagu'}_${instrument}.jpg`).split(/[\\/]/).pop(),
          mimeType: file?.mimeType || match[1] || 'image/jpeg',
          base64: match[2]
        });
      }
      if (uploadFiles.length) instruments[instrument] = uploadFiles;
    }
    const references = [];
    for (const reference of (Array.isArray(song.references) ? song.references : [])) {
      if (reference.type !== 'file') {
        references.push({ name: reference.name, type: 'link', url: reference.url });
        continue;
      }
      const dataUrl = String(reference.dataUrl || reference.data || (typeof reference.url === 'string' && reference.url.startsWith('data:') ? reference.url : ''));
      const match = dataUrl.match(/^data:([^;,]+)?;base64,([\s\S]+)$/i);
      if (match) {
        references.push({
          name: reference.name,
          type: 'file',
          file: {
            originalName: String(reference.fileName || reference.name || 'Referensi').split(/[\\/]/).pop(),
            mimeType: reference.mimeType || match[1] || 'application/octet-stream',
            base64: match[2]
          }
        });
      } else if (reference.id) {
        references.push({ ...reference, type: 'file' });
      } else {
        throw new Error(`File referensi “${reference.name || 'Referensi'}” tidak memiliki data lokal untuk diunggah.`);
      }
    }
    if (song.referenceUrl && !references.some((reference) => reference.url === song.referenceUrl)) references.push({ name: 'YouTube', type: 'link', url: song.referenceUrl });
    const referenceUrl = references.find((reference) => reference.type === 'link' && isSupportedYouTubeReference(reference.url))?.url || song.referenceUrl || '';
    return {
      category: song.category,
      number: song.number,
      title: song.title,
      key: song.key || '',
      genre: song.genre || '',
      songCreator: song.songCreator || '',
      dateCreate: song.dateCreate || '',
      tempo: song.tempo || '',
      referenceUrl,
      references,
      contentHtml: song.contentHtml || '',
      instrumentNames: Object.keys(song.images || {}),
      instrumentRenames: [],
      instruments
    };
  }

  async function uploadSelectedMySongs(accessCode) {
    const progressDialog = document.getElementById('my-song-upload-progress-dialog');
    const progressStatus = document.getElementById('my-song-upload-progress-status');
    const selected = mySongs.filter((song) => selectedMySongUploadIds.has(song.id));
    if (!selected.length) {
      mySongsStatus.textContent = 'Pilih minimal satu lagu untuk diunggah.';
      return;
    }
    const uploaderName = readProfileUserName();
    if (!uploaderName) {
      mySongsStatus.textContent = 'Simpan nama pengguna di Profil sebelum mengirim lagu.';
      instrumentProfileButton.click();
      return;
    }
    uploadMySongsButton.disabled = true;
    cancelMySongUploadButton.disabled = true;
    progressStatus.textContent = `Menyiapkan ${selected.length} lagu untuk dikirim…`;
    const preventProgressDismiss = (event) => event.preventDefault();
    progressDialog.addEventListener('cancel', preventProgressDismiss);
    progressDialog.showModal();
    try {
      const songs = await Promise.all(selected.map(buildDatabaseSongPayload));
      mySongsStatus.textContent = `Mengirim ${songs.length} lagu sementara…`;
      progressStatus.textContent = `Mengirim ${songs.length} lagu ke koleksi…`;
      const result = await postScheduleApi('submitTemporarySongs', { code: accessCode, uploaderName, songs }, 120000);
      progressDialog.close();
      selected.forEach((song) => selectedMySongUploadIds.delete(song.id));
      setMySongUploadMode(false);
      mySongsStatus.textContent = `${result.count || songs.length} lagu berhasil dikirim oleh ${uploaderName} ke New Song Temporary.`;
      const successList = document.getElementById('my-song-upload-success-list');
      successList.replaceChildren();
      selected.forEach((song) => {
        const item = document.createElement('li');
        item.textContent = `${[song.category, displaySongNumber(song.number), song.title].filter(Boolean).join(' ')} berhasil dikirim.`;
        successList.append(item);
      });
      document.getElementById('my-song-upload-success-dialog').showModal();
    } catch (error) {
      progressDialog.close();
      renderMySongs();
      mySongsStatus.textContent = `Request gagal: ${error.message || 'Terjadi kesalahan.'}`;
    } finally {
      progressDialog.removeEventListener('cancel', preventProgressDismiss);
      uploadMySongsButton.disabled = false;
      cancelMySongUploadButton.disabled = false;
    }
  }

  uploadMySongsButton.addEventListener('click', () => {
    if (!isMySongUploadMode) setMySongUploadMode(true);
    else if (!selectedMySongUploadIds.size) mySongsStatus.textContent = 'Pilih minimal satu lagu untuk diunggah.';
    else {
      document.getElementById('my-song-upload-access-status').textContent = '';
      mySongUploadAccessCode.value = '';
      mySongUploadAccessDialog.showModal();
      mySongUploadAccessCode.focus();
    }
  });
  cancelMySongUploadButton.addEventListener('click', () => setMySongUploadMode(false));
  document.getElementById('close-my-song-upload-access').addEventListener('click', () => mySongUploadAccessDialog.close());
  document.getElementById('close-my-song-upload-success').addEventListener('click', () => document.getElementById('my-song-upload-success-dialog').close());
  document.getElementById('dismiss-my-song-upload-success').addEventListener('click', () => document.getElementById('my-song-upload-success-dialog').close());
  mySongUploadAccessCode.addEventListener('input', (event) => {
    event.target.value = event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3);
  });
  mySongUploadAccessForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!/^(?=.*[A-Z])(?=.*[0-9])[A-Z0-9]{3}$/.test(mySongUploadAccessCode.value)) {
      document.getElementById('my-song-upload-access-status').textContent = 'Kode harus terdiri dari 3 karakter dan memuat huruf serta angka.';
      mySongUploadAccessCode.focus();
      return;
    }
    const code = mySongUploadAccessCode.value;
    mySongUploadAccessDialog.close();
    uploadSelectedMySongs(code);
  });

  function openMySongDatabase() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(MY_SONG_DB, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(MY_SONG_STORE, { keyPath: 'id' });
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Penyimpanan lokal tidak dapat dibuka.'));
    });
  }

  async function addSongToMySongs(sourceSong, sourceId = sourceSong.id) {
    const sourceKey = String(sourceId || sourceSong.id || '');
    const existing = mySongs.find((song) => String(song.id) === sourceKey || String(song.sourceSongId || '') === sourceKey);
    if (existing) {
      const message = `${existing.title} sudah ada di Laguku.`;
      mySongsStatus.textContent = message;
      setStatus(message);
      showAppToast(`"${existing.title}" sudah ada di Laguku (Lokal).`);
      return;
    }
    const now = Date.now();
    const localSong = {
      id: `local_${now}_${Math.random().toString(36).slice(2, 8)}`,
      sourceSongId: sourceKey,
      category: sourceSong.category || '',
      number: sourceSong.number || '',
      title: sourceSong.title || '',
      key: sourceSong.key || '',
      genre: sourceSong.genre || '',
      songCreator: sourceSong.songCreator || '',
      dateCreate: sourceSong.dateCreate || '',
      tempo: sourceSong.tempo || '',
      referenceUrl: sourceSong.referenceUrl || '',
      references: Array.isArray(sourceSong.references) ? JSON.parse(JSON.stringify(sourceSong.references)) : [],
      contentHtml: normalizeSongContentHtml(sourceSong.contentHtml),
      images: sourceSong.images && typeof sourceSong.images === 'object' ? JSON.parse(JSON.stringify(sourceSong.images)) : {},
      createdAt: now,
      storedAt: now,
      localUpdatedAt: now
    };
    try {
      const db = await openMySongDatabase();
      await new Promise((resolve, reject) => {
        const request = db.transaction(MY_SONG_STORE, 'readwrite').objectStore(MY_SONG_STORE).put(localSong);
        request.onsuccess = resolve;
        request.onerror = () => reject(request.error || new Error('Penyimpanan gagal.'));
      });
      db.close();
      mySongs.unshift(localSong);
      renderMySongs();
      if (offlineAppEnabled) void updateOfflineStorageUsage();
      const message = `${[localSong.category, displaySongNumber(localSong.number), localSong.title].filter(Boolean).join(' ')} berhasil ditambahkan ke Laguku.`;
      mySongsStatus.textContent = message;
      setStatus(message);
      showAppToast(`"${localSong.title}" ditambahkan ke Laguku (Lokal).`);
    } catch (error) {
      const message = `Gagal menyimpan lagu ke Laguku: ${error.message || 'Penyimpanan lokal tidak tersedia.'}`;
      mySongsStatus.textContent = message;
      setStatus(message);
    }
  }

  async function loadMySongs() {
    try {
      const db = await openMySongDatabase();
      const records = [];
      let lowerKey;
      while (true) {
        const batch = await new Promise((resolve, reject) => {
          const store = db.transaction(MY_SONG_STORE, 'readonly').objectStore(MY_SONG_STORE);
          const request = lowerKey === undefined
            ? store.getAll(undefined, 8)
            : store.getAll(IDBKeyRange.lowerBound(lowerKey, true), 8);
          request.onsuccess = () => resolve(request.result || []);
          request.onerror = () => reject(request.error);
        });
        if (!batch.length) break;
        records.push(...batch);
        lowerKey = batch[batch.length - 1].id;
        if (batch.length < 8) break;
        await new Promise((resolve) => window.setTimeout(resolve, 0));
      }
      db.close();
      mySongs = records.sort(compareSongs);
      mySongsLoaded = true;
      renderMySongs();
      if (offlineAppEnabled) void updateOfflineStorageUsage();
      if (offlineAppEnabled) window.setTimeout(() => {
        if (!offlineAppEnabled) return;
        void reconcileOfflineImageCache().finally(() => downloadAllOfflineImages());
      }, 900);
    } catch (error) {
      mySongsStatus.textContent = 'Penyimpanan lagu lokal tidak tersedia di browser ini.';
      console.warn('Daftar Laguku tidak dapat dimuat:', error);
    }
  }

  function addMySongInstrument(instrumentName = 'Partitur') {
    const row = document.createElement('div');
    row.className = 'my-song-instrument-row';
    row.innerHTML = '<label class="schedule-field">INSTRUMEN<span class="my-song-instrument-select-row"><select class="my-song-instrument-name"><option value="Partitur">Partitur</option><option value="Others">Others</option></select><button class="schedule-refresh-songs my-song-refresh-instruments" type="button" aria-label="Perbarui daftar instrumen" title="Perbarui daftar instrumen"><span aria-hidden="true">&#8635;</span></button></span><input class="my-song-other-instrument" placeholder="Ketik nama instrumen" aria-label="Nama instrumen lainnya" hidden></label><label class="schedule-field">GAMBAR PARTITUR<span class="my-song-existing-score-files"></span><span class="my-song-score-inputs"></span></label><button class="my-song-remove-instrument" type="button" aria-label="Hapus instrumen"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 7h16M10 11v6m4-6v6M5 7l1 14h12l1-14M9 7V4h6v3"/></svg></button>';
    const select = row.querySelector('.my-song-instrument-name');
    const otherInput = row.querySelector('.my-song-other-instrument');
    populateMySongInstrumentSelect(select, otherInput, instrumentName);
    select.addEventListener('change', (event) => {
      otherInput.hidden = event.target.value !== 'Others';
      otherInput.required = event.target.value === 'Others';
      if (event.target.value === 'Others') otherInput.focus();
    });
    row.querySelector('.my-song-refresh-instruments').addEventListener('click', (event) => loadMySongInstrumentOptions(event.currentTarget));
    row.querySelector('.my-song-remove-instrument').addEventListener('click', () => row.remove());
    mySongInstrumentList.append(row);
    appendMySongScoreInput(row);
  }

  function addMySongReference(reference = {}) {
    const row = mySongReferenceTemplate.content.firstElementChild.cloneNode(true);
    const id = `my-song-reference-${++mySongReferenceRowCounter}`;
    const linkRadio = row.querySelector('.reference-type-link');
    const fileRadio = row.querySelector('.reference-type-file');
    linkRadio.name = fileRadio.name = id;
    const isFile = reference.type === 'file';
    linkRadio.checked = !isFile;
    fileRadio.checked = isFile;
    row.querySelector('.reference-name').value = reference.name || '';
    row.querySelector('.reference-url').value = reference.type === 'link' ? (reference.url || '') : '';
    row.dataset.existingReference = JSON.stringify(isFile ? reference : null);
    const linkField = row.querySelector('.reference-link-field');
    const fileField = row.querySelector('.reference-file-field');
    const fileName = row.querySelector('.reference-file-name');
    const previewButton = row.querySelector('.reference-file-preview');
    const oldFile = isFile ? reference : null;
    if (oldFile) {
      fileName.textContent = oldFile.fileName || oldFile.originalName || oldFile.name || 'File tersimpan';
      previewButton.hidden = !Boolean(oldFile.dataUrl || oldFile.url || oldFile.data);
    }
    const updateType = () => {
      linkField.hidden = !linkRadio.checked;
      fileField.hidden = !fileRadio.checked;
    };
    const nameInput = row.querySelector('.reference-name');
    const ensureNextRow = () => {
      if (nameInput.value.trim() && row === mySongReferenceList.lastElementChild) addMySongReference();
    };
    nameInput.addEventListener('input', () => { updateType(); ensureNextRow(); });
    row.querySelector('.reference-url').addEventListener('change', ensureNextRow);
    linkRadio.addEventListener('change', updateType);
    fileRadio.addEventListener('change', updateType);
    row.querySelector('.reference-file').addEventListener('change', (event) => {
      const file = event.currentTarget.files?.[0];
      if (!file) return;
      row.dataset.existingReference = 'null';
      fileName.textContent = file.name;
      previewButton.hidden = false;
      previewButton.dataset.previewUrl = URL.createObjectURL(file);
      previewButton.dataset.previewMime = file.type || '';
      previewButton.dataset.previewName = file.name;
      ensureNextRow();
    });
    row.querySelector('.remove-reference').addEventListener('click', () => row.remove());
    mySongReferenceList.append(row);
    updateType();
    return row;
  }

  function populateMySongReferences(references, legacyUrl = '') {
    mySongReferenceList.replaceChildren();
    const entries = Array.isArray(references) ? references : [];
    if (entries.length) entries.forEach((reference) => addMySongReference(reference));
    if (legacyUrl && !entries.some((reference) => reference?.url === legacyUrl)) addMySongReference({ name: 'YouTube', type: 'link', url: legacyUrl });
  }

  function isSupportedReferenceFile(file) {
    return Boolean(file && ((file.type || '').startsWith('audio/') || (file.type || '').startsWith('video/') || /\.(mp3|wav|m4a|aac|flac|ogg|oga|opus|wma|mp4|m4v|mov|webm|ogv|avi)$/i.test(file.name || '')));
  }

  async function collectMySongReferences() {
    const references = [];
    for (const row of mySongReferenceList.querySelectorAll('.reference-row')) {
      const name = row.querySelector('.reference-name').value.trim();
      const isLink = row.querySelector('.reference-type-link').checked;
      const url = row.querySelector('.reference-url').value.trim();
      const file = row.querySelector('.reference-file').files?.[0];
      const existing = JSON.parse(row.dataset.existingReference || 'null');
      if (!name && !url && !file && !existing) continue;
      if (!name) throw new Error('Isi nama untuk setiap referensi.');
      if (isLink) {
        if (!/^https?:\/\//i.test(url)) throw new Error(`Link referensi “${name}” harus diawali http:// atau https://.`);
        references.push({ name, type: 'link', url });
      } else if (file) {
        if (!isSupportedReferenceFile(file)) throw new Error(`File referensi “${name}” harus berupa audio atau video.`);
        if (file.size > 25 * 1024 * 1024) throw new Error(`Ukuran file referensi “${name}” maksimal 25 MB.`);
        const local = await readLocalImage(file, file.name);
        references.push({ name, type: 'file', fileName: file.name, mimeType: file.type || 'application/octet-stream', mediaType: (file.type || '').startsWith('audio/') || /\.(mp3|wav|m4a|aac|flac|ogg|oga|opus|wma)$/i.test(file.name) ? 'audio' : 'video', dataUrl: local.url });
      } else if (existing && (existing.id || existing.dataUrl || existing.data || existing.url)) {
        references.push({ ...existing, name, type: 'file' });
      } else {
        throw new Error(`Pilih file audio atau video untuk referensi “${name}”.`);
      }
    }
    return references;
  }

  function previewMySongReference(row) {
    const button = row.querySelector('.reference-file-preview');
    const file = row.querySelector('.reference-file').files?.[0];
    const existing = JSON.parse(row.dataset.existingReference || 'null');
    const url = button.dataset.previewUrl || existing?.dataUrl || existing?.data || existing?.url;
    if (!url) return;
    const mimeType = button.dataset.previewMime || file?.type || existing?.mimeType || '';
    const playerHost = document.getElementById('my-song-reference-preview-player');
    playerHost.replaceChildren();
    const fileName = button.dataset.previewName || file?.name || existing?.fileName || existing?.name || '';
    const player = document.createElement(mimeType.startsWith('audio/') || existing?.mediaType === 'audio' || /\.(mp3|wav|m4a|aac|flac|ogg|oga|opus|wma)$/i.test(fileName) ? 'audio' : 'video');
    player.controls = true;
    player.src = url;
    if (player.tagName === 'VIDEO') player.playsInline = true;
    playerHost.append(player);
    document.getElementById('my-song-reference-preview-name').textContent = fileName || 'Referensi';
    document.getElementById('my-song-reference-file-preview').showModal();
  }

  function appendMySongScoreInput(row) {
    const item = document.createElement('span');
    item.className = 'my-song-score-input-item';
    const input = document.createElement('input');
    input.className = 'my-song-score-files';
    input.type = 'file';
    input.accept = 'image/*';
    const previewButton = document.createElement('button');
    previewButton.type = 'button';
    previewButton.className = 'my-song-new-score-preview';
    previewButton.hidden = true;
    previewButton.setAttribute('aria-label', 'Pratinjau gambar yang dipilih');
    input.addEventListener('change', () => {
      const file = input.files[0];
      if (!file) return;
      const objectUrl = URL.createObjectURL(file);
      const image = document.createElement('img');
      image.src = objectUrl;
      image.alt = file.name;
      previewButton.replaceChildren(image);
      previewButton.dataset.previewUrl = objectUrl;
      previewButton.dataset.previewName = file.name;
      previewButton.hidden = false;
      row.classList.add('has-new-score-selection');
      const inputs = [...row.querySelectorAll('.my-song-score-files')];
      if (inputs[inputs.length - 1] === input) appendMySongScoreInput(row);
    });
    item.append(input, previewButton);
    row.querySelector('.my-song-score-inputs').append(item);
  }

  function renderMySongExistingImages(row, files) {
    const list = row?.querySelector('.my-song-existing-score-files');
    if (!list) return;
    list.replaceChildren();
    (Array.isArray(files) ? files : []).forEach((file, index) => {
      const item = document.createElement('span');
      item.className = 'my-song-existing-score-file';
      const previewButton = document.createElement('button');
      previewButton.type = 'button';
      previewButton.className = 'my-song-existing-score-preview';
      previewButton.dataset.imageIndex = String(index);
      const image = document.createElement('img');
      void resolveScoreImageSource(file).then((resolved) => {
        if (resolved && image.isConnected) image.src = resolved.url;
      });
      image.alt = `Gambar partitur tersimpan ${index + 1}`;
      const name = document.createElement('span');
      name.textContent = file && typeof file === 'object' && file.name ? file.name : `Gambar tersimpan ${index + 1}`;
      previewButton.append(image);
      item.append(previewButton, name);
      list.append(item);
    });
  }

  mySongInstrumentList.addEventListener('click', (event) => {
    const button = event.target.closest('.my-song-existing-score-preview, .my-song-new-score-preview');
    if (!button) return;
    const row = button.closest('.my-song-instrument-row');
    const name = row?.querySelector('.my-song-instrument-name');
    const instrument = name?.value === 'Others' ? row.querySelector('.my-song-other-instrument').value.trim() : name?.value;
    const selectedUrl = button.dataset.previewUrl;
    const file = selectedUrl ? null : editingMySong?.images?.[instrument]?.[Number(button.dataset.imageIndex)];
    const dialog = document.getElementById('my-song-image-preview');
    const previewImage = document.getElementById('my-song-image-preview-img');
    previewImage.removeAttribute('src');
    document.getElementById('my-song-image-preview-name').textContent = button.dataset.previewName || file?.name || 'Gambar partitur';
    dialog.showModal();
    if (selectedUrl) {
      previewImage.src = selectedUrl;
      return;
    }
    void resolveScoreImageSource(file).then((resolved) => {
      if (resolved && dialog.open) previewImage.src = resolved.url;
    });
  });

  function populateMySongInstrumentSelect(select, otherInput, selectedName) {
    const names = [...new Set(mySongInstrumentNames.map((name) => String(name || '').trim()).filter((name) => name && !/^(partitur|others)$/i.test(name)))];
    select.replaceChildren(new Option('Partitur', 'Partitur'));
    names.forEach((name) => select.add(new Option(name, name)));
    select.add(new Option('Others', 'Others'));
    const selected = String(selectedName || '').trim();
    const match = names.find((name) => normalize(name) === normalize(selected));
    if (!selected || normalize(selected) === 'partitur') {
      select.value = 'Partitur'; otherInput.value = ''; otherInput.hidden = true; otherInput.required = false;
    } else if (match) {
      select.value = match; otherInput.value = ''; otherInput.hidden = true; otherInput.required = false;
    } else {
      select.value = 'Others'; otherInput.value = selected; otherInput.hidden = false; otherInput.required = true;
    }
  }

  function loadMySongInstrumentOptions(triggerButton = null) {
    const callbackName = `cb_${Date.now()}_${++callbackCounter}`;
    const script = document.createElement('script');
    let settled = false;
    if (triggerButton) { triggerButton.disabled = true; triggerButton.classList.add('is-loading'); }
    const timeout = window.setTimeout(() => finish(new Error('Waktu memuat daftar instrumen habis.')), 10000);
    function finish(error, result) {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeout);
      delete window.SongBookCallbacks[callbackName];
      script.remove();
      if (triggerButton) { triggerButton.disabled = false; triggerButton.classList.remove('is-loading'); }
      if (error || !result || !result.ok || !Array.isArray(result.instruments)) {
        console.warn('Daftar instrumen untuk lagu baru tidak dapat dimuat:', (error && error.message) || (result && result.error) || 'Respons tidak valid.');
        if (triggerButton) triggerButton.title = 'Gagal memperbarui daftar instrumen';
        return;
      }
      mySongInstrumentNames = result.instruments;
      mySongInstrumentList.querySelectorAll('.my-song-instrument-row').forEach((row) => {
        const select = row.querySelector('.my-song-instrument-name');
        const input = row.querySelector('.my-song-other-instrument');
        const selected = select.value === 'Others' ? input.value : select.value;
        populateMySongInstrumentSelect(select, input, selected);
      });
      if (triggerButton) {
        triggerButton.title = 'Daftar instrumen berhasil diperbarui';
        window.setTimeout(() => { if (triggerButton.isConnected) triggerButton.title = 'Perbarui daftar instrumen'; }, 2500);
      }
    }
    window.SongBookCallbacks = window.SongBookCallbacks || {};
    window.SongBookCallbacks[callbackName] = (result) => finish(null, result);
    script.onerror = () => finish(new Error('Tidak dapat mengakses API daftar instrumen.'));
    const url = new URL(API_URL);
    url.searchParams.set('action', 'instruments');
    url.searchParams.set('callback', `SongBookCallbacks.${callbackName}`);
    url.searchParams.set('_refresh', String(Date.now()));
    script.src = url.toString();
    document.head.append(script);
  }

  function readLocalImage(file, path) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve({ name: path, url: String(reader.result), mimeType: file.type || 'application/octet-stream' });
      reader.onerror = () => reject(new Error(`Gagal membaca ${file.name}.`));
      reader.readAsDataURL(file);
    });
  }

  function safeLocalFilePart(value) {
    return String(value || '').replace(/[\\/:*?"<>|]/g, '-').replace(/\s+/g, ' ').trim() || 'Lagu';
  }

  function getSongSectionLabel(line) {
    const trimmed = line.trim();
    const bracketed = trimmed.match(/^\[([^\]\n]{1,60})\]\s*:?[ \t]*$/) || trimmed.match(/^\{([^}\n]{1,60})\}\s*:?[ \t]*$/);
    if (bracketed) return bracketed[1].trim();
    const unwrapped = trimmed.replace(/:$/, '').trim();
    return songSectionPattern.test(unwrapped) ? unwrapped.replace(/^\d+[.)]?\s*/, '') : '';
  }

  function updateMySongHighlight() {
    const value = mySongContentInput.value || '[Intro]\nG   D   Em\n\n[Bait 1]\nLirik lagu\n\n[Reff]\nC   D   G';
    mySongHighlight.classList.toggle('is-placeholder', !mySongContentInput.value);
    mySongHighlight.innerHTML = value.split('\n').map((line) => getSongSectionLabel(line)
      ? `<span class="my-song-section-marker">${escapeText(line)}</span>`
      : escapeText(line)).join('\n') + '\n';
    mySongContentInput.style.height = 'auto';
    const maxHeight = Math.max(180, Math.floor(window.innerHeight * 0.62));
    mySongContentInput.style.height = `${Math.min(Math.max(mySongContentInput.scrollHeight, 340), maxHeight)}px`;
    mySongHighlight.style.height = mySongContentInput.style.height;
    mySongContentInput.parentElement.style.height = mySongContentInput.style.height;
    mySongHighlight.style.transform = `translate(${-mySongContentInput.scrollLeft}px, ${-mySongContentInput.scrollTop}px)`;
  }

  mySongContentInput.addEventListener('input', updateMySongHighlight);
  mySongContentInput.addEventListener('scroll', updateMySongHighlight, { passive: true });

  function localFileExtension(file) {
    const ext = String(file.name || '').match(/\.([a-z0-9]{1,8})$/i)?.[1];
    if (ext) return `.${ext.toLowerCase()}`;
    return ({ 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' })[file.type] || '.jpg';
  }

  async function saveMySong(event) {
    event.preventDefault();
    if (!mySongForm.reportValidity()) return;
    const statusEl = document.getElementById('my-song-form-status');
    const submit = document.getElementById('save-my-song');
    const wasEditing = Boolean(editingMySongId);
    submit.disabled = true;
    statusEl.textContent = 'Menyimpan di perangkat ini…';
    try {
      const category = document.getElementById('my-song-category').value;
      const number = document.getElementById('my-song-number').value.trim();
      const title = document.getElementById('my-song-title').value.trim();
      const references = await collectMySongReferences();
      const referenceUrl = references.find((reference) => reference.type === 'link' && isSupportedYouTubeReference(reference.url))?.url || '';
      const stem = safeLocalFilePart(`${category} ${number} ${title}`);
      const images = {};
      const seenInstruments = new Set();
      for (const row of mySongInstrumentList.querySelectorAll('.my-song-instrument-row')) {
        const select = row.querySelector('.my-song-instrument-name');
        const instrument = select.value === 'Others' ? row.querySelector('.my-song-other-instrument').value.trim() : select.value;
        const files = [...row.querySelectorAll('.my-song-score-files')].flatMap((input) => [...input.files]);
        const existingFiles = editingMySong?.images?.[instrument] || [];
        if (!instrument && files.length) throw new Error('Isi nama instrumen untuk gambar yang dipilih.');
        if (!instrument) continue;
        if (seenInstruments.has(instrument.toLowerCase())) throw new Error(`Nama instrumen “${instrument}” muncul lebih dari satu kali.`);
        seenInstruments.add(instrument.toLowerCase());
        if (!files.length) {
          if (existingFiles.length) images[instrument] = existingFiles;
          continue;
        }
        if (files.some((file) => !file.type.startsWith('image/'))) throw new Error('Pilih file gambar yang valid.');
        if (files.some((file) => file.size > 8 * 1024 * 1024)) throw new Error('Ukuran setiap gambar maksimal 8 MB.');
        const slug = safeLocalFilePart(instrument.toLowerCase());
        const addedImages = await Promise.all(files.map((file, fileIndex) => readLocalImage(file, `SongImg/${stem} _${slug}${existingFiles.length + files.length > 1 ? `_${existingFiles.length + fileIndex + 1}` : ''}${localFileExtension(file)}`)));
        images[instrument] = addedImages;
      }
      const localSong = {
        id: editingMySongId || `local_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        sourceSongId: editingMySong?.sourceSongId || '',
        category, number, title,
        key: document.getElementById('my-song-key').value.trim(),
        genre: document.getElementById('my-song-genre').value.trim(),
        songCreator: document.getElementById('my-song-creator').value.trim(),
        dateCreate: document.getElementById('my-song-date').value.trim(),
        tempo: document.getElementById('my-song-tempo').value.trim(),
        referenceUrl,
        references,
        contentHtml: editableTextToHtml(document.getElementById('my-song-content').value),
        images,
        createdAt: editingMySong?.createdAt || editingMySong?.storedAt || Date.now(),
        storedAt: editingMySong?.storedAt || Date.now(),
        localUpdatedAt: Date.now()
      };
      const db = await openMySongDatabase();
      await new Promise((resolve, reject) => {
        const request = db.transaction(MY_SONG_STORE, 'readwrite').objectStore(MY_SONG_STORE).put(localSong);
        request.onsuccess = resolve;
        request.onerror = () => reject(request.error);
      });
      db.close();
      trackSuccessfulAction(wasEditing ? 'song_edit_success' : 'song_create_success', {
        songTitle: localSong.title, songCategory: localSong.category, songNumber: localSong.number
      });
      const oldIndex = mySongs.findIndex((item) => item.id === localSong.id);
      if (oldIndex >= 0) mySongs.splice(oldIndex, 1, localSong);
      else mySongs.push(localSong);
      mySongs.sort(compareSongs);
      renderMySongs();
      if (offlineAppEnabled) void updateOfflineStorageUsage();
      mySongForm.reset();
      mySongReferenceList.replaceChildren();
      mySongInstrumentList.replaceChildren();
      addMySongInstrument();
      statusEl.textContent = editingMySongId ? 'Perubahan lagu tersimpan lokal di perangkat ini.' : 'Lagu dan gambar tersimpan lokal di perangkat ini.';
      editingMySongId = '';
      editingMySong = null;
      document.getElementById('my-song-form-title').textContent = 'Detail lagu baru';
      document.getElementById('save-my-song').textContent = 'Simpan lagu';
      mySongDialog.close();
    } catch (error) {
      statusEl.textContent = error.message || 'Lagu gagal disimpan.';
    } finally {
      submit.disabled = false;
    }
  }

  function openMySongEditor(song) {
    editingMySongId = song.id;
    editingMySong = song;
    mySongForm.reset();
    document.getElementById('my-song-form-title').textContent = 'Edit lagu';
    document.getElementById('save-my-song').textContent = 'Simpan perubahan';
    document.getElementById('my-song-category').value = song.category || '';
    document.getElementById('my-song-number').value = song.number || '';
    document.getElementById('my-song-title').value = song.title || '';
    document.getElementById('my-song-key').value = song.key || '';
    document.getElementById('my-song-genre').value = song.genre || '';
    document.getElementById('my-song-creator').value = song.songCreator || '';
    document.getElementById('my-song-date').value = song.dateCreate || '';
    document.getElementById('my-song-tempo').value = song.tempo || '';
    populateMySongReferences(song.references, song.referenceUrl || '');
    mySongContentInput.value = htmlToEditableText(song.contentHtml || '');
    mySongInstrumentList.replaceChildren();
    const names = Object.keys(song.images || {});
    if (names.length) names.forEach((name) => {
      addMySongInstrument(name);
      renderMySongExistingImages(mySongInstrumentList.lastElementChild, song.images[name]);
    });
    else addMySongInstrument();
    updateMySongHighlight();
    document.getElementById('my-song-form-status').textContent = 'Perubahan hanya disimpan di perangkat ini.';
    mySongDialog.showModal();
  }

  function confirmMySongDeletion(song) {
    pendingMySongDeleteId = song.id;
    document.getElementById('delete-my-song-message').textContent = `Hapus lagu "${song.category} ${song.number} · ${song.title}" dari Laguku?`;
    deleteMySongDialog.showModal();
  }

  async function finishMySongDeletion(confirmed) {
    const songId = pendingMySongDeleteId;
    pendingMySongDeleteId = '';
    if (deleteMySongDialog.open) deleteMySongDialog.close();
    if (!confirmed || !songId) return;
    try {
      const db = await openMySongDatabase();
      await new Promise((resolve, reject) => {
        const request = db.transaction(MY_SONG_STORE, 'readwrite').objectStore(MY_SONG_STORE).delete(songId);
        request.onsuccess = resolve;
        request.onerror = () => reject(request.error);
      });
      db.close();
      mySongs = mySongs.filter((song) => song.id !== songId);
      renderMySongs();
      if (offlineAppEnabled) void updateOfflineStorageUsage();
      mySongsStatus.textContent = 'Lagu berhasil dihapus dari perangkat ini.';
    } catch (error) {
      mySongsStatus.textContent = 'Lagu tidak dapat dihapus dari penyimpanan lokal.';
    }
  }

  document.getElementById('add-my-song').addEventListener('click', () => {
    if (!readProfileUserName()) {
      openRequiredProfile('menambahkan lagu baru');
      return;
    }
    editingMySongId = '';
    editingMySong = null;
    mySongForm.reset();
    mySongReferenceList.replaceChildren();
    mySongInstrumentList.replaceChildren();
    addMySongInstrument();
    updateMySongHighlight();
    document.getElementById('my-song-form-title').textContent = 'Detail lagu baru';
    document.getElementById('save-my-song').textContent = 'Simpan lagu';
    document.getElementById('my-song-form-status').textContent = 'Hanya kategori, judul, dan lirik yang wajib diisi.';
    mySongDialog.showModal();
  });
  document.getElementById('close-my-song-form').addEventListener('click', () => mySongDialog.close());
  document.getElementById('close-my-song-image-preview').addEventListener('click', () => document.getElementById('my-song-image-preview').close());
  document.getElementById('my-song-image-preview').addEventListener('click', (event) => { if (event.target === event.currentTarget) event.currentTarget.close(); });
  document.getElementById('add-my-song-reference').addEventListener('click', () => addMySongReference());
  mySongReferenceList.addEventListener('click', (event) => {
    const button = event.target.closest('.reference-file-preview');
    if (button) previewMySongReference(button.closest('.reference-row'));
  });
  document.getElementById('close-my-song-reference-preview').addEventListener('click', () => {
    const host = document.getElementById('my-song-reference-preview-player');
    host.querySelectorAll('audio,video').forEach((media) => media.pause());
    host.replaceChildren();
    document.getElementById('my-song-reference-file-preview').close();
  });
  document.getElementById('my-song-reference-file-preview').addEventListener('close', () => document.getElementById('my-song-reference-preview-player').replaceChildren());
  document.getElementById('add-my-song-instrument').addEventListener('click', () => addMySongInstrument());
  mySongForm.addEventListener('submit', saveMySong);
  document.getElementById('confirm-delete-my-song').addEventListener('click', () => finishMySongDeletion(true));
  document.getElementById('cancel-delete-my-song').addEventListener('click', () => finishMySongDeletion(false));
  document.getElementById('close-delete-my-song').addEventListener('click', () => finishMySongDeletion(false));
  deleteMySongDialog.addEventListener('close', () => { pendingMySongDeleteId = ''; });
  mySongsList.addEventListener('click', handleMySongListClick);
  const libraryTabs = document.querySelector('.library-tabs');
  const appSidebar = document.getElementById('app-sidebar');
  const sidebarToggle = document.getElementById('sidebar-menu-toggle');
  const sidebarBackdrop = document.getElementById('sidebar-backdrop');
  const sidebarNav = document.querySelector('.sidebar-nav');
  const sidebarOrderItems = document.getElementById('sidebar-settings-list');
  const sidebarSettingsDialog = document.getElementById('sidebar-settings-dialog');
  const sidebarSettingsForm = document.getElementById('sidebar-settings-form');
  const offlineSettingsDialog = document.getElementById('offline-settings-dialog');
  const offlineSettingsForm = document.getElementById('offline-settings-form');
  const offlineSettingsConsent = document.getElementById('offline-settings-consent');
  const offlineDataChoiceInputs = [...document.querySelectorAll('input[name="offline-data-choice"]')];
  const offlineResetConfirmDialog = document.getElementById('offline-reset-confirm-dialog');
  let offlineResetConfirmationResolve = null;
  const saveOfflineSettingsButton = document.getElementById('save-offline-settings');
  const defaultSidebarOrder = ['collection', 'schedule', 'my-songs', 'settings'];
  function normalizeSidebarOrder(order) {
    const validViews = new Set(defaultSidebarOrder);
    const normalized = Array.isArray(order) ? order.filter((view, index) => validViews.has(view) && order.indexOf(view) === index) : [];
    return [...normalized, ...defaultSidebarOrder.filter((view) => !normalized.includes(view))];
  }
  function applySidebarOrder(order) {
    const normalized = normalizeSidebarOrder(order);
    normalized.forEach((view) => {
      const button = sidebarNav.querySelector(`[data-app-view="${view}"]`);
      if (button) sidebarNav.append(button);
    });
    return normalized;
  }
  function currentSidebarOrder() {
    return [...sidebarNav.querySelectorAll('.sidebar-nav-item')].map((button) => button.dataset.appView);
  }
  try {
    const storedSidebarOrder = JSON.parse(localStorage.getItem(SIDEBAR_ORDER_KEY) || 'null');
    if (Array.isArray(storedSidebarOrder)) applySidebarOrder(storedSidebarOrder);
  } catch (error) { /* Keep the default menu order if local settings are unavailable. */ }
  const appViewButtons = [...document.querySelectorAll('.sidebar-nav-item')];
  const appViewPanels = [...document.querySelectorAll('.app-view')];
  let draggedSidebarItem = null;
  let sidebarDragPlaceholder = null;
  let sidebarDragGhost = null;
  let sidebarPointerDragId = null;
  let sidebarDragPointerOffset = { x: 0, y: 0 };
  let sidebarBackdropHideTimer = 0;
  function moveSidebarSettingsPlaceholder(clientY) {
    if (!sidebarDragPlaceholder) return;
    const siblings = [...sidebarOrderItems.children].filter((item) => item !== sidebarDragPlaceholder);
    const nextItem = siblings.find((item) => clientY < item.getBoundingClientRect().top + item.offsetHeight / 2);
    sidebarOrderItems.insertBefore(sidebarDragPlaceholder, nextItem || null);
  }
  function finishSidebarSettingsDrag() {
    if (!draggedSidebarItem) return;
    if (sidebarDragPlaceholder?.isConnected) sidebarDragPlaceholder.replaceWith(draggedSidebarItem);
    sidebarDragGhost?.remove();
    sidebarDragPlaceholder?.remove();
    draggedSidebarItem = null;
    sidebarDragPlaceholder = null;
    sidebarDragGhost = null;
    sidebarPointerDragId = null;
    sidebarDragPointerOffset = { x: 0, y: 0 };
  }
  function startSidebarSettingsDrag(item, event) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.preventDefault();
    const rect = item.getBoundingClientRect();
    draggedSidebarItem = item;
    sidebarDragPlaceholder = document.createElement('li');
    sidebarDragPlaceholder.className = 'sidebar-settings-placeholder';
    sidebarDragPlaceholder.setAttribute('aria-hidden', 'true');
    sidebarDragPlaceholder.style.height = `${rect.height}px`;
    sidebarDragPlaceholder.style.width = `${rect.width}px`;
    item.replaceWith(sidebarDragPlaceholder);
    sidebarDragGhost = item.cloneNode(true);
    sidebarDragGhost.classList.add('sidebar-settings-floating');
    sidebarDragGhost.setAttribute('aria-hidden', 'true');
    sidebarDragGhost.style.width = `${rect.width}px`;
    sidebarDragGhost.style.height = `${rect.height}px`;
    sidebarDragGhost.style.left = `${rect.left}px`;
    sidebarDragGhost.style.top = `${rect.top}px`;
    sidebarSettingsDialog.append(sidebarDragGhost);
    sidebarDragPointerOffset = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    sidebarPointerDragId = event.pointerId;
    sidebarOrderItems.setPointerCapture(event.pointerId);
  }
  function renderSidebarSettingsOrder(order = currentSidebarOrder()) {
    const itemsByView = new Map([...sidebarOrderItems.children].map((item) => [item.dataset.sidebarOrder, item]));
    normalizeSidebarOrder(order).forEach((view) => {
      const item = itemsByView.get(view);
      if (item) sidebarOrderItems.append(item);
    });
  }
  document.getElementById('open-sidebar-settings').addEventListener('click', () => {
    renderSidebarSettingsOrder();
    sidebarSettingsDialog.showModal();
  });
  document.getElementById('close-sidebar-settings').addEventListener('click', () => sidebarSettingsDialog.close());
  document.getElementById('cancel-sidebar-settings').addEventListener('click', () => sidebarSettingsDialog.close());
  document.getElementById('open-offline-settings').addEventListener('click', () => {
    offlineSettingsConsent.checked = offlineAppEnabled;
    offlineDataChoiceInputs.forEach((input) => { input.checked = input.value === offlineDataChoice; });
    if (offlineSettingsWarning) offlineSettingsWarning.hidden = true;
    if (offlineSettingsStatus) offlineSettingsStatus.textContent = '';
    saveOfflineSettingsButton.disabled = !offlineAppEnabled;
    offlineSettingsDialog.showModal();
  });
  document.getElementById('close-offline-settings').addEventListener('click', () => offlineSettingsDialog.close());
  function confirmOfflineDataReset() {
    return new Promise((resolve) => {
      offlineResetConfirmationResolve = resolve;
      offlineResetConfirmDialog.showModal();
    });
  }
  function finishOfflineDataResetConfirmation(confirmed) {
    if (!offlineResetConfirmationResolve) return;
    const resolve = offlineResetConfirmationResolve;
    offlineResetConfirmationResolve = null;
    if (offlineResetConfirmDialog.open) offlineResetConfirmDialog.close();
    resolve(confirmed);
  }
  document.getElementById('cancel-offline-reset').addEventListener('click', () => finishOfflineDataResetConfirmation(false));
  document.getElementById('confirm-offline-reset').addEventListener('click', () => finishOfflineDataResetConfirmation(true));
  offlineResetConfirmDialog.addEventListener('close', () => finishOfflineDataResetConfirmation(false));
  offlineSettingsConsent.addEventListener('change', () => {
    const disabling = offlineAppEnabled && !offlineSettingsConsent.checked;
    saveOfflineSettingsButton.disabled = !offlineSettingsConsent.checked && !offlineAppEnabled;
    if (offlineSettingsWarning) offlineSettingsWarning.hidden = !disabling;
  });
  offlineSettingsForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (offlineImageDownloadInFlight) return;
    saveOfflineSettingsButton.disabled = true;
    const nextOfflineDataChoice = offlineDataChoiceInputs.find((input) => input.checked)?.value === 'preferred' ? 'preferred' : 'all';
    const dataChoiceChanged = nextOfflineDataChoice !== offlineDataChoice;
    if (offlineSettingsConsent.checked && dataChoiceChanged) {
      const confirmed = await confirmOfflineDataReset();
      if (!confirmed) {
        saveOfflineSettingsButton.disabled = false;
        return;
      }
      if (offlineSettingsStatus) offlineSettingsStatus.textContent = 'Menyiapkan pembaruan data offline…';
    }
    if (!offlineSettingsConsent.checked) {
      if (!offlineAppEnabled) return;
      if (offlineSettingsStatus) offlineSettingsStatus.textContent = 'Menghapus gambar offline…';
      try {
        await clearOfflineImageCache();
        offlineAppEnabled = false;
        saveOfflineAppEnabled(false);
        renderOfflineAppStatus();
        offlineSettingsDialog.close();
      } catch (error) {
        if (offlineSettingsStatus) offlineSettingsStatus.textContent = error.message || 'Gambar offline gagal dihapus.';
        saveOfflineSettingsButton.disabled = false;
      }
      return;
    }
    offlineAppEnabled = true;
    offlineDataChoice = nextOfflineDataChoice;
    saveOfflineDataChoice(offlineDataChoice);
    saveOfflineAppEnabled(true);
    renderOfflineAppStatus();
    if (offlineSettingsStatus) offlineSettingsStatus.textContent = 'Unduhan gambar berjalan di latar belakang.';
    offlineSettingsDialog.close();
    void (async () => {
      await reconcileOfflineImageCache();
      await downloadAllOfflineImages();
    })().catch((error) => {
      if (offlineSettingsStatus) offlineSettingsStatus.textContent = error.message || 'Pembaruan data offline gagal.';
      console.warn('Unduhan gambar offline gagal:', error);
    });
  });
  renderOfflineAppStatus();
  sidebarOrderItems.addEventListener('pointerdown', (event) => {
    if (!event.target.closest('.sidebar-settings-grip')) return;
    const item = event.target.closest('.sidebar-settings-item');
    if (!item) return;
    startSidebarSettingsDrag(item, event);
  });
  sidebarOrderItems.addEventListener('pointermove', (event) => {
    if (sidebarPointerDragId !== event.pointerId || !draggedSidebarItem) return;
    event.preventDefault();
    sidebarDragGhost.style.left = `${event.clientX - sidebarDragPointerOffset.x}px`;
    sidebarDragGhost.style.top = `${event.clientY - sidebarDragPointerOffset.y}px`;
    moveSidebarSettingsPlaceholder(event.clientY);
  });
  sidebarOrderItems.addEventListener('pointerup', (event) => {
    if (sidebarPointerDragId === event.pointerId) finishSidebarSettingsDrag();
  });
  sidebarOrderItems.addEventListener('pointercancel', (event) => {
    if (sidebarPointerDragId === event.pointerId) finishSidebarSettingsDrag();
  });
  sidebarSettingsDialog.addEventListener('close', finishSidebarSettingsDrag);
  sidebarSettingsForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const order = [...sidebarOrderItems.children].map((item) => item.dataset.sidebarOrder);
    const normalized = applySidebarOrder(order);
    try { localStorage.setItem(SIDEBAR_ORDER_KEY, JSON.stringify(normalized)); } catch (error) { /* The applied order remains active for this session. */ }
    sidebarSettingsDialog.close();
  });
  let hasOpenedCollectionView = false;
  function closeSidebar(immediate = false) {
    window.clearTimeout(sidebarBackdropHideTimer);
    appSidebar.classList.toggle('is-navigation-close', immediate);
    sidebarBackdrop.classList.toggle('is-navigation-close', immediate);
    appSidebar.classList.remove('is-open');
    sidebarToggle.setAttribute('aria-label', 'Buka menu');
    sidebarToggle.setAttribute('aria-expanded', 'false');
    sidebarBackdrop.classList.remove('is-visible');
    // Keep the backdrop in the stacking context until the short fade-out is
    // complete. Removing [hidden] in the same frame as the sidebar transform
    // causes a visible flash in Android WebView.
    sidebarBackdropHideTimer = window.setTimeout(() => {
      if (!appSidebar.classList.contains('is-open')) {
        sidebarBackdrop.hidden = true;
        sidebarToggle.classList.remove('is-hidden');
      }
    }, immediate ? 80 : 160);
  }
  function activateAppView(view, options = {}) {
    const panelView = ['my-songs', 'collection', 'settings'].includes(view) ? 'songs' : view;
    appViewPanels.forEach((panel) => {
      const activePanel = panel.dataset.appViewPanel === panelView;
      panel.classList.toggle('is-active', activePanel);
      panel.hidden = !activePanel;
    });
    appViewButtons.forEach((button) => {
      const active = button.dataset.appView === view;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-current', active ? 'page' : 'false');
    });
    const appShell = document.querySelector('.app-shell');
    if (appShell) {
      appShell.classList.toggle('schedule-view-active', view === 'schedule');
      appShell.classList.toggle('my-songs-view-active', view === 'my-songs');
      appShell.classList.toggle('collection-view-active', view === 'collection');
    }
    const libraryShell = document.querySelector('.library-tabs-shell');
    if (libraryShell) {
      libraryShell.classList.toggle('sidebar-my-songs-view', view === 'my-songs');
      libraryShell.classList.toggle('sidebar-collection-view', view === 'collection');
      libraryShell.classList.toggle('sidebar-settings-view', view === 'settings');
    }
    if (view === 'my-songs') activateLibraryTab(document.getElementById('my-songs-tab'));
    if (view === 'collection') activateLibraryTab(document.getElementById('all-songs-tab'));
    if (view === 'settings') activateLibraryTab(instrumentProfileButton);
    // Navigation only changes panel visibility. Each panel keeps its DOM;
    // data updates render their own lists independently of tab activation.
    // Collection cards are prepared when cache/data changes, in the
    // background. Never build or scan the list in the navigation click path.
    if (view === 'collection' && !hasOpenedCollectionView) {
      hasOpenedCollectionView = true;
      if (!songs.length && !options.skipInitialLoad) loadSongs(true, false);
    }
    closeSidebar(true);
    window.requestAnimationFrame(() => {
      if (document.querySelector('.sidebar-nav-item.is-active')?.dataset.appView !== view) return;
      updateHeaderActions(view);
      updateHeaderIdentity(view);
    });
  }
  let sidebarPointerToggleHandled = false;
  function toggleSidebar() {
    const open = !appSidebar.classList.contains('is-open');
    window.clearTimeout(sidebarBackdropHideTimer);
    if (open) {
      appSidebar.classList.remove('is-navigation-close');
      sidebarBackdrop.classList.remove('is-navigation-close');
      if (document.activeElement === search) search.blur();
      sidebarBackdrop.hidden = false;
      // Let the backdrop start from opacity 0 before enabling its transition.
      window.requestAnimationFrame(() => {
        if (appSidebar.classList.contains('is-open')) sidebarBackdrop.classList.add('is-visible');
      });
      appSidebar.classList.add('is-open');
      // The toggle belongs to the page header. Hide it while the sidebar is
      // open so it cannot remain visible above the drawer on mobile.
      sidebarToggle.classList.add('is-hidden');
      sidebarToggle.setAttribute('aria-label', 'Tutup menu');
      sidebarToggle.setAttribute('aria-expanded', 'true');
    } else {
      closeSidebar();
    }
  }
  // On touch browsers, pointerdown runs before the delayed synthetic click.
  // Open the drawer at that earliest point so a pending search update cannot
  // make the user wait for the click event.
  sidebarToggle.addEventListener('pointerdown', (event) => {
    if (!['touch', 'pen'].includes(event.pointerType)) return;
    event.preventDefault();
    sidebarPointerToggleHandled = true;
    toggleSidebar();
    window.setTimeout(() => { sidebarPointerToggleHandled = false; }, 700);
  }, { passive: false });
  sidebarToggle.addEventListener('click', () => {
    if (sidebarPointerToggleHandled) return;
    toggleSidebar();
  });
  sidebarBackdrop.addEventListener('click', closeSidebar);
  appViewButtons.forEach((button) => button.addEventListener('click', () => activateAppView(button.dataset.appView)));
  const headerActions = document.querySelector('[data-header-schedule-actions]');
  const scheduleActionsBar = document.querySelector('[data-schedule-actions-bar]');
  const songActionsBar = document.querySelector('[data-song-actions-bar]');
  const headerActionButtons = [...document.querySelectorAll('[data-header-action]')];
  const headerActionViews = {
    schedule: new Set(['create-schedule', 'share-schedule-open', 'pull-schedule-open', 'deactivate-schedule']),
    'my-songs': new Set(['upload-my-songs', 'add-my-song', 'cancel-my-song-upload']),
    collection: new Set(['refresh-button'])
  };
  headerActionButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const target = document.getElementById(button.dataset.headerAction);
      if (target && target !== button) target.click();
    });
  });
  function updateHeaderIdentity(view) {
    const heading = document.getElementById('app-header-heading');
    const subtitle = document.getElementById('app-header-subtitle');
    if (!heading || !subtitle) return;
    if (view === 'schedule') {
      heading.textContent = 'Jadwal ibadah';
      subtitle.textContent = `${schedules.length} jadwal tersimpan di perangkat ini`;
    } else if (view === 'my-songs') {
      heading.textContent = 'Laguku';
      subtitle.textContent = `${mySongs.length} lagu tersimpan di perangkat ini`;
    } else if (view === 'collection') {
      heading.innerHTML = `Koleksi lagu <span class="header-count-pill">${count.textContent || '0'}</span>`;
      subtitle.textContent = syncStatus.textContent || 'Belum disinkronkan';
    } else {
      heading.textContent = 'Pengaturan';
      subtitle.textContent = 'Ubah sesuai kebutuhanmu!';
    }
  }
  function updateHeaderActions(view) {
    const visible = headerActionViews[view] || new Set();
    const wide = window.matchMedia('(min-width: 701px)').matches;
    headerActionButtons.forEach((button) => {
      const key = button.dataset.headerAction;
      const inScheduleBar = button.closest('[data-schedule-actions-bar]');
      const inSongBar = button.closest('[data-song-actions-bar]');
      const inHeader = !inScheduleBar && !inSongBar;
      const isPersistentScheduleAction = view === 'schedule' && key === 'deactivate-schedule' && inHeader;
      const show = visible.has(key) && !(key === 'add-my-song' && isMySongUploadMode) && (isPersistentScheduleAction || (view === 'schedule' ? (wide ? inHeader : inScheduleBar) : view === 'my-songs' ? (wide ? inHeader : inSongBar) : inHeader));
      button.hidden = !show;
      button.style.display = show ? 'inline-flex' : 'none';
    });
    // The database refresh action belongs exclusively to Koleksi Lagu.
    headerActionButtons.filter((button) => button.dataset.headerAction === 'refresh-button').forEach((button) => {
      const inHeader = !button.closest('[data-schedule-actions-bar]') && !button.closest('[data-song-actions-bar]');
      const showRefresh = view === 'collection' && inHeader;
      button.hidden = !showRefresh;
      button.style.setProperty('display', showRefresh ? 'inline-flex' : 'none', 'important');
    });
    if (scheduleActionsBar) {
      const show = view === 'schedule' && !wide;
      scheduleActionsBar.hidden = !show;
      scheduleActionsBar.style.display = show ? 'flex' : 'none';
    }
    if (songActionsBar) {
      const show = view === 'my-songs' && !wide;
      songActionsBar.hidden = !show;
      songActionsBar.style.display = show ? 'flex' : 'none';
    }
    if (headerActions) {
      const hasPersistentScheduleAction = view === 'schedule' && headerActionButtons.some((button) => button.dataset.headerAction === 'deactivate-schedule' && !button.closest('[data-schedule-actions-bar]') && !button.closest('[data-song-actions-bar]'));
      const show = visible.size > 0 && (hasPersistentScheduleAction || (view === 'schedule' && wide) || (view !== 'schedule' && (view !== 'my-songs' || wide)));
      headerActions.hidden = !show;
      headerActions.style.display = show ? 'flex' : 'none';
    }
    document.querySelectorAll('[data-header-action="cancel-my-song-upload"]').forEach((button) => { button.hidden = !visible.has('cancel-my-song-upload') || cancelMySongUploadButton.hidden; });
  }
  window.addEventListener('resize', () => {
    updateHeaderActions(document.querySelector('.sidebar-nav-item.is-active')?.dataset.appView || 'schedule');
    if (collectionVirtualMode) {
      collectionCardRecords.forEach((record) => { record.height = 0; });
      updateCollectionVirtualWindow(true);
    }
  });
  function activateLibraryTab(tab) {
    libraryTabs.querySelectorAll('[role="tab"]').forEach((item) => {
      const selected = item === tab;
      item.setAttribute('aria-selected', String(selected));
      item.tabIndex = selected ? 0 : -1;
      item.classList.toggle('is-selected', selected);
      document.getElementById(item.dataset.tabPanel).hidden = !selected;
      if (item === instrumentProfileButton && selected) prepareInstrumentProfileOptions();
    });
  }

  function openRequiredProfile(action = 'melanjutkan') {
    activateLibraryTab(instrumentProfileButton);
    instrumentFilterStatus.textContent = `Nama pengguna belum diisi. Isi dan simpan nama di sini sebelum ${action}.`;
    requiredProfileMessage.textContent = `Nama pengguna wajib diisi sebelum ${action}. Simpan nama untuk melanjutkan.`;
    requiredProfileNameInput.value = profileUserNameInput.value.trim();
    requiredProfileStatus.textContent = '';
    if (!requiredProfileDialog.open) requiredProfileDialog.showModal();
    window.setTimeout(() => requiredProfileNameInput.focus(), 0);
  }
  libraryTabs.addEventListener('click', (event) => {
    const tab = event.target.closest('[role="tab"]');
    if (tab) activateLibraryTab(tab);
  });
  libraryTabs.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    const tabs = [...libraryTabs.querySelectorAll('[role="tab"]')];
    const current = tabs.indexOf(document.activeElement);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (current + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    event.preventDefault();
    tabs[next].focus();
    activateLibraryTab(tabs[next]);
  });
  addMySongInstrument();
  updateHeaderActions('schedule');
  activateAppView('schedule');
  updateHeaderIdentity('schedule');
  loadMySongInstrumentOptions();
  // Do not deserialize the local song database while the first screen is being wired up.
  window.setTimeout(() => loadMySongs(), 300);

  function stripHtml(value) {
    const parsed = new DOMParser().parseFromString(String(value || ''), 'text/html');
    return parsed.body.textContent || '';
  }

  function safeSongFragment(html) {
    const parsed = new DOMParser().parseFromString(String(html || ''), 'text/html');
    const allowed = new Set(['DIV', 'SECTION', 'H3', 'PRE', 'BR', 'P', 'SPAN', 'STRONG', 'EM']);
    const allowedClasses = new Set(['song-content', 'song-section', 'song-section-title', 'song-section-body', 'chord', 'lyric', 'song-line']);

    function copyNode(node) {
      if (node.nodeType === Node.TEXT_NODE) return document.createTextNode(node.nodeValue || '');
      if (node.nodeType !== Node.ELEMENT_NODE || !allowed.has(node.tagName)) return document.createTextNode(node.textContent || '');
      const clone = document.createElement(node.tagName.toLowerCase());
      const classNames = [...node.classList].filter((className) => allowedClasses.has(className));
      if (classNames.length) clone.className = classNames.join(' ');
      if (node.tagName === 'SECTION' && node.dataset.section) clone.dataset.section = node.dataset.section.slice(0, 80);
      [...node.childNodes].forEach((child) => clone.append(copyNode(child)));
      return clone;
    }

    const root = document.createDocumentFragment();
    [...parsed.body.childNodes].forEach((node) => root.append(copyNode(node)));
    return root;
  }

  function previewSongFragment(contentHtml) {
    return safeSongFragment(normalizeSongContentHtml(contentHtml));
  }

  function openSong(song, queue = songs, queueIndex, showPreview = true, fromCollection = false) {
    currentPreviewSongs = queue;
    currentPreviewFromCollection = fromCollection;
    currentSongIndex = Number.isInteger(queueIndex)
      ? queueIndex
      : queue.findIndex((item) => item === song || item.id === song.id);
    currentPreviewSong = song;
    const collectionActions = document.getElementById('collection-preview-actions');
    const addToScheduleButton = document.getElementById('preview-add-to-schedule');
    const referenceButton = document.getElementById('preview-reference');
    const songReferences = getSongReferences(song);
    const hasReference = songReferences.length > 0;
    collectionActions.hidden = !currentPreviewFromCollection && !hasReference;
    referenceButton.hidden = !hasReference;
    referenceButton.dataset.references = JSON.stringify(songReferences);
    addToScheduleButton.hidden = !currentPreviewFromCollection;
    document.getElementById('preview-add-to-my-songs').hidden = !currentPreviewFromCollection;
    addToScheduleButton.disabled = !activeScheduleId;
    addToScheduleButton.title = activeScheduleId ? 'Tambahkan ke jadwal aktif' : 'Pilih jadwal aktif terlebih dahulu';
    const introButton = document.getElementById('schedule-intro-preview-button');
    const previewIntro = song.scheduleIntro || null;
    introButton.hidden = !previewIntro;
    introButton.textContent = previewIntro ? `Intro · ${previewIntro.name}` : 'Intro';
    if (previewIntro) introButton.setAttribute('aria-label', `Tampilkan intro ${previewIntro.name}`);
    preview.classList.toggle('is-pre-worship', Boolean(song.preWorship));
    previewZoom = 1;
    renderScoreInstruments(song.images);
    sourcePreviewKey = normalizeKey(song.key || 'C');
    selectedPreviewKey = sourcePreviewKey;
    populateTransposeKeys();
    transposeControls.hidden = chordModeSelect.value !== 'letters';
    document.getElementById('dialog-category').textContent = `${song.category} · ${(CATEGORIES.find((entry) => entry.code === song.category) || {}).label || ''}`;
    const displayNumber = displaySongNumber(song.number);
    document.getElementById('dialog-title').textContent = `${displayNumber ? `${displayNumber}. ` : ''}${song.title}`;
    if (!document.getElementById('reference-dialog').hidden) document.getElementById('reference-title').textContent = document.getElementById('dialog-title').textContent;
    const renderGeneration = ++previewRenderGeneration;
    const readerPosition = document.getElementById('reader-position');
    const hasWorshipGrouping = queue.some((item) => typeof item.preWorship === 'boolean');
    if (hasWorshipGrouping) {
      const isPreWorship = Boolean(song.preWorship);
      const matchingIndexes = queue.reduce((indexes, item, index) => {
        if (Boolean(item.preWorship) === isPreWorship) indexes.push(index);
        return indexes;
      }, []);
      const position = matchingIndexes.indexOf(currentSongIndex) + 1;
      readerPosition.textContent = `${isPreWorship ? 'Pra ' : ''}${position}/${matchingIndexes.length}`;
    } else {
      readerPosition.textContent = `${String(currentSongIndex + 1).padStart(2, '0')} / ${String(queue.length).padStart(2, '0')}`;
    }
    document.getElementById('previous-song').disabled = currentSongIndex <= 0;
    document.getElementById('next-song').disabled = currentSongIndex < 0 || currentSongIndex >= queue.length - 1;
    if (showPreview && !dialog.open) dialog.showModal();
    if (dialog.open) document.body.classList.add('song-reader-open');
    preview.scrollTop = 0;
    preview.scrollLeft = 0;
    if (dialog.open) document.getElementById('close-dialog').focus();
    if (showPreview || dialog.open) window.requestAnimationFrame(() => {
      if (renderGeneration !== previewRenderGeneration) return;
      renderPreviewMetadata();
      renderSongContent();
      scheduleSongFit();
    });
  }

  function openSongFromList(song, queue = songs, queueIndex, fromCollection = false) {
    if (fromCollection && !readProfileUserName()) {
      openRequiredProfile('membuka lagu dari koleksi');
      return;
    }
    if (fromCollection) {
      trackSuccessfulAction('song_open_success', {
        collection: 'Koleksi Lagu',
        action: 'Buka lagu',
        songTitle: displaySongTitle(song),
        songCategory: String(song.category || ''),
        songNumber: String(song.number || '')
      });
    }
    const index = Number.isInteger(queueIndex)
      ? queueIndex
      : queue.findIndex((item) => item === song || item.id === song.id);
    const instrument = findDefaultScoreInstrument(song);
    if (!instrument) {
      scoreViewerFromList = false;
      openSong(song, queue, index, true, fromCollection);
      return;
    }
    // Songs opened from either library go straight to the full-screen score
    // viewer. The lyric dialog stays closed until a song has no score.
    openSong(song, queue, index, false, fromCollection);
    scoreViewerFromList = true;
    introGeneralNavigationActive = true;
    introGeneralSongIndex = index;
    openFullScoreImage(instrument, 0, true, 'library');
  }

  function renderPreviewMetadata() {
    const song = currentPreviewSong;
    const parts = [];
    if (song.key || chordModeSelect.value === 'letters') parts.push(`(${selectedPreviewKey}=1)`);
    if (song.genre) parts.push(song.genre);
    if (song.tempo) parts.push(`Tempo: ${formatTempo(song.tempo)}`);
    document.getElementById('dialog-meta').textContent = parts.join(' | ');
    const credits = [];
    if (song.songCreator) credits.push(`Pencipta: ${song.songCreator}`);
    if (song.dateCreate) credits.push(`Tahun: ${song.dateCreate}`);
    const creditsElement = document.getElementById('dialog-credits');
    creditsElement.textContent = credits.join(' · ');
    creditsElement.hidden = credits.length === 0;
  }

  function renderSongContent() {
    preview.replaceChildren();
    const content = previewSongFragment(currentPreviewSong.contentHtml);
    transformChordLines(content, chordModeSelect.value, sourcePreviewKey, selectedPreviewKey);
    if (content.childNodes.length) preview.append(content);
    else {
      const empty = document.createElement('p');
      empty.className = 'preview-note';
      empty.textContent = 'Lirik dan chord belum tersedia untuk lagu ini.';
      preview.append(empty);
    }
    const songContent = preview.querySelector('.song-content');
    if (songContent) songContent.style.zoom = String(previewZoom);
    scheduleSongFit();
  }

  // Keep each preformatted chord/lyric block on screen as one aligned unit.
  function fitSongSections() {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    preview.querySelectorAll('.song-section-body, .song-content pre').forEach((body) => {
      body.style.fontSize = '';
      const available = body.parentElement.clientWidth || preview.clientWidth;
      if (!available || !context) return;
      const style = getComputedStyle(body);
      const baseline = fontSizeBaselines.get(body) || parseFloat(style.fontSize) || 14;
      const baseSize = baseline * activeFontSizeMultiplier;
      const lines = (body.innerText || body.textContent).split(/\r?\n/);
      context.font = `${style.fontWeight} ${baseSize}px ${style.fontFamily}`;
      const longestWidth = Math.max(0, ...lines.map((line) => context.measureText(line.replace(/\t/g, '    ')).width));
      const fittedSize = longestWidth > available ? baseSize * available / longestWidth * 0.97 : baseSize;
      body.style.setProperty('font-size', `${fittedSize}px`, 'important');
    });
  }

  let fitResizeFrame = 0;
  function scheduleSongFit() {
    cancelAnimationFrame(fitResizeFrame);
    // A closed dialog has no layout width. Wait for showModal and its styles to settle.
    fitResizeFrame = requestAnimationFrame(() => {
      fitResizeFrame = requestAnimationFrame(fitSongSections);
    });
  }

  const songFitObserver = new ResizeObserver(scheduleSongFit);
  songFitObserver.observe(preview);

  window.addEventListener('resize', () => {
    scheduleSongFit();
  }, { passive: true });

  function touchDistance(touches) {
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.hypot(dx, dy);
  }

  preview.addEventListener('touchstart', (event) => {
    if (event.touches.length !== 2) return;
    pinchStart = { distance: touchDistance(event.touches), zoom: previewZoom };
  }, { passive: true });

  preview.addEventListener('touchmove', (event) => {
    if (!pinchStart || event.touches.length !== 2) return;
    event.preventDefault();
    const nextZoom = Math.max(0.7, Math.min(2.5, pinchStart.zoom * touchDistance(event.touches) / pinchStart.distance));
    if (!Number.isFinite(nextZoom)) return;
    const rect = preview.getBoundingClientRect();
    const centerX = (event.touches[0].clientX + event.touches[1].clientX) / 2 - rect.left;
    const centerY = (event.touches[0].clientY + event.touches[1].clientY) / 2 - rect.top;
    const ratio = nextZoom / previewZoom;
    preview.scrollLeft = (preview.scrollLeft + centerX) * ratio - centerX;
    preview.scrollTop = (preview.scrollTop + centerY) * ratio - centerY;
    previewZoom = nextZoom;
    const songContent = preview.querySelector('.song-content');
    if (songContent) songContent.style.zoom = String(previewZoom);
  }, { passive: false });

  preview.addEventListener('touchend', (event) => {
    if (event.touches.length < 2) pinchStart = null;
  }, { passive: true });
  preview.addEventListener('touchcancel', () => { pinchStart = null; }, { passive: true });

  function renderScoreInstruments(images) {
    scoreInstruments.replaceChildren();
    scorePages.replaceChildren();
    scorePages.hidden = true;
    scoreCarouselControls.hidden = true;
    const entries = images && typeof images === 'object'
      ? Object.entries(images).filter(([, files]) => Array.isArray(files) && files.length)
      : [];
    // Keep the lyric preview unobstructed until an instrument is selected.
    scoreSection.hidden = true;
    closeScorePreviewButton.hidden = true;
    scoreInstruments.hidden = entries.length === 0;
    entries.forEach(([instrument, files]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'score-instrument-button';
      button.dataset.instrument = instrument;
      button.textContent = `${instrument} (${files.length})`;
      button.setAttribute('aria-pressed', 'false');
      scoreInstruments.append(button);
    });
  }

  function openScoreInstrument(instrument) {
    const files = currentPreviewSong?.images?.[instrument];
    if (!Array.isArray(files)) return;
    scoreSection.hidden = false;
    closeScorePreviewButton.hidden = false;
    activeScoreInstrument = instrument;
    activeScoreFiles = files;
    scoreInstruments.querySelectorAll('.score-instrument-button').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.instrument === instrument));
    });
    scorePages.replaceChildren();
    files.forEach((file, index) => {
      const onlineUrls = scoreImageOnlineCandidates(file);
      if (!scoreImageLocalUrl(file) && !scoreImageId(file) && !onlineUrls.length) return;
      const figure = document.createElement('figure');
      figure.className = 'score-page';
      const image = document.createElement('img');
      image.alt = `Partitur ${instrument}, halaman ${index + 1}`;
      image.loading = 'lazy';
      image.tabIndex = 0;
      image.setAttribute('role', 'button');
      image.setAttribute('aria-label', `Buka tampilan penuh partitur ${instrument}, halaman ${index + 1}`);
      const showFullImage = () => {
        // Scheduled songs keep their queue context even when the schedule has no Intro.
        introGeneralNavigationActive = Boolean(currentPreviewSong?.scheduleIntro || currentPreviewSong?.entryId);
        introGeneralSongIndex = introGeneralNavigationActive ? currentSongIndex : -1;
        openFullScoreImage(instrument, index);
      };
      image.addEventListener('click', showFullImage);
      image.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          showFullImage();
        }
      });
      const caption = document.createElement('figcaption');
      caption.textContent = file && typeof file === 'object' && file.name ? file.name : `${instrument} · ${index + 1}`;
      let attempt = -1;
      image.addEventListener('error', () => {
        attempt += 1;
        if (attempt < onlineUrls.length) {
          image.src = onlineUrls[attempt];
          return;
        }
        image.remove();
        caption.textContent = 'Tidak dapat menampilkan gambar di halaman ini. ';
        const link = document.createElement('a');
        const fileId = scoreImageId(file);
        link.href = fileId ? `https://drive.google.com/file/d/${encodeURIComponent(fileId)}/view` : (onlineUrls[0] || '#');
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = 'Buka partitur di Google Drive';
        caption.append(link);
      });
      figure.append(image, caption);
      scorePages.append(figure);
      const imageId = scoreImageId(file);
      image.dataset.offlineImageId = imageId;
      void resolveScoreImageSource(file).then((resolved) => {
        if (!resolved || !image.isConnected || image.dataset.offlineImageId !== imageId) return;
        image.src = resolved.url;
        if (resolved.candidates) image.dataset.onlineCandidates = JSON.stringify(resolved.candidates);
      });
    });
    scorePages.scrollLeft = 0;
    scorePages.hidden = false;
    scoreCarouselControls.hidden = scorePages.children.length < 2;
    updateScoreCarouselControls();
  }

  function openFullScoreImage(instrument, index, showControlsInitially = false, returnTarget = null) {
    const files = currentPreviewSong?.images?.[instrument];
    if (!Array.isArray(files) || !files[index]) return;
    if (!scoreImageDialog.open) scoreImageReturnTarget = returnTarget || 'lyrics';
    scoreImageMode = 'score';
    activeScheduleIntro = currentPreviewSong?.scheduleIntro || null;
    const closeLabel = document.querySelector('#close-score-image span');
    const returnLabel = scoreImageReturnTarget === 'schedule'
      ? 'Kembali ke jadwal'
      : scoreImageReturnTarget === 'library' ? 'Tutup' : 'Kembali ke lirik';
    if (closeLabel) closeLabel.textContent = returnLabel;
    document.getElementById('close-score-image').setAttribute('aria-label', `Tutup gambar dan ${returnLabel.toLowerCase()}`);
    activeScoreInstrument = instrument;
    activeScoreFiles = files;
    activeScoreIndex = index;
    // Open the viewer before resolving an IndexedDB/Drive image. Resolving a
    // cached blob is asynchronous, and showing the dialog first makes the
    // tap feel immediate while the image source is selected in the background.
    if (!scoreImageDialog.open) {
      scoreImageDialog.showModal();
      syncNativeSystemBars(true);
    }
    const hasOtherInstruments = renderScoreImageInstrumentButtons();
    renderFullScoreImage();
    if (showControlsInitially) showScoreImageControls();
    else {
      setScoreImageControlsHidden(false);
      scoreImageDialog.classList.toggle('instrument-controls-hidden', !hasOtherInstruments);
      updateScoreKeyWatermark();
      scheduleScoreControlsHide();
    }
  }

  function openGeneralSongScoreAt(index, pageIndex = 0) {
    const song = currentPreviewSongs[index];
    const instrument = findDefaultScoreInstrument(song);
    if (!song) return;
    openSong(song, currentPreviewSongs, index, dialog.open, currentPreviewFromCollection);
    introGeneralSongIndex = index;
    // Follow the schedule order exactly. A song without a score returns the
    // reader to its lyric/chord preview instead of being skipped.
    if (!instrument) {
      scoreImageDialog.close();
      if (!dialog.open) openSong(song, currentPreviewSongs, index, true, currentPreviewFromCollection);
      return;
    }
    activeScheduleIntro = song.scheduleIntro || activeScheduleIntro;
    scoreImageMode = 'score';
    activeScoreInstrument = instrument;
    activeScoreFiles = song.images[instrument];
    activeScoreIndex = Math.max(0, Math.min(pageIndex, activeScoreFiles.length - 1));
    renderScoreImageInstrumentButtons();
    renderFullScoreImage();
    showScoreImageControls();
  }

  function renderScoreImageInstrumentButtons() {
    const instruments = Object.entries(currentPreviewSong?.images || {})
      .filter(([, files]) => Array.isArray(files) && files.length);
    scoreImageInstruments.replaceChildren();
    // The full-screen viewer should offer every available instrument even
    // when it was opened directly from a collection card.
    if (instruments.length < 2) {
      scoreImageInstruments.hidden = true;
      scoreImageDialog.classList.add('instrument-controls-hidden');
      return false;
    }
    instruments.forEach(([name]) => {
      const button = document.createElement('button');
      button.className = 'score-image-instrument-button';
      button.type = 'button';
      button.dataset.instrument = name;
      button.textContent = name;
      button.setAttribute('aria-pressed', String(name === activeScoreInstrument));
      scoreImageInstruments.append(button);
    });
    scoreImageInstruments.hidden = false;
    return true;
  }

  function renderScoreImageReferenceButton() {
    const references = scoreImageMode === 'intro' ? [] : getSongReferences(currentPreviewSong);
    const count = references.length;
    scoreImageReferenceButton.hidden = count === 0;
    scoreImageReferenceButton.querySelector('.score-image-reference-count').textContent = String(count);
    scoreImageReferenceButton.setAttribute('aria-label', `Buka ${count} referensi lagu`);
    scoreImageReferenceButton.title = count ? `${count} referensi untuk ${currentPreviewSong?.title || 'lagu ini'}` : '';
  }

  function formatKeyWatermark(key) {
    const value = String(key || '').trim();
    if (!value) return '';
    return /=\s*1\s*$/i.test(value) ? value : `${value}=1`;
  }

  function updateScoreKeyWatermark() {
    if (!scoreKeyWatermark || !scoreKeyWatermarkValue) return;
    const watermark = formatKeyWatermark(currentPreviewSong?.key);
    const settings = normalizeKeyWatermarkSettings(activeWorshipKeyWatermarkSettings || currentPreviewSong?.scheduleKeyWatermarkSettings);
    const genre = String(currentPreviewSong?.genre || '').trim();
    const note = normalizeScheduleNote(currentPreviewSong?.scheduleNote || currentPreviewSong?.note);
    const enabled = scoreImageMode === 'score'
      && Boolean(currentPreviewSong?.scheduleKeyWatermark || activeWorshipKeyWatermarkEnabled)
      && Boolean((settings.showKey && watermark) || (settings.showGenre && currentPreviewSong?.genre) || (settings.showNote && (currentPreviewSong?.scheduleNote || currentPreviewSong?.note)));
    const controlsHidden = scoreImageDialog.classList.contains('controls-hidden');
    scoreKeyWatermark.hidden = !enabled || controlsHidden;
    const renderSignature = JSON.stringify([
      scoreImageMode, enabled, watermark, genre, note,
      settings
    ]);
    if (scoreKeyWatermark.dataset.renderSignature === renderSignature) return;
    scoreKeyWatermark.dataset.renderSignature = renderSignature;
    scoreKeyWatermarkValue.style.setProperty('font-size', `clamp(42px, ${settings.fontSize}vw, 34vw)`, 'important');
    scoreKeyWatermarkValue.style.setProperty('font-weight', '900', 'important');
    scoreKeyWatermarkValue.style.setProperty('text-align', settings.textAlign, 'important');
    const ensureWatermarkLine = (className) => {
      let line = scoreKeyWatermarkValue.querySelector(`.${className}`);
      if (!line) {
        line = document.createElement('span');
        line.className = className;
        scoreKeyWatermarkValue.append(line);
      }
      return line;
    };
    const keyLine = ensureWatermarkLine('score-key-watermark-key');
    const genreLine = ensureWatermarkLine('score-key-watermark-genre');
    const noteLine = ensureWatermarkLine('score-key-watermark-note');
    const styleWatermarkLine = (line, prefix, color) => {
      line.style.color = color;
      line.style.setProperty('-webkit-text-fill-color', color, 'important');
      line.style.setProperty('opacity', String(Math.max(0, Math.min(1, (100 - settings[`${prefix}Transparency`]) / 100))), 'important');
      line.style.setProperty('-webkit-text-stroke', `${settings[`${prefix}OutlineWidth`]}px ${settings[`${prefix}OutlineColor`]}`, 'important');
      line.style.setProperty('paint-order', settings[`${prefix}OutlinePosition`] === 'outer' ? 'stroke fill' : 'fill stroke', 'important');
      line.style.setProperty('text-shadow', `${settings[`${prefix}ShadowX`]}px ${settings[`${prefix}ShadowY`]}px ${settings[`${prefix}ShadowBlur`]}px ${settings[`${prefix}ShadowColor`]}`, 'important');
    };
    keyLine.textContent = watermark;
    styleWatermarkLine(keyLine, 'key', settings.color);
    keyLine.hidden = !settings.showKey || !watermark;
    genreLine.textContent = genre ? `(${genre})` : '';
    styleWatermarkLine(genreLine, 'genre', settings.genreColor);
    noteLine.textContent = note;
    styleWatermarkLine(noteLine, 'note', settings.noteColor);
    genreLine.style.fontSize = `clamp(18px, ${settings.genreFontSize}vw, 20vw)`;
    noteLine.style.fontSize = `clamp(16px, ${settings.noteFontSize}vw, 18vw)`;
    genreLine.hidden = !settings.showGenre || !genre;
    noteLine.hidden = !settings.showNote || !note;
    genreLine.style.display = settings.showGenre && genre ? 'block' : 'none';
    noteLine.style.display = settings.showNote && note ? 'block' : 'none';
  }

  const keyWatermarkControlIds = ['font-size', 'genre-font-size', 'note-font-size', 'key-transparency', 'genre-transparency', 'note-transparency', 'color', 'genre-color', 'note-color', 'key-outline-width', 'genre-outline-width', 'note-outline-width', 'key-outline-color', 'genre-outline-color', 'note-outline-color', 'key-shadow-width', 'genre-shadow-width', 'note-shadow-width', 'key-shadow-color', 'genre-shadow-color', 'note-shadow-color', 'key-shadow-x', 'genre-shadow-x', 'note-shadow-x', 'key-shadow-y', 'genre-shadow-y', 'note-shadow-y', 'key-shadow-blur', 'genre-shadow-blur', 'note-shadow-blur'];
  setupWatermarkSections();
  function keyWatermarkSettingsFromForm() {
    const value = (name) => document.getElementById(`key-watermark-${name}`).value;
    return normalizeKeyWatermarkSettings({
      showKey: document.getElementById('key-watermark-show-key').checked, showGenre: document.getElementById('key-watermark-show-genre').checked, showNote: document.getElementById('key-watermark-show-note').checked, textAlign: document.querySelector('input[name="key-watermark-text-align"]:checked')?.value || 'center', fontSize: Number(value('font-size')), genreFontSize: Number(value('genre-font-size')), noteFontSize: Number(value('note-font-size')), color: value('color'), genreColor: value('genre-color'), noteColor: value('note-color'),
      keyTransparency: Number(value('key-transparency')), genreTransparency: Number(value('genre-transparency')), noteTransparency: Number(value('note-transparency')), keyOutlineWidth: Number(value('key-outline-width')), genreOutlineWidth: Number(value('genre-outline-width')), noteOutlineWidth: Number(value('note-outline-width')), keyOutlineColor: value('key-outline-color'), genreOutlineColor: value('genre-outline-color'), noteOutlineColor: value('note-outline-color'), keyOutlinePosition: value('key-outline-position'), genreOutlinePosition: value('genre-outline-position'), noteOutlinePosition: value('note-outline-position'), keyShadowWidth: Number(value('key-shadow-width')), genreShadowWidth: Number(value('genre-shadow-width')), noteShadowWidth: Number(value('note-shadow-width')), keyShadowColor: value('key-shadow-color'), genreShadowColor: value('genre-shadow-color'), noteShadowColor: value('note-shadow-color'), keyShadowX: Number(value('key-shadow-x')), genreShadowX: Number(value('genre-shadow-x')), noteShadowX: Number(value('note-shadow-x')), keyShadowY: Number(value('key-shadow-y')), genreShadowY: Number(value('genre-shadow-y')), noteShadowY: Number(value('note-shadow-y')), keyShadowBlur: Number(value('key-shadow-blur')), genreShadowBlur: Number(value('genre-shadow-blur')), noteShadowBlur: Number(value('note-shadow-blur'))
    });
  }

  function updateKeyWatermarkPreview() {
    const settings = keyWatermarkSettingsFromForm();
    const preview = keyWatermarkPreview;
    const previewKey = preview.querySelector('.key-watermark-preview-key');
    const previewGenre = preview.querySelector('.key-watermark-preview-genre');
    const previewNote = preview.querySelector('.key-watermark-preview-note');
    const showKey = document.getElementById('key-watermark-show-key').checked;
    const showGenre = document.getElementById('key-watermark-show-genre').checked;
    const showNote = document.getElementById('key-watermark-show-note').checked;
    // Keep all three preview lines present while toggling only their visibility.
    previewKey.textContent = 'A=1';
    previewGenre.textContent = '(Slow Beat)';
    previewNote.textContent = 'Intro Biola';
    preview.style.setProperty('text-align', settings.textAlign, 'important');
    // Match the full-screen score watermark sizing exactly; do not cap the
    // preview value so large settings remain visibly large here as well.
    preview.style.setProperty('font-size', `clamp(42px, ${settings.fontSize}vw, 34vw)`, 'important');
    previewKey.hidden = !showKey;
    previewGenre.hidden = !showGenre;
    previewNote.hidden = !showNote;
    previewKey.style.display = showKey ? 'block' : 'none';
    previewGenre.style.display = showGenre ? 'block' : 'none';
    previewNote.style.display = showNote ? 'block' : 'none';
    previewGenre.style.fontSize = `clamp(18px, ${settings.genreFontSize}vw, 20vw)`;
    previewNote.style.fontSize = `clamp(16px, ${settings.noteFontSize}vw, 18vw)`;
    previewKey.style.color = settings.color;
    previewGenre.style.color = settings.genreColor;
    previewNote.style.color = settings.noteColor;
    previewKey.style.setProperty('-webkit-text-fill-color', settings.color, 'important');
    previewGenre.style.setProperty('-webkit-text-fill-color', settings.genreColor, 'important');
    previewNote.style.setProperty('-webkit-text-fill-color', settings.noteColor, 'important');
    preview.style.setProperty('color', settings.color, 'important');
    const stylePreviewLine = (line, prefix, color) => {
      line.style.color = color;
      line.style.setProperty('text-align', settings.textAlign, 'important');
      line.style.setProperty('-webkit-text-fill-color', color, 'important');
      line.style.setProperty('opacity', String(Math.max(0, Math.min(1, (100 - settings[`${prefix}Transparency`]) / 100))), 'important');
      line.style.setProperty('-webkit-text-stroke', `${settings[`${prefix}OutlineWidth`]}px ${settings[`${prefix}OutlineColor`]}`, 'important');
      line.style.setProperty('paint-order', settings[`${prefix}OutlinePosition`] === 'outer' ? 'stroke fill' : 'fill stroke', 'important');
      line.style.setProperty('text-shadow', `${settings[`${prefix}ShadowX`]}px ${settings[`${prefix}ShadowY`]}px ${settings[`${prefix}ShadowBlur`]}px ${settings[`${prefix}ShadowColor`]}`, 'important');
    };
    stylePreviewLine(previewKey, 'key', settings.color);
    stylePreviewLine(previewGenre, 'genre', settings.genreColor);
    stylePreviewLine(previewNote, 'note', settings.noteColor);
    const labels = {
      fontSize: `${settings.fontSize}%`, genreFontSize: `${settings.genreFontSize}%`, noteFontSize: `${settings.noteFontSize}%`, keyTransparency: `${settings.keyTransparency}%`, genreTransparency: `${settings.genreTransparency}%`, noteTransparency: `${settings.noteTransparency}%`, color: settings.color.toUpperCase(), genreColor: settings.genreColor.toUpperCase(), noteColor: settings.noteColor.toUpperCase(), keyOutlineWidth: `${settings.keyOutlineWidth} px`, genreOutlineWidth: `${settings.genreOutlineWidth} px`, noteOutlineWidth: `${settings.noteOutlineWidth} px`, keyOutlineColor: settings.keyOutlineColor.toUpperCase(), genreOutlineColor: settings.genreOutlineColor.toUpperCase(), noteOutlineColor: settings.noteOutlineColor.toUpperCase(), keyShadowWidth: `${settings.keyShadowWidth} px`, genreShadowWidth: `${settings.genreShadowWidth} px`, noteShadowWidth: `${settings.noteShadowWidth} px`, keyShadowColor: settings.keyShadowColor.toUpperCase(), genreShadowColor: settings.genreShadowColor.toUpperCase(), noteShadowColor: settings.noteShadowColor.toUpperCase(), keyShadowX: `${settings.keyShadowX} px`, genreShadowX: `${settings.genreShadowX} px`, noteShadowX: `${settings.noteShadowX} px`, keyShadowY: `${settings.keyShadowY} px`, genreShadowY: `${settings.genreShadowY} px`, noteShadowY: `${settings.noteShadowY} px`, keyShadowBlur: `${settings.keyShadowBlur} px`, genreShadowBlur: `${settings.genreShadowBlur} px`, noteShadowBlur: `${settings.noteShadowBlur} px`
    };
    Object.entries(labels).forEach(([name, value]) => { document.getElementById(`key-watermark-${name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}-value`).textContent = value; });
  }

  function openKeyWatermarkSettings() {
    const settings = preferredKeyWatermarkSettings || defaultKeyWatermarkSettings();
    document.getElementById('key-watermark-show-key').checked = settings.showKey;
    document.getElementById('key-watermark-show-genre').checked = settings.showGenre;
    document.getElementById('key-watermark-show-note').checked = settings.showNote;
    document.querySelectorAll('input[name="key-watermark-text-align"]').forEach((input) => { input.checked = input.value === settings.textAlign; });
    document.getElementById('key-watermark-text-align-value').textContent = settings.textAlign[0].toUpperCase() + settings.textAlign.slice(1);
    document.querySelectorAll('.key-watermark-status').forEach((status) => { const input = status.previousElementSibling; status.textContent = input.checked ? 'Aktif' : 'Tidak aktif'; });
    const values = { 'font-size': settings.fontSize, 'genre-font-size': settings.genreFontSize, 'note-font-size': settings.noteFontSize, 'key-transparency': settings.keyTransparency, 'genre-transparency': settings.genreTransparency, 'note-transparency': settings.noteTransparency, color: settings.color, 'genre-color': settings.genreColor, 'note-color': settings.noteColor, 'key-outline-width': settings.keyOutlineWidth, 'genre-outline-width': settings.genreOutlineWidth, 'note-outline-width': settings.noteOutlineWidth, 'key-outline-color': settings.keyOutlineColor, 'genre-outline-color': settings.genreOutlineColor, 'note-outline-color': settings.noteOutlineColor, 'key-outline-position': settings.keyOutlinePosition, 'genre-outline-position': settings.genreOutlinePosition, 'note-outline-position': settings.noteOutlinePosition, 'key-shadow-width': settings.keyShadowWidth, 'genre-shadow-width': settings.genreShadowWidth, 'note-shadow-width': settings.noteShadowWidth, 'key-shadow-color': settings.keyShadowColor, 'genre-shadow-color': settings.genreShadowColor, 'note-shadow-color': settings.noteShadowColor, 'key-shadow-x': settings.keyShadowX, 'genre-shadow-x': settings.genreShadowX, 'note-shadow-x': settings.noteShadowX, 'key-shadow-y': settings.keyShadowY, 'genre-shadow-y': settings.genreShadowY, 'note-shadow-y': settings.noteShadowY, 'key-shadow-blur': settings.keyShadowBlur, 'genre-shadow-blur': settings.genreShadowBlur, 'note-shadow-blur': settings.noteShadowBlur };
    Object.entries(values).forEach(([name, value]) => { document.getElementById(`key-watermark-${name}`).value = String(value); });
    document.querySelectorAll('.key-watermark-slider-toggle:not(.key-watermark-section-toggle):not(.key-watermark-align-toggle)').forEach((button) => {
      button.setAttribute('aria-expanded', 'false');
      button.classList.remove('is-expanded');
      const indicator = button.querySelector('[aria-hidden="true"]');
      if (indicator) indicator.textContent = '+';
      const input = document.getElementById(button.getAttribute('aria-controls'));
      if (input) input.hidden = true;
    });
    document.querySelectorAll('.key-watermark-section-toggle').forEach((button) => {
      button.setAttribute('aria-expanded', 'false');
      button.classList.remove('is-expanded');
      const indicator = button.querySelector('[aria-hidden="true"]');
      if (indicator) indicator.textContent = '+';
      const content = document.getElementById(button.getAttribute('aria-controls'));
      if (content) content.hidden = true;
    });
    const textAlignToggle = document.getElementById('key-watermark-text-align-toggle');
    const textAlignOptions = document.getElementById('key-watermark-text-align-options');
    textAlignToggle.setAttribute('aria-expanded', 'false');
    textAlignToggle.classList.remove('is-expanded');
    textAlignOptions.hidden = true;
    updateKeyWatermarkPreview();
    if (!keyWatermarkDialog.open) keyWatermarkDialog.showModal();
  }

  function setupWatermarkSections() {
    document.querySelectorAll('.key-watermark-group').forEach((group, index) => {
      const legend = group.querySelector('legend')?.textContent.trim() || `group-${index}`;
      const prefix = legend === 'Nada Dasar' ? 'key' : legend === 'Jenis Musik' ? 'genre' : 'note';
      ['outline', 'shadow'].forEach((section) => {
        const controls = [...group.children].filter((element) => {
          const id = element.querySelector?.('[id]')?.id || '';
          return id.startsWith(`key-watermark-${prefix}-${section}-`);
        });
        if (!controls.length || group.querySelector(`[data-watermark-section-toggle="${prefix}-${section}"]`)) return;
        const sectionId = `key-watermark-${prefix}-${section}-settings`;
        const content = document.createElement('div');
        content.id = sectionId;
        content.className = 'key-watermark-section-content';
        content.hidden = true;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'key-watermark-slider-toggle key-watermark-section-toggle';
        button.dataset.section = `${prefix}-${section}`;
        button.dataset.watermarkSectionToggle = `${prefix}-${section}`;
        button.setAttribute('aria-expanded', 'false');
        button.setAttribute('aria-controls', sectionId);
        button.innerHTML = `<span>${section === 'outline' ? 'Outline' : 'Shadow'}</span><span aria-hidden="true">+</span>`;
        const first = controls[0];
        group.insertBefore(button, first);
        group.insertBefore(content, first);
        controls.forEach((element) => {
          element.hidden = false;
          element.dataset.watermarkSection = `${prefix}-${section}`;
          content.append(element);
        });
        button.addEventListener('click', () => {
          const expanded = button.getAttribute('aria-expanded') !== 'true';
          button.setAttribute('aria-expanded', String(expanded));
          button.classList.toggle('is-expanded', expanded);
          button.querySelector('[aria-hidden="true"]').textContent = expanded ? '−' : '+';
          content.hidden = !expanded;
        });
      });
    });
  }

  function clampScoreImagePan(x, y, zoom = scoreImageZoom) {
    const viewportWidth = scoreImageDialog.clientWidth || window.innerWidth;
    const viewportHeight = scoreImageDialog.clientHeight || window.innerHeight;
    const imageWidth = fullScoreImage.offsetWidth || fullScoreImage.naturalWidth || 0;
    const imageHeight = fullScoreImage.offsetHeight || fullScoreImage.naturalHeight || 0;
    const maxX = Math.max(0, (imageWidth * zoom - viewportWidth) / 2);
    const maxY = Math.max(0, (imageHeight * zoom - viewportHeight) / 2);
    return {
      x: Math.max(-maxX, Math.min(maxX, x)),
      y: Math.max(-maxY, Math.min(maxY, y))
    };
  }

  function setScoreImageZoom(zoom, panX = scoreImagePanX, panY = scoreImagePanY) {
    scoreImageZoom = Math.max(1, Math.min(5, zoom));
    const pan = clampScoreImagePan(panX, panY, scoreImageZoom);
    scoreImagePanX = pan.x;
    scoreImagePanY = pan.y;
    fullScoreImage.style.setProperty('--score-image-zoom', String(scoreImageZoom));
    fullScoreImage.style.setProperty('--score-image-pan-x', `${scoreImagePanX}px`);
    fullScoreImage.style.setProperty('--score-image-pan-y', `${scoreImagePanY}px`);
  }

  function resetScoreImageZoom() {
    scoreImageZoom = 1;
    scoreImagePanX = 0;
    scoreImagePanY = 0;
    scoreImagePinchStart = null;
    scoreImagePanStart = null;
    scoreSwipeStart = null;
    setScoreImageZoom(1, 0, 0);
  }

  function setScoreImageControlsHidden(hidden) {
    scoreImageDialog.classList.toggle('controls-hidden', Boolean(hidden));
    updateScoreKeyWatermark();
    window.clearTimeout(scoreControlsHideTimer);
    scoreControlsHideTimer = 0;
  }

  function showScoreImageControls() {
    if (!scoreImageDialog.open) return;
    setScoreImageControlsHidden(false);
    scoreImageDialog.classList.remove('instrument-controls-hidden');
    scheduleScoreControlsHide();
  }

  function scheduleScoreControlsHide() {
    window.clearTimeout(scoreControlsHideTimer);
    scoreControlsHideTimer = window.setTimeout(() => {
      scoreImageDialog.classList.add('controls-hidden');
      scoreImageDialog.classList.add('instrument-controls-hidden');
      updateScoreKeyWatermark();
      scoreControlsHideTimer = 0;
    }, 2800);
  }

  function renderFullScoreImage() {
    scoreImageDialog.classList.toggle('is-pre-worship', scoreImageMode === 'score' && Boolean(currentPreviewSong?.preWorship));
    const file = activeScoreFiles[activeScoreIndex];
    const onlineUrls = scoreImageOnlineCandidates(file);
    if (!scoreImageLocalUrl(file) && !scoreImageId(file) && !onlineUrls.length) return;
    setScoreImageSource(file);
    resetScoreImageZoom();
    fullScoreImage.dataset.candidates = JSON.stringify(onlineUrls);
    fullScoreImage.dataset.attempt = '-1';
    void resolveScoreImageSource(file).then((resolved) => {
      if (!resolved || !fullScoreImage.isConnected || activeScoreFiles[activeScoreIndex] !== file) return;
      fullScoreImage.src = resolved.url;
      setScoreImageSource(file, resolved.source);
      if (resolved.candidates) fullScoreImage.dataset.candidates = JSON.stringify(resolved.candidates);
    });
    const showingIntro = scoreImageMode === 'intro';
    updateScoreKeyWatermark();
    renderScoreImageReferenceButton();
    fullScoreImage.alt = showingIntro ? `Intro: ${activeScheduleIntro?.name || 'Intro'}` : `Partitur ${activeScoreInstrument}, halaman ${activeScoreIndex + 1}`;
    scoreImagePosition.textContent = `${activeScoreIndex + 1} / ${activeScoreFiles.length}`;
    const multiple = !showingIntro && activeScoreFiles.length > 1;
    scoreImagePrevious.hidden = !multiple || activeScoreIndex === 0;
    scoreImageNext.hidden = !multiple || activeScoreIndex === activeScoreFiles.length - 1;
    scoreImagePosition.hidden = !multiple;
    scoreImageInstruments.querySelectorAll('.score-image-instrument-button').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.instrument === activeScoreInstrument));
    });
    const hasIntro = Boolean(activeScheduleIntro || currentPreviewSong?.scheduleIntro);
    const defaultInstrument = findDefaultScoreInstrument(currentPreviewSong);
    const activeSongLabel = formatScoreSongLabel(currentPreviewSong);
    scoreIntroBackButton.textContent = showingIntro
      ? (defaultInstrument ? activeSongLabel : 'Lirik & Chord')
      : 'Intro';
    scoreIntroBackButton.title = showingIntro
      ? (defaultInstrument ? activeSongLabel : 'Buka preview lirik dan chord')
      : 'Kembali ke Intro';
    scoreIntroBackButton.setAttribute('aria-label', showingIntro && defaultInstrument
      ? `Tampilkan partitur ${activeSongLabel}`
      : (showingIntro ? 'Buka preview lirik dan chord' : 'Kembali ke Intro'));
    scoreIntroBackButton.hidden = showingIntro
      ? !currentPreviewSong
      : !hasIntro;
    scoreImageInstruments.hidden = showingIntro || scoreImageInstruments.childElementCount < 2;
    const previousSongIndex = findPreviousGeneralSongIndex();
    const nextSongIndex = findNextGeneralSongIndex();
    scorePreviousGeneralSongButton.hidden = showingIntro || !introGeneralNavigationActive || previousSongIndex < 0;
    const previousSongLabel = formatScoreSongLabel(currentPreviewSongs[previousSongIndex]);
    scorePreviousGeneralSongButton.textContent = `< ${previousSongLabel || 'Sebelumnya'}`;
    scorePreviousGeneralSongButton.title = previousSongLabel ? `Sebelumnya: ${previousSongLabel}` : 'Partitur sebelumnya';
    scorePreviousGeneralSongButton.setAttribute('aria-label', scorePreviousGeneralSongButton.title);
    updateGeneralSongPosition();
    if (showingIntro) scoreGeneralSongPosition.hidden = true;
    scoreNextGeneralSongButton.hidden = showingIntro || !introGeneralNavigationActive || nextSongIndex < 0;
    const nextSongLabel = formatScoreSongLabel(currentPreviewSongs[nextSongIndex]);
    scoreNextGeneralSongLabel.textContent = nextSongLabel || 'Berikutnya';
    scoreNextGeneralSongButton.title = nextSongLabel ? `Berikutnya: ${nextSongLabel}` : 'Partitur berikutnya';
    scoreNextGeneralSongButton.setAttribute('aria-label', scoreNextGeneralSongButton.title);
    scoreImageDialog.scrollTop = 0;
    scoreImageDialog.scrollLeft = 0;
  }

  function moveFullScoreImage(direction) {
    const nextIndex = activeScoreIndex + direction;
    if (nextIndex >= 0 && nextIndex < activeScoreFiles.length) {
      activeScoreIndex = nextIndex;
      renderFullScoreImage();
      return;
    }
    // A zoomed image can be panned freely; crossing into another song is
    // reserved for the explicit previous/next song buttons at the top.
    if (scoreImageZoom > 1.001) return;
    if (direction > 0 && scoreImageMode === 'score' && nextIndex >= activeScoreFiles.length) {
      const nextSongIndex = findNextGeneralSongIndex();
      if (nextSongIndex >= 0) {
        introGeneralNavigationActive = true;
        openGeneralSongScoreAt(nextSongIndex);
      }
      return;
    }
    if (direction < 0 && scoreImageMode === 'score' && nextIndex < 0) {
      const previousSongIndex = findPreviousGeneralSongIndex();
      if (previousSongIndex >= 0) {
        introGeneralNavigationActive = true;
        const previousSong = currentPreviewSongs[previousSongIndex];
        const instrument = findDefaultScoreInstrument(previousSong);
        const previousPages = previousSong?.images?.[instrument] || [];
        openGeneralSongScoreAt(previousSongIndex, previousPages.length - 1);
      }
    }
  }

  function findDefaultScoreInstrument(song) {
    const images = song && song.images && typeof song.images === 'object' ? song.images : {};
    const names = Object.keys(images).filter((name) => Array.isArray(images[name])
      && images[name].some((file) => scoreImageCandidates(file).length));
    if (preferredInstrument) {
      const preferred = names.find((name) => normalize(name) === normalize(preferredInstrument));
      if (preferred) return preferred;
    }
    return names.find((name) => name.trim().toLowerCase() === 'partitur')
      || names.find((name) => name.trim().toLowerCase() === 'general')
      || names[0]
      || '';
  }

  function saveInstrumentProfile(value, userName) {
    preferredInstrument = String(value || '').trim();
    preferredUserName = String(userName || '').trim();
    try {
      if (preferredInstrument) localStorage.setItem(INSTRUMENT_PROFILE_KEY, preferredInstrument);
      else localStorage.removeItem(INSTRUMENT_PROFILE_KEY);
      if (preferredUserName) localStorage.setItem(PROFILE_USER_NAME_KEY, preferredUserName);
      else localStorage.removeItem(PROFILE_USER_NAME_KEY);
    } catch (error) {
      console.warn('Profil tidak dapat disimpan di perangkat ini:', error);
      return false;
    }
    instrumentProfileButton.title = preferredInstrument ? `Profil: ${preferredInstrument}` : 'Profil';

    if (currentPreviewSong) {
      const instrument = findDefaultScoreInstrument(currentPreviewSong);
      if (instrument && scoreImageDialog.open && scoreImageMode === 'score') {
        openFullScoreImage(instrument, 0, true);
      } else if (instrument && !scoreSection.hidden) {
        openScoreInstrument(instrument);
      }
    }
    return true;
  }

  function formatScoreSongLabel(song) {
    if (!song) return '';
    return [song.category, song.number, song.title]
      .map((part) => String(part || '').trim())
      .filter(Boolean)
      .join(' ');
  }

  function findNextGeneralSongIndex() {
    const startIndex = introGeneralSongIndex >= 0 ? introGeneralSongIndex : currentSongIndex;
    const nextIndex = startIndex + 1;
    return nextIndex < currentPreviewSongs.length ? nextIndex : -1;
  }

  function findPreviousGeneralSongIndex() {
    const startIndex = introGeneralSongIndex >= 0 ? introGeneralSongIndex : currentSongIndex;
    const previousIndex = startIndex - 1;
    return previousIndex >= 0 ? previousIndex : -1;
  }

  function updateGeneralSongPosition() {
    const songIndex = introGeneralSongIndex >= 0 ? introGeneralSongIndex : currentSongIndex;
    const song = currentPreviewSongs[songIndex] || currentPreviewSong;
    if (!introGeneralNavigationActive || !song) {
      scoreGeneralSongPosition.hidden = true;
      scoreGeneralSongPosition.textContent = '';
      return;
    }
    const isPreWorship = Boolean(song.preWorship);
    const matchingSongIndexes = currentPreviewSongs.reduce((indexes, item, index) => {
      if (Boolean(item.preWorship) === isPreWorship) indexes.push(index);
      return indexes;
    }, []);
    const position = matchingSongIndexes.indexOf(songIndex) + 1;
    if (!position || !matchingSongIndexes.length) {
      scoreGeneralSongPosition.hidden = true;
      scoreGeneralSongPosition.textContent = '';
      return;
    }
    scoreGeneralSongPosition.textContent = `${isPreWorship ? 'Pra ' : ''}${position}/${matchingSongIndexes.length}`;
    scoreGeneralSongPosition.hidden = false;
  }

  function openPreviousGeneralSong() {
    const previousIndex = findPreviousGeneralSongIndex();
    if (previousIndex < 0) return;
    introGeneralNavigationActive = true;
    openGeneralSongScoreAt(previousIndex);
  }

  function openNextGeneralSong() {
    const nextIndex = findNextGeneralSongIndex();
    if (nextIndex < 0) return;
    introGeneralNavigationActive = true;
    openGeneralSongScoreAt(nextIndex);
  }

  function closeScorePreview() {
    scoreSection.hidden = true;
    closeScorePreviewButton.hidden = true;
    scorePages.hidden = true;
    scoreInstruments.querySelectorAll('.score-instrument-button').forEach((button) => {
      button.setAttribute('aria-pressed', 'false');
    });
    chordModeSelect.value = 'numbers';
    transposeControls.hidden = true;
    renderPreviewMetadata();
    renderSongContent();
  }

  function updateScoreCarouselControls() {
    const pages = scorePages.children;
    if (!pages.length) return;
    const pageIndex = Math.min(pages.length - 1, Math.round(scorePages.scrollLeft / Math.max(1, scorePages.clientWidth)));
    document.getElementById('score-page-position').textContent = `${pageIndex + 1} / ${pages.length}`;
    document.getElementById('score-previous').disabled = pageIndex === 0;
    document.getElementById('score-next').disabled = pageIndex === pages.length - 1;
  }

  function moveScorePage(direction) {
    scorePages.scrollBy({ left: direction * scorePages.clientWidth, behavior: 'smooth' });
  }

  function scoreImageId(file) {
    if (file && typeof file === 'object' && (file.id || file.fileId)) return String(file.id || file.fileId);
    const url = typeof file === 'string' ? file : String((file && file.url) || '');
    return url.match(/[?&]id=([^&]+)/)?.[1] || url.match(/\/d\/([^/]+)/)?.[1] || '';
  }

  function scoreImageCandidates(file) {
    const localUrl = scoreImageLocalUrl(file);
    if (localUrl) return [localUrl];
    const id = scoreImageId(file);
    if (id) {
      const offlineUrl = offlineImageObjectUrls.get(id);
      if (offlineUrl) return [offlineUrl];
    }
    if (file && typeof file === 'object' && file.localCacheKey) {
      const cachedUrl = scheduleImageObjectUrls.get(file.localCacheKey);
      if (cachedUrl) return [cachedUrl];
    }
    const source = typeof file === 'string' ? file : String((file && (file.url || file.dataUrl || file.data)) || '');
    if (/^data:image\//i.test(source)) return [source];
    if (!id) return source ? [source] : [];
    const encodedId = encodeURIComponent(id);
    const candidates = [
      `https://drive.google.com/thumbnail?id=${encodedId}&sz=w2000`,
      `https://lh3.googleusercontent.com/d/${encodedId}=w2000`,
      `https://drive.google.com/uc?export=view&id=${encodedId}`,
      source
    ];
    return [...new Set(candidates.filter(Boolean))];
  }
  function scoreImageLocalUrl(file) {
    if (file && typeof file === 'object' && file.localCacheKey) {
      const cachedUrl = scheduleImageObjectUrls.get(String(file.localCacheKey));
      if (cachedUrl) return cachedUrl;
    }
    const source = typeof file === 'string' ? file : String((file && (file.url || file.dataUrl || file.data)) || '');
    return /^(?:data:image\/|blob:)/i.test(source) ? source : '';
  }
  function scoreImageOnlineCandidates(file) {
    const source = typeof file === 'string' ? file : String((file && (file.url || file.driveUrl)) || '');
    const id = scoreImageId(file);
    if (!id) return source && !/^(?:data:image\/|blob:)/i.test(source) ? [source] : [];
    const encodedId = encodeURIComponent(id);
    return [...new Set([
      `https://drive.google.com/thumbnail?id=${encodedId}&sz=w2000`,
      `https://lh3.googleusercontent.com/d/${encodedId}=w2000`,
      `https://drive.google.com/uc?export=view&id=${encodedId}`,
      source
    ].filter(Boolean))];
  }
  async function resolveScoreImageSource(file) {
    const localUrl = scoreImageLocalUrl(file);
    if (localUrl) return { url: localUrl, source: 'Local' };
    const id = scoreImageId(file);
    if (id) {
      const offlineUrl = await ensureOfflineImageObjectUrl(id);
      if (offlineUrl) return { url: offlineUrl, source: 'Offline' };
    }
    const onlineUrls = scoreImageOnlineCandidates(file);
    return onlineUrls.length ? { url: onlineUrls[0], source: 'Online', candidates: onlineUrls } : null;
  }
  function scoreImageSourceType(file) {
    const localUrl = scoreImageLocalUrl(file);
    if (localUrl) return 'Local';
    const id = scoreImageId(file);
    if (id && (offlineImageObjectUrls.has(id) || offlineImageKeys.has(id))) return 'Offline';
    const source = typeof file === 'string' ? file : String((file && (file.url || file.dataUrl || file.data)) || '');
    return id || /^https?:\/\//i.test(source) ? 'Online' : 'Local';
  }
  function setScoreImageSource(file, source = scoreImageSourceType(file)) {
    if (!scoreImageSource) return;
    scoreImageSource.textContent = source;
    scoreImageSource.dataset.source = source.toLowerCase();
  }

  function populateTransposeKeys() {
    const info = parseKey(selectedPreviewKey);
    const keyRoots = ['C', 'C#', 'Db', 'D', 'D#', 'Eb', 'E', 'F', 'F#', 'Gb', 'G', 'G#', 'Ab', 'A', 'A#', 'Bb', 'B'];
    const options = keyRoots.map((root) => {
      const value = `${root}${info.minor ? 'm' : ''}`;
      return { value, pitch: parseKey(value).pitch };
    });
    transposeKeySelect.replaceChildren(...options.map(({ value }) => new Option(value, value)));
    const currentValue = `${info.root}${info.minor ? 'm' : ''}`;
    transposeKeySelect.value = options.some(({ value }) => value === currentValue)
      ? currentValue
      : (options.find(({ pitch }) => pitch === info.pitch) || options[0]).value;
    selectedPreviewKey = transposeKeySelect.value;
  }

  function parseKey(key) {
    const value = String(key || 'C').replace(/\u266D/g, 'b').replace(/\u266F/g, '#').trim();
    const match = value.match(/^([A-Ga-g])([#b]?)(m)?/);
    if (!match) return { root: 'C', pitch: 0, minor: false };
    const root = `${match[1].toUpperCase()}${match[2]}`;
    const pitches = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
    return { root, pitch: pitches[root] ?? 0, minor: Boolean(match[3]) };
  }

  function normalizeKey(key) {
    const parsed = parseKey(key);
    return `${parsed.root}${parsed.minor ? 'm' : ''}`;
  }

  function scaleFor(key) {
    const parsed = parseKey(key);
    const steps = parsed.minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
    return steps.map((step) => (parsed.pitch + step) % 12);
  }

  function pitchName(pitch, key) {
    const parsed = parseKey(key);
    const flatFamily = prefersFlatFamily(parsed);
    const names = ['C', flatFamily ? 'Db' : 'C#', 'D', flatFamily ? 'Eb' : 'D#', 'E', 'F', flatFamily ? 'Gb' : 'F#', 'G', flatFamily ? 'Ab' : 'G#', 'A', flatFamily ? 'Bb' : 'A#', 'B'];
    return names[((pitch % 12) + 12) % 12];
  }

  function prefersFlatFamily(key) {
    const parsed = typeof key === 'object' && key.root ? key : parseKey(key);
    return ['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Cb'].includes(parsed.root)
      || (parsed.minor && ['D', 'G', 'C', 'F', 'Bb', 'Eb', 'Ab'].includes(parsed.root));
  }

  function spellScaleDegree(degree, key, accidental = '') {
    const parsedKey = parseKey(key);
    const letters = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
    const naturalPitches = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
    const naturalNamesByPitch = { 0: 'C', 2: 'D', 4: 'E', 5: 'F', 7: 'G', 9: 'A', 11: 'B' };
    const rootLetter = parsedKey.root[0];
    const rootIndex = letters.indexOf(rootLetter);
    const letter = letters[(rootIndex + degree - 1) % letters.length];
    const targetPitch = degreePitch(degree, key, accidental);
    if (Object.prototype.hasOwnProperty.call(naturalNamesByPitch, targetPitch)) {
      return naturalNamesByPitch[targetPitch];
    }
    const difference = (targetPitch - naturalPitches[letter] + 12) % 12;
    if (difference === 1 && degree !== 1 && prefersFlatFamily(parsedKey)) {
      return pitchName(targetPitch, key);
    }
    if (difference === 0) return letter;
    if (difference === 1) return `${letter}#`;
    if (difference === 11) return `${letter}b`;
    return pitchName(targetPitch, key);
  }

  function parseNumberChord(token) {
    const match = token.match(/^(-|([b#]?)([1-7])([b#]?))([^/]*?)(?:\/(-|([b#]?)([1-7])([b#]?)))?$/i);
    if (!match) return null;
    const root = match[1] === '-' ? '-' : `${match[2] || match[4] || ''}${match[3]}`;
    const bass = match[6] ? (match[6] === '-' ? '-' : `${match[7] || match[9] || ''}${match[8]}`) : '';
    return {
      root,
      accidental: match[2] || match[4] || '',
      degree: match[3] ? Number(match[3]) : null,
      quality: match[5],
      bass
    };
  }

  function parseLetterChord(token) {
    const match = token.match(/^(-|([A-G])([#b]?))([^/]*)(?:\/(-|([A-G][#b]?)))?$/i);
    if (!match) return null;
    const quality = match[4];
    // Do not treat ordinary words beginning with A-G as chords (for example,
    // "Belum", "ada", and "data" in empty-state messages).
    if (quality && !/^(?:(?:maj|min|m|sus|dim|aug|add|omit|o|M|\+)?(?:2|4|5|6|7|9|11|13)?(?:sus[24])?(?:\([#b]?\d+\))?(?:[#b]?\d+)*)$/i.test(quality)) return null;
    return { root: match[1] === '-' ? '-' : `${match[2].toUpperCase()}${match[3]}`, quality, bass: match[5] === '-' ? '-' : match[6] || '' };
  }

  function degreePitch(degree, key, accidental = '') {
    const scale = scaleFor(key);
    return ((scale[(degree - 1) % 7] + (accidental === '#' ? 1 : accidental === 'b' ? -1 : 0)) % 12 + 12) % 12;
  }

  function numericToLetter(token, key) {
    const chord = parseNumberChord(token);
    if (!chord) return token;
    if (chord.root === '-') {
      const bassMatch = chord.bass.match(/^([b#]?)([1-7])$/);
      const bass = bassMatch ? `/${spellScaleDegree(Number(bassMatch[2]), key, bassMatch[1])}` : chord.bass ? `/${chord.bass}` : '';
      return `-${chord.quality}${bass}`;
    }
    const qualityAliases = { M: 'maj', m: 'm', o: 'dim', '+': 'aug' };
    const quality = chord.quality.replace(/^(M|m|o|\+)/, (alias) => qualityAliases[alias] || alias);
    const root = spellScaleDegree(chord.degree, key, chord.accidental);
    const bassMatch = chord.bass.match(/^([b#]?)([1-7])$/);
    const bass = bassMatch ? `/${spellScaleDegree(Number(bassMatch[2]), key, bassMatch[1])}` : chord.bass === '-' ? '/-' : '';
    return `${root}${quality}${bass}`;
  }

  function letterToNumeric(token, key) {
    const chord = parseLetterChord(token);
    if (!chord) return token;
    if (chord.root === '-') {
      const bass = chord.bass && chord.bass !== '-' ? `/${letterToNumeric(chord.bass, key)}` : chord.bass ? '/-' : '';
      return `-${chord.quality}${bass}`;
    }
    const rootPitch = parseKey(chord.root).pitch;
    const scale = scaleFor(key);
    let degreeText = String((scale.indexOf(rootPitch) + 1) || 1);
    if (scale.includes(rootPitch)) degreeText = String(scale.indexOf(rootPitch) + 1);
    else {
      for (let index = 0; index < scale.length; index += 1) {
        if ((scale[index] + 1) % 12 === rootPitch) { degreeText = `#${index + 1}`; break; }
        if ((scale[index] + 11) % 12 === rootPitch) { degreeText = `b${index + 1}`; break; }
      }
    }
    const bass = chord.bass ? `/${letterToNumeric(chord.bass, key)}` : '';
    return `${degreeText}${chord.quality}${bass}`;
  }

  function transposeLetterChord(token, fromKey, toKey) {
    const chord = parseLetterChord(token);
    if (!chord) return token;
    if (chord.root === '-') {
      return `-${chord.quality}${chord.bass && chord.bass !== '-' ? `/${transposeLetterChord(chord.bass, fromKey, toKey)}` : chord.bass ? '/-' : ''}`;
    }
    const shift = parseKey(toKey).pitch - parseKey(fromKey).pitch;
    const root = pitchName(parseKey(chord.root).pitch + shift, toKey);
    const bass = chord.bass && chord.bass !== '-' ? `/${pitchName(parseKey(chord.bass).pitch + shift, toKey)}` : chord.bass ? '/-' : '';
    return `${root}${chord.quality}${bass}`;
  }

  function mapChordToken(token, mode, fromKey, toKey) {
    if (mode === 'letters') return parseNumberChord(token) ? numericToLetter(token, toKey) : transposeLetterChord(token, fromKey, toKey);
    return parseLetterChord(token) ? letterToNumeric(token, toKey) : token;
  }

  function transformChordLines(fragment, mode, fromKey, toKey) {
    fragment.querySelectorAll('.song-section-body').forEach((body) => {
      if (mode === 'none') {
        // Chords are stored as their own lines. Remove those lines entirely so
        // the lyric lines close up instead of leaving empty chord rows behind.
        const lyricLines = body.textContent.split(/\r?\n/).filter((line) => {
          const tokens = line.trim().split(/\s+/).filter(Boolean);
          return !tokens.length || !tokens.every((token) => parseNumberChord(token) || parseLetterChord(token));
        });
        body.textContent = lyricLines.join('\n');
        return;
      }
      const lines = body.textContent.split(/(\r?\n)/);
      const rendered = document.createDocumentFragment();
      lines.forEach((line) => {
        if (/^\r?\n$/.test(line) || !line.trim()) {
          rendered.append(document.createTextNode(line));
          return;
        }
        const tokens = line.trim().split(/\s+/);
        const chordLine = tokens.length > 0 && tokens.every((token) => parseNumberChord(token) || parseLetterChord(token));
        if (!chordLine) {
          rendered.append(document.createTextNode(line));
          return;
        }
        (line.match(/\s+|\S+/g) || []).forEach((part) => {
          if (/^\s+$/.test(part)) {
            rendered.append(document.createTextNode(part));
            return;
          }
          const converted = mapChordToken(part, mode, fromKey, toKey);
          const chord = parseLetterChord(converted);
          const numericChord = !chord && parseNumberChord(converted);
          if (numericChord) {
            const suffix = numericChord.quality.match(/^(13|11|9|7|sus[24])$/)?.[0] || '';
            if (suffix) {
              rendered.append(document.createTextNode(`${numericChord.accidental}${numericChord.degree}`));
              const subscript = document.createElement('sub');
              subscript.className = 'chord-subscript';
              subscript.textContent = suffix;
              rendered.append(subscript, document.createTextNode(numericChord.quality.slice(suffix.length)), document.createTextNode(numericChord.bass ? `/${numericChord.bass}` : ''));
              return;
            }
          }
          if (chord) {
            const suffix = chord.quality.match(/^(13|11|9|7|sus[24])$/)?.[0] || '';
            if (suffix) {
              rendered.append(document.createTextNode(converted.slice(0, chord.root.length)));
              const subscript = document.createElement('sub');
              subscript.className = 'chord-subscript';
              subscript.textContent = suffix;
              rendered.append(subscript, document.createTextNode(chord.quality.slice(suffix.length)), document.createTextNode(chord.bass ? `/${chord.bass}` : ''));
              return;
            }
          }
          rendered.append(document.createTextNode(converted));
        });
      });
      body.replaceChildren(rendered);
    });
  }

  function stepTranspose(amount) {
    const current = parseKey(selectedPreviewKey);
    selectedPreviewKey = `${pitchName(current.pitch + amount, selectedPreviewKey)}${current.minor ? 'm' : ''}`;
    populateTransposeKeys();
    renderPreviewMetadata();
    renderSongContent();
  }

  let referenceMedia = null;
  let referenceEmbed = false;
  let referenceEmbedPlaying = false;
  let referenceOpenRequestId = 0;
  let referenceDriveObjectUrl = '';
  let referencePlaybackRequestId = 0;
  let referencePopupOpen = false;
  let activeReferenceCacheIds = new Set();
  let referenceDownloadCount = 0;
  let referenceDownloadProgress = null;
  let referenceProgressEstimateTimer = 0;
  let referenceCacheClearGeneration = 0;
  let currentReferenceFileSize = null;
  let currentReferenceIsStreaming = false;
  const referenceMediaRequests = new Map();
  const REFERENCE_CACHE_DB = 'psallo-reference-media-v1';
  const REFERENCE_CACHE_STORE = 'media';
  const REFERENCE_CACHE_WARNING_AT = 300 * 1024 * 1024;
  function updateReferenceLoading(delta) {
    const previousCount = referenceDownloadCount;
    referenceDownloadCount = Math.max(0, referenceDownloadCount + delta);
    if (previousCount === 0 && referenceDownloadCount > 0) referenceDownloadProgress = 0;
    if (referenceDownloadCount === 0) {
      window.clearInterval(referenceProgressEstimateTimer);
      referenceProgressEstimateTimer = 0;
      referenceDownloadProgress = null;
    }
    const indicator = document.getElementById('reference-loading');
    if (!indicator) return;
    indicator.hidden = referenceDownloadCount === 0;
    const label = document.getElementById('reference-loading-text');
    const countLabel = referenceDownloadCount > 1 ? ` ${referenceDownloadCount} referensi` : ' referensi';
    label.textContent = referenceDownloadCount ? `Mengunduh${countLabel}…${referenceDownloadProgress === null ? '' : ` ${referenceDownloadProgress}%`}` : 'Mengunduh referensi…';
  }
  function updateReferenceLoadingProgress(percent) {
    if (!referenceDownloadCount) return;
    window.clearInterval(referenceProgressEstimateTimer);
    referenceProgressEstimateTimer = 0;
    referenceDownloadProgress = Math.max(referenceDownloadProgress || 0, Math.max(0, Math.min(100, Math.floor(percent))));
    updateReferenceLoading(0);
  }
  function resetReferenceLoadingProgress() {
    window.clearInterval(referenceProgressEstimateTimer);
    referenceProgressEstimateTimer = 0;
    referenceDownloadProgress = 0;
    updateReferenceLoading(0);
  }
  function estimateReferenceLoadingProgress(targetPercent) {
    window.clearInterval(referenceProgressEstimateTimer);
    const target = Math.max(referenceDownloadProgress || 0, Math.min(99, Math.floor(targetPercent)));
    referenceProgressEstimateTimer = window.setInterval(() => {
      if (!referenceDownloadCount || referenceDownloadProgress >= target) {
        window.clearInterval(referenceProgressEstimateTimer);
        referenceProgressEstimateTimer = 0;
        return;
      }
      referenceDownloadProgress += 1;
      updateReferenceLoading(0);
    }, 20);
  }
  function openReferenceCacheDb() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(REFERENCE_CACHE_DB, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(REFERENCE_CACHE_STORE)) request.result.createObjectStore(REFERENCE_CACHE_STORE, { keyPath: 'fileId' });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Penyimpanan referensi tidak tersedia.'));
    });
  }
  async function readReferenceCache(fileId) {
    const db = await openReferenceCacheDb();
    return new Promise((resolve, reject) => {
      const request = db.transaction(REFERENCE_CACHE_STORE, 'readonly').objectStore(REFERENCE_CACHE_STORE).get(String(fileId));
      request.onsuccess = () => { db.close(); resolve(request.result || null); };
      request.onerror = () => { db.close(); reject(request.error); };
    });
  }
  async function listReferenceCache() {
    const db = await openReferenceCacheDb();
    return new Promise((resolve, reject) => {
      const request = db.transaction(REFERENCE_CACHE_STORE, 'readonly').objectStore(REFERENCE_CACHE_STORE).getAll();
      request.onsuccess = () => { db.close(); resolve(request.result || []); };
      request.onerror = () => { db.close(); reject(request.error); };
    });
  }
  function formatReferenceCacheSize(bytes) {
    if (!bytes) return '0 MB';
    if (bytes < 1024 * 1024) return `${Math.ceil(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(bytes >= 10 * 1024 * 1024 ? 0 : 1)} MB`;
  }
  async function updateReferenceCacheUsage() {
    const usage = document.getElementById('reference-cache-usage');
    const warning = document.getElementById('reference-cache-warning');
    if (!usage || !warning) return;
    try {
      const entries = await listReferenceCache();
      const total = entries.reduce((sum, entry) => sum + (entry.blob instanceof Blob ? entry.blob.size : 0), 0);
      const currentSize = currentReferenceFileSize === null ? (currentReferenceIsStreaming ? 'Streaming' : '—') : formatReferenceCacheSize(currentReferenceFileSize);
      usage.textContent = `${currentSize} / ${formatReferenceCacheSize(total)}`;
      usage.title = 'Ukuran referensi yang diputar / total cache Referensi tersimpan';
      warning.hidden = total < REFERENCE_CACHE_WARNING_AT;
    } catch (error) {
      usage.textContent = 'Cache referensi: tidak dapat dibaca';
      warning.hidden = true;
    }
  }
  async function writeReferenceCache(entry) {
    const db = await openReferenceCacheDb();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(REFERENCE_CACHE_STORE, 'readwrite');
      transaction.objectStore(REFERENCE_CACHE_STORE).put(entry);
      transaction.oncomplete = () => { db.close(); resolve(); };
      transaction.onerror = () => { db.close(); reject(transaction.error); };
      transaction.onabort = () => { db.close(); reject(transaction.error || new Error('Penyimpanan referensi penuh.')); };
    });
  }
  async function deleteReferenceCache(fileId) {
    const db = await openReferenceCacheDb();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(REFERENCE_CACHE_STORE, 'readwrite');
      transaction.objectStore(REFERENCE_CACHE_STORE).delete(String(fileId));
      transaction.oncomplete = () => { db.close(); resolve(); };
      transaction.onerror = () => { db.close(); reject(transaction.error); };
    });
  }
  async function clearAllReferenceCache() {
    const db = await openReferenceCacheDb();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(REFERENCE_CACHE_STORE, 'readwrite');
      const request = transaction.objectStore(REFERENCE_CACHE_STORE).openCursor();
      request.onsuccess = () => {
        const cursor = request.result;
        if (!cursor) return;
        const entry = cursor.value;
        if (entry && entry.fileId && entry.blob instanceof Blob) cursor.delete();
        cursor.continue();
      };
      transaction.oncomplete = () => { db.close(); resolve(); };
      transaction.onerror = () => { db.close(); reject(transaction.error); };
      transaction.onabort = () => { db.close(); reject(transaction.error || new Error('Cache referensi gagal dibersihkan.')); };
    });
  }
  async function getReferenceMediaBlob(reference, fileId) {
    try {
      const cached = await readReferenceCache(fileId);
      if (cached && cached.blob instanceof Blob) {
        cached.deleteAfter = 0;
        cached.lastAccessAt = Date.now();
        await writeReferenceCache(cached);
        void updateReferenceCacheUsage();
        return cached.blob;
      }
    } catch (error) {}
    if (referenceMediaRequests.has(fileId)) return referenceMediaRequests.get(fileId);
    updateReferenceLoading(1);
    const cacheGeneration = referenceCacheClearGeneration;
    const request = (async () => {
      try {
        const decode = (base64) => {
          const binary = atob(base64 || '');
          const bytes = new Uint8Array(binary.length);
          for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
          return bytes;
        };
        const downloadDirectlyFromDrive = async (totalBytes, mimeType) => {
          const sourceUrl = reference.url || `https://drive.google.com/open?id=${encodeURIComponent(fileId)}`;
          const response = await fetch(referenceMediaUrl(sourceUrl), { mode: 'cors', credentials: 'omit', cache: 'no-store' });
          if (!response.ok || !response.body) throw new Error('Browser tidak dapat mengakses file Drive langsung.');
          const contentType = (response.headers.get('content-type') || '').toLowerCase();
          if (contentType.includes('text/html')) throw new Error('Drive mengembalikan halaman web, bukan file media.');
          const reader = response.body.getReader();
          const chunks = [];
          let received = 0;
          try {
            while (true) {
              const part = await reader.read();
              if (part.done) break;
              if (!part.value?.length) continue;
              chunks.push(part.value);
              received += part.value.length;
              if (totalBytes > 0) updateReferenceLoadingProgress(received / totalBytes * 100);
            }
          } catch (error) {
            await reader.cancel().catch(() => {});
            throw error;
          }
          if (totalBytes > 0 && received !== totalBytes) throw new Error('Ukuran unduhan Drive tidak sesuai dengan ukuran file.');
          return new Blob(chunks, { type: mimeType || 'application/octet-stream' });
        };
        const downloadViaAppsScriptChunks = async (firstResult, totalBytesHint) => {
          const chunkSize = 4 * 1024 * 1024;
          if (!firstResult && totalBytesHint > 0) estimateReferenceLoadingProgress(Math.min(99, chunkSize / totalBytesHint * 100));
          let result = firstResult || await postScheduleApi('getReferenceMedia', { fileId, clientApp: 'song-book', offset: 0, chunkSize }, 120000);
          let bytes = decode(result.base64);
          const totalBytes = Number(result.totalBytes);
          if (!Number.isFinite(totalBytes) || totalBytes <= 0) {
            updateReferenceLoadingProgress(100);
            return bytes;
          }
          const fullBytes = new Uint8Array(totalBytes);
          fullBytes.set(bytes, Number(result.offset) || 0);
          let received = bytes.length;
          updateReferenceLoadingProgress(received / totalBytes * 100);
          while (received < totalBytes) {
            estimateReferenceLoadingProgress(Math.min(99, (received + Math.min(chunkSize, totalBytes - received)) / totalBytes * 100));
            result = await postScheduleApi('getReferenceMedia', { fileId, clientApp: 'song-book', offset: received, chunkSize }, 120000);
            bytes = decode(result.base64);
            if (!bytes.length) throw new Error('Unduhan Referensi terputus sebelum selesai.');
            fullBytes.set(bytes, Number(result.offset) || received);
            received += bytes.length;
            updateReferenceLoadingProgress(received / totalBytes * 100);
          }
          return fullBytes;
        };
        const metadata = await postScheduleApi('getReferenceMedia', { fileId, clientApp: 'song-book', metadataOnly: true }, 120000);
        const metadataBytes = metadata.base64 ? decode(metadata.base64) : null;
        const metadataTotalBytes = Number(metadata.totalBytes);
        const metadataHasWholeFile = metadataBytes && (!Number.isFinite(metadataTotalBytes) || metadataTotalBytes <= 0 || metadataBytes.length === metadataTotalBytes);
        let blob;
        if (metadataHasWholeFile) {
          // Compatibility with older Apps Script deployments that return the whole file.
          blob = new Blob([metadataBytes], { type: metadata.mimeType || reference.mimeType || 'application/octet-stream' });
          updateReferenceLoadingProgress(100);
        } else {
          try {
            blob = await downloadDirectlyFromDrive(Number(metadata.totalBytes) || 0, metadata.mimeType);
          } catch (error) {
            resetReferenceLoadingProgress();
            blob = new Blob([await downloadViaAppsScriptChunks(metadata.base64 ? metadata : null, Number(metadata.totalBytes))], { type: metadata.mimeType || reference.mimeType || 'application/octet-stream' });
          }
        }
        try {
          if (cacheGeneration === referenceCacheClearGeneration) await writeReferenceCache({ fileId, fileName: metadata.fileName || reference.fileName || reference.name || '', mimeType: blob.type, blob, lastAccessAt: Date.now(), deleteAfter: 0 });
          void updateReferenceCacheUsage();
        } catch (error) {}
        return blob;
      } finally {
        updateReferenceLoading(-1);
      }
    })();
    referenceMediaRequests.set(fileId, request);
    try { return await request; }
    finally { referenceMediaRequests.delete(fileId); }
  }
  async function preloadReferenceMedia(references) {
    for (const reference of references) {
      const fileId = reference && (reference.id || referenceDriveFileId(reference.url || ''));
      if (!fileId) continue;
      try { await getReferenceMediaBlob(reference, String(fileId)); } catch (error) { console.warn('Referensi Drive gagal disimpan di cache browser:', error.message || error); }
    }
  }
  const referenceSeek = document.getElementById('reference-seek');
  const referenceTime = document.getElementById('reference-time');
  let referenceSeekDuration = 0;
  let referenceSeekInProgress = false;
  let referenceSeekPoll = 0;
  function formatReferenceTime(value) {
    const seconds = Math.max(0, Math.floor(Number(value) || 0));
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainder = String(seconds % 60).padStart(2, '0');
    return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${remainder}` : `${minutes}:${remainder}`;
  }
  function updateReferenceSeek(currentTime, duration) {
    const safeDuration = Number.isFinite(Number(duration)) && Number(duration) > 0 ? Number(duration) : 0;
    const safeTime = Number.isFinite(Number(currentTime)) ? Math.max(0, Number(currentTime)) : 0;
    referenceSeekDuration = safeDuration;
    referenceSeek.disabled = !referenceMedia || !safeDuration;
    referenceSeek.max = String(safeDuration || 0);
    if (referenceSeekInProgress) return;
    referenceSeek.value = String(Math.min(safeTime, safeDuration || safeTime));
    referenceTime.textContent = `${formatReferenceTime(safeTime)} / ${formatReferenceTime(safeDuration)}`;
  }
  function requestReferenceEmbedSeek() {
    if (!referenceEmbed || !referenceMedia) return;
    referenceMedia.contentWindow?.postMessage(JSON.stringify({ event: 'command', func: 'getCurrentTime', args: [] }), '*');
    referenceMedia.contentWindow?.postMessage(JSON.stringify({ event: 'command', func: 'getDuration', args: [] }), '*');
  }
  function bindReferenceNativeSeek(media) {
    const sync = () => updateReferenceSeek(media.currentTime, media.duration);
    ['loadedmetadata', 'durationchange', 'timeupdate', 'seeked'].forEach((eventName) => media.addEventListener(eventName, sync));
    sync();
  }
  referenceSeek.addEventListener('input', () => {
    referenceSeekInProgress = true;
    referenceTime.textContent = `${formatReferenceTime(referenceSeek.value)} / ${formatReferenceTime(referenceSeekDuration)}`;
  });
  referenceSeek.addEventListener('change', () => {
    const targetTime = Math.max(0, Number(referenceSeek.value) || 0);
    referenceSeekInProgress = false;
    if (referenceEmbed && referenceMedia) referenceMedia.contentWindow?.postMessage(JSON.stringify({ event: 'command', func: 'seekTo', args: [targetTime, true] }), '*');
    else if (referenceMedia) referenceMedia.currentTime = targetTime;
    updateReferenceSeek(targetTime, referenceSeekDuration);
  });
  window.addEventListener('message', (event) => {
    if (!referenceEmbed || !referenceMedia || event.source !== referenceMedia.contentWindow) return;
    try {
      const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
      const info = data?.info || {};
      const state = Number(info.playerState);
      if (data?.event === 'infoDelivery') {
        if (Number.isFinite(state)) referenceEmbedPlaying = state === 1;
        const currentTime = Number(info.currentTime);
        const duration = Number(info.duration);
        if (Number.isFinite(currentTime) || Number.isFinite(duration)) updateReferenceSeek(Number.isFinite(currentTime) ? currentTime : referenceSeek.value, Number.isFinite(duration) ? duration : referenceSeekDuration);
      }
    } catch (error) {}
  });
  function referenceDriveFileId(url) {
    try {
      const parsed = new URL(String(url || '').trim());
      const host = parsed.hostname.toLowerCase();
      if (host !== 'drive.google.com' && !host.endsWith('.drive.google.com') && host !== 'drive.usercontent.google.com') return '';
      return parsed.searchParams.get('id') || parsed.pathname.match(/\/(?:file\/d|uc)\/([^/?]+)/i)?.[1] || '';
    } catch (error) { return ''; }
  }
  function referenceMediaUrl(url) {
    const fileId = referenceDriveFileId(url);
    if (!fileId) return String(url || '').trim();
    const resourceKey = new URL(String(url).trim()).searchParams.get('resourcekey');
    return `https://drive.usercontent.google.com/download?id=${encodeURIComponent(fileId)}&export=download&confirm=t${resourceKey ? `&resourcekey=${encodeURIComponent(resourceKey)}` : ''}`;
  }
  async function driveReferenceMediaType(url) {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 4000);
    try {
      const response = await fetch(referenceMediaUrl(url), { method: 'HEAD', mode: 'cors', signal: controller.signal });
      const contentType = (response.headers.get('content-type') || '').split(';', 1)[0].trim().toLowerCase();
      if (response.ok && contentType.startsWith('audio/')) return 'audio';
      if (response.ok && contentType.startsWith('video/')) return 'video';
    } catch (error) {
    } finally {
      window.clearTimeout(timeout);
    }
    return '';
  }
  function referenceMediaType(url) {
    const value = String(url || '').trim();
    if (/^(?:https?:\/\/)?(?:[\w-]+\.)?(?:youtube\.com|youtu\.be|vimeo\.com)\//i.test(value)) return 'embed';
    if (referenceDriveFileId(value)) return 'drive';
    const path = (() => { try { return new URL(value).pathname.toLowerCase(); } catch (error) { return value.toLowerCase(); } })();
    if (/\.(?:mp3|wav|m4a|aac|flac|ogg|oga|opus|wma)(?:$|[?#])/i.test(path)) return 'audio';
    if (/\.(?:mp4|m4v|mov|webm|ogv|avi)(?:$|[?#])/i.test(path)) return 'video';
    return 'external';
  }
  function youtubeReferenceVideoId(url) {
    try {
      const parsed = new URL(String(url || '').trim());
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
      const hostname = parsed.hostname.toLowerCase();
      if (hostname === 'youtu.be' || hostname.endsWith('.youtu.be')) return parsed.pathname.split('/').filter(Boolean)[0] || '';
      if (hostname !== 'youtube.com' && !hostname.endsWith('.youtube.com')) return '';
      return parsed.searchParams.get('v') || parsed.pathname.match(/\/(?:embed|shorts|live)\/([^/?]+)/i)?.[1] || '';
    } catch (error) { return ''; }
  }
  function isSupportedYouTubeReference(url) {
    return Boolean(youtubeReferenceVideoId(url));
  }
  function referenceEmbedUrl(url) {
    const value = String(url || '').trim();
    try {
      const parsed = new URL(value);
      const hostname = parsed.hostname.toLowerCase();
      let videoId = '';
      if (hostname === 'youtu.be' || hostname.endsWith('.youtu.be')) videoId = parsed.pathname.split('/').filter(Boolean)[0] || '';
      else if (hostname === 'youtube.com' || hostname.endsWith('.youtube.com')) {
        videoId = parsed.searchParams.get('v') || parsed.pathname.match(/\/(?:embed|shorts|live)\/([^/?]+)/i)?.[1] || '';
      }
      if (videoId) return 'https://www.youtube.com/embed/' + encodeURIComponent(videoId);
    } catch (error) {}
    const youtube = value.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([^?&/]+)/i);
    if (youtube) return `https://www.youtube.com/embed/${encodeURIComponent(youtube[1])}`;
    const vimeo = value.match(/vimeo\.com\/(?:video\/)?(\d+)/i);
    return vimeo ? `https://player.vimeo.com/video/${vimeo[1]}` : value;
  }
  function openReference(references, title = 'Referensi') {
    const list = (Array.isArray(references) ? references : (String(references || '').trim() ? [{ name: 'YouTube', type: 'link', url: String(references).trim() }] : []))
      .map((reference) => ({ ...reference, url: reference.url || reference.dataUrl || reference.data || '' }));
    if (!list.length) return;
    document.getElementById('reference-title').textContent = title;
    currentReferenceFileSize = null;
    const nextCacheIds = new Set(list.map((reference) => String(reference.id || referenceDriveFileId(reference.url) || '')).filter(Boolean));
    referencePopupOpen = true;
    activeReferenceCacheIds = nextCacheIds;
    void updateReferenceCacheUsage();
    void preloadReferenceMedia(list);
    const requestId = ++referenceOpenRequestId;
    const refDialog = document.getElementById('reference-dialog');
    const tabs = document.getElementById('reference-tabs');
    tabs.replaceChildren();
    list.forEach((reference, index) => {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.className = 'reference-tab';
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-selected', String(index === 0));
      tab.textContent = reference.name || `Referensi ${index + 1}`;
      tab.addEventListener('click', () => {
        tabs.querySelectorAll('.reference-tab').forEach((button, buttonIndex) => button.setAttribute('aria-selected', String(buttonIndex === index)));
        playReferenceEntry(reference, title, requestId);
      });
      tabs.append(tab);
    });
    refDialog.classList.remove('is-minimized');
    const minimizeButton = document.getElementById('reference-minimize');
    minimizeButton.setAttribute('aria-pressed', 'false');
    minimizeButton.setAttribute('aria-label', 'Tampilan ringkas');
    minimizeButton.title = 'Tampilan ringkas';
    refDialog.style.left = '';
    refDialog.style.top = '';
    refDialog.style.right = '';
    refDialog.style.bottom = '';
    refDialog.style.zIndex = '';
    refDialog.style.transform = '';
    showReferenceFloating(refDialog);
    playReferenceEntry(list[0], title, requestId);
  }

  async function playReferenceEntry(reference, title, requestId) {
    const value = String(reference?.url || '').trim();
    if (!value) return;
    const playbackRequestId = ++referencePlaybackRequestId;
    const refDialog = document.getElementById('reference-dialog');
    hideReferenceFloating(refDialog);
    stopReference();
    if (referenceDriveObjectUrl) URL.revokeObjectURL(referenceDriveObjectUrl);
    referenceDriveObjectUrl = '';
    window.clearInterval(referenceSeekPoll);
    referenceSeekPoll = 0;
    const host = document.getElementById('reference-media');
    host.replaceChildren(); referenceMedia = null; referenceEmbed = false; referenceEmbedPlaying = false;
    currentReferenceFileSize = null;
    currentReferenceIsStreaming = reference?.type !== 'file';
    void updateReferenceCacheUsage();
    referenceSeekInProgress = false;
    updateReferenceSeek(0, 0);
    showReferenceFloating(refDialog);
    const referenceFileName = String(reference.fileName || reference.name || '');
    const referenceFileExtension = referenceFileName.match(/\.([a-z0-9]+)$/i)?.[1]?.toLowerCase() || '';
    const referenceFileAudio = String(reference.mimeType || '').toLowerCase().startsWith('audio/') || /^(mp3|wav|m4a|aac|flac|ogg|oga|opus|wma)$/.test(referenceFileExtension);
    const referenceFileVideo = String(reference.mimeType || '').toLowerCase().startsWith('video/') || /^(mp4|m4v|mov|webm|ogv|avi)$/.test(referenceFileExtension);
    let type = reference.type === 'file'
      ? (reference.mediaType === 'audio' || reference.mediaType === 'video' ? reference.mediaType : referenceFileAudio ? 'audio' : referenceFileVideo ? 'video' : 'drive')
      : (isSupportedYouTubeReference(value) ? 'embed' : referenceMediaType(value));
    if (requestId !== referenceOpenRequestId || playbackRequestId !== referencePlaybackRequestId) return;
    const driveFileId = String(reference.id || referenceDriveFileId(value) || '');
    let mediaSource = value;
    if (driveFileId && reference.type === 'file') {
      referenceTime.textContent = 'Mengunduh referensi…';
      try {
        const blob = await getReferenceMediaBlob(reference, driveFileId);
        if (requestId !== referenceOpenRequestId || playbackRequestId !== referencePlaybackRequestId) return;
        currentReferenceFileSize = blob.size;
        void updateReferenceCacheUsage();
        referenceDriveObjectUrl = URL.createObjectURL(blob);
        mediaSource = referenceDriveObjectUrl;
      } catch (error) {
        const message = /Aksi tidak dikenali:\s*getReferenceMedia/i.test(error.message || '')
          ? 'Backend Apps Script belum diperbarui. Deploy code.gs sebagai New version.'
          : `Gagal mengunduh referensi: ${error.message || 'coba lagi.'}`;
        if (playbackRequestId === referencePlaybackRequestId) referenceTime.textContent = message;
        return;
      }
    }
    if (type === 'embed') {
      const frame = document.createElement('iframe');
      const embedUrl = referenceEmbedUrl(value);
      const originParam = /^https?:$/i.test(location.protocol) ? '&origin=' + encodeURIComponent(location.origin) : '';
      frame.src = embedUrl + (embedUrl.includes('?') ? '&' : '?') + 'autoplay=0&enablejsapi=1&rel=0' + originParam;
      frame.title = title; frame.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; frame.referrerPolicy = 'strict-origin-when-cross-origin'; frame.allowFullscreen = true;
      frame.addEventListener('load', () => {
        frame.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 'songbook-reference', channel: 'songbook-reference' }), '*');
        frame.contentWindow?.postMessage(JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onStateChange'] }), '*');
        requestReferenceEmbedSeek();
        window.clearInterval(referenceSeekPoll);
        referenceSeekPoll = window.setInterval(requestReferenceEmbedSeek, 500);
      });
      referenceMedia = frame; referenceEmbed = true; referenceEmbedPlaying = false; host.append(frame);
    } else if (type === 'audio' || type === 'video' || type === 'drive') {
      const initialType = type === 'drive' ? 'video' : type;
      referenceMedia = document.createElement(initialType === 'audio' ? 'audio' : 'video');
      referenceMedia.src = driveFileId && reference.type === 'file' ? mediaSource : referenceMediaUrl(value); referenceMedia.controls = true; referenceMedia.autoplay = false; referenceMedia.preload = 'metadata';
      if (initialType === 'video') referenceMedia.playsInline = true;
      if (driveFileId && reference.type === 'file') referenceMedia.addEventListener('error', () => { referenceTime.textContent = `File referensi tidak didukung (kode ${referenceMedia.error?.code || '?'})`; }, { once: true });
      host.append(referenceMedia);
      bindReferenceNativeSeek(referenceMedia);
    } else {
      const frame = document.createElement('iframe');
      frame.src = value;
      frame.title = reference.name || title;
      frame.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.allowFullscreen = true;
      referenceMedia = frame;
      referenceEmbed = false;
      host.append(frame);
    }
    document.getElementById('reference-title').textContent = title;
    const nativeControlsEnabled = referenceEmbed || typeof referenceMedia?.play === 'function';
    document.getElementById('reference-play').disabled = !nativeControlsEnabled;
    document.getElementById('reference-pause').disabled = !nativeControlsEnabled;
    document.getElementById('reference-stop').disabled = !nativeControlsEnabled;
    showReferenceFloating(refDialog);
  }
  function stopReference() { if (!referenceMedia) return; if (referenceEmbed) referenceMedia.contentWindow?.postMessage(JSON.stringify({ event: 'command', func: 'stopVideo', args: [] }), '*'); else if (typeof referenceMedia.pause === 'function') { referenceMedia.pause(); if ('currentTime' in referenceMedia) referenceMedia.currentTime = 0; } referenceEmbedPlaying = false; updateReferenceSeek(0, referenceSeekDuration); }
  function moveReferenceElement(element, parent) {
    if (element.parentElement === parent) return;
    if (typeof parent.moveBefore === 'function') parent.moveBefore(element, null);
    else parent.append(element);
  }
  function placeReferenceLayer(element) {
    const dialogs = [...document.querySelectorAll('dialog[open]')];
    moveReferenceElement(element, dialogs[dialogs.length - 1] || document.body);
  }
  function showReferenceFloating(element) {
    element.hidden = false;
    placeReferenceLayer(element);
  }
  function hideReferenceFloating(element) {
    element.hidden = true;
    moveReferenceElement(element, document.body);
  }
  function closeReference() {
    referenceOpenRequestId++;
    referencePlaybackRequestId++;
    referencePopupOpen = false;
    activeReferenceCacheIds = new Set();
    stopReference();
    if (referenceDriveObjectUrl) URL.revokeObjectURL(referenceDriveObjectUrl);
    referenceDriveObjectUrl = '';
    window.clearInterval(referenceSeekPoll);
    referenceSeekPoll = 0;
    const refDialog = document.getElementById('reference-dialog');
    refDialog.classList.remove('is-minimized');
    hideReferenceFloating(refDialog);
  }

  function openPreviewAt(index) {
    if (index < 0 || index >= currentPreviewSongs.length) return;
    openSong(currentPreviewSongs[index], currentPreviewSongs, index, true, currentPreviewFromCollection);
  }

  document.getElementById('preview-add-to-schedule').addEventListener('click', () => {
    if (!currentPreviewSong || !activeScheduleId) return;
    addSongToSchedule(currentPreviewSong.id);
  });
  document.getElementById('preview-add-to-my-songs').addEventListener('click', () => {
    if (currentPreviewSong) addSongToMySongs(currentPreviewSong, currentPreviewSong.id);
  });
  document.getElementById('preview-reference').addEventListener('click', (event) => {
    let references = [];
    try { references = JSON.parse(event.currentTarget.dataset.references || '[]'); } catch (error) {}
    openReference(references, document.getElementById('dialog-title').textContent);
  });
  document.getElementById('reference-close').addEventListener('click', closeReference);
  document.getElementById('clear-reference-cache').addEventListener('click', async () => {
    const button = document.getElementById('clear-reference-cache');
    button.disabled = true;
    try {
      referenceCacheClearGeneration++;
      referencePlaybackRequestId++;
      stopReference();
      if (referenceDriveObjectUrl) URL.revokeObjectURL(referenceDriveObjectUrl);
      referenceDriveObjectUrl = '';
      if (referenceMedia && !referenceEmbed && typeof referenceMedia.pause === 'function') {
        referenceMedia.pause();
        referenceMedia.removeAttribute('src');
        referenceMedia.load?.();
      }
      document.getElementById('reference-media').replaceChildren();
      referenceMedia = null;
      referenceEmbed = false;
      currentReferenceFileSize = null;
      currentReferenceIsStreaming = false;
      window.clearInterval(referenceSeekPoll);
      referenceSeekPoll = 0;
      document.getElementById('reference-play').disabled = true;
      document.getElementById('reference-pause').disabled = true;
      document.getElementById('reference-stop').disabled = true;
      updateReferenceSeek(0, 0);
      await clearAllReferenceCache();
      await updateReferenceCacheUsage();
    } catch (error) {
      window.alert(`Cache referensi gagal dibersihkan: ${error.message || 'coba lagi.'}`);
    } finally {
      button.disabled = false;
    }
  });
  document.getElementById('reference-stop').addEventListener('click', stopReference);
  document.getElementById('reference-play').addEventListener('click', () => {
    if (!referenceMedia) return;
    if (referenceEmbed) { referenceEmbedPlaying = true; referenceMedia.contentWindow?.postMessage(JSON.stringify({ event: 'command', func: 'playVideo', args: [] }), '*'); }
    else if (typeof referenceMedia.play === 'function') referenceMedia.play().catch(() => {});
  });
  document.getElementById('reference-pause').addEventListener('click', () => {
    if (!referenceMedia) return;
    if (referenceEmbed) { referenceEmbedPlaying = false; referenceMedia.contentWindow?.postMessage(JSON.stringify({ event: 'command', func: 'pauseVideo', args: [] }), '*'); }
    else if (typeof referenceMedia.pause === 'function') referenceMedia.pause();
  });
  document.getElementById('reference-minimize').addEventListener('click', () => {
    const refDialog = document.getElementById('reference-dialog');
    const isMinimized = !refDialog.classList.contains('is-minimized');
    refDialog.classList.toggle('is-minimized', isMinimized);
    const button = document.getElementById('reference-minimize');
    button.setAttribute('aria-pressed', String(isMinimized));
    button.setAttribute('aria-label', isMinimized ? 'Tampilan lengkap' : 'Tampilan ringkas');
    button.title = isMinimized ? 'Tampilan lengkap' : 'Tampilan ringkas';
    if (!isMinimized) {
      refDialog.style.left = '';
      refDialog.style.top = '';
      refDialog.style.right = '';
      refDialog.style.bottom = '';
      refDialog.style.transform = '';
      showReferenceFloating(refDialog);
      return;
    }
    showReferenceFloating(refDialog);
  });
  const referenceHeader = document.querySelector('#reference-dialog .reference-header');
  let referenceDrag = null;
  referenceHeader.addEventListener('pointerdown', (event) => {
    const refDialog = document.getElementById('reference-dialog');
    if (refDialog.hidden || !refDialog.classList.contains('is-minimized') || event.target.closest('button, input')) return;
    const rect = refDialog.getBoundingClientRect();
    refDialog.style.left = rect.left + 'px';
    refDialog.style.top = rect.top + 'px';
    refDialog.style.right = 'auto';
    refDialog.style.bottom = 'auto';
    refDialog.style.transform = 'none';
    referenceDrag = { id: event.pointerId, x: event.clientX, y: event.clientY, left: rect.left, top: rect.top };
    referenceHeader.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  referenceHeader.addEventListener('pointermove', (event) => {
    if (!referenceDrag || event.pointerId !== referenceDrag.id) return;
    const refDialog = document.getElementById('reference-dialog');
    const maxLeft = Math.max(0, window.innerWidth - refDialog.offsetWidth);
    const maxTop = Math.max(0, window.innerHeight - refDialog.offsetHeight);
    refDialog.style.left = Math.max(0, Math.min(maxLeft, referenceDrag.left + event.clientX - referenceDrag.x)) + 'px';
    refDialog.style.top = Math.max(0, Math.min(maxTop, referenceDrag.top + event.clientY - referenceDrag.y)) + 'px';
  });
  referenceHeader.addEventListener('pointerup', (event) => {
    if (referenceDrag && event.pointerId === referenceDrag.id) {
      referenceHeader.releasePointerCapture(event.pointerId);
      referenceDrag = null;
    }
  });
  referenceHeader.addEventListener('pointercancel', () => { referenceDrag = null; });
  const referenceTopLayerObserver = new MutationObserver((mutations) => {
    if (!mutations.some((mutation) => mutation.target instanceof HTMLDialogElement)) return;
    const refDialog = document.getElementById('reference-dialog');
    if (!refDialog.hidden) placeReferenceLayer(refDialog);
  });
  referenceTopLayerObserver.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });

  document.getElementById('close-dialog').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => document.body.classList.remove('song-reader-open'));
  dialog.addEventListener('cancel', (event) => event.preventDefault());
  document.getElementById('close-score-image').addEventListener('click', () => {
    const returnTarget = scoreImageReturnTarget;
    scoreImageDialog.close();
    if (returnTarget === 'schedule' && viewedScheduleId) {
      const scheduleId = viewedScheduleId;
      window.requestAnimationFrame(() => renderScheduleView(scheduleId));
      if (!scheduleViewDialog.open) {
        scheduleViewDialog.showModal();
        document.body.classList.add('schedule-view-open');
      }
    }
  });
  scoreImageDialog.addEventListener('cancel', (event) => event.preventDefault());
  scoreImageDialog.addEventListener('close', () => {
    syncNativeSystemBars(false);
    const returnToLyrics = scoreViewerFromList && currentPreviewSong;
    const lyricSong = currentPreviewSong;
    const lyricQueue = currentPreviewSongs;
    const lyricIndex = currentSongIndex;
    const lyricFromCollection = currentPreviewFromCollection;
    window.clearTimeout(scoreControlsHideTimer);
    scoreControlsHideTimer = 0;
    scoreImageDialog.classList.remove('controls-hidden');
    scoreImageDialog.classList.remove('instrument-controls-hidden');
    scoreImageInstruments.hidden = true;
    scoreImageReferenceButton.hidden = true;
    setScoreImageSource(null, 'Online');
    scoreKeyWatermark.hidden = true;
    scoreKeyWatermarkValue.textContent = '';
    delete scoreKeyWatermark.dataset.renderSignature;
    scoreImageMode = 'score';
    activeWorshipKeyWatermarkEnabled = false;
    activeWorshipKeyWatermarkSettings = null;
    scoreViewerFromList = false;
    activeScheduleIntro = null;
    scoreImageReturnTarget = 'lyrics';
    introGeneralNavigationActive = false;
    introGeneralSongIndex = -1;
    scoreIntroBackButton.hidden = true;
    scorePreviousGeneralSongButton.hidden = true;
    scoreGeneralSongPosition.hidden = true;
    scoreNextGeneralSongButton.hidden = true;
    chordModeSelect.value = 'numbers';
    transposeControls.hidden = true;
    if (returnToLyrics && lyricSong) {
      scoreViewerFromList = false;
      openSong(lyricSong, lyricQueue, lyricIndex, true, lyricFromCollection);
    }
  });
  scoreImagePrevious.addEventListener('click', () => moveFullScoreImage(-1));
  scoreImageNext.addEventListener('click', () => moveFullScoreImage(1));
  scoreImageReferenceButton.addEventListener('click', () => {
    const references = getSongReferences(currentPreviewSong);
    if (!references.length) return;
    openReference(references, formatScoreSongLabel(currentPreviewSong) || 'Referensi');
  });
  scoreImageInstruments.addEventListener('click', (event) => {
    const button = event.target.closest('.score-image-instrument-button');
    if (button) openFullScoreImage(button.dataset.instrument, 0, true);
  });
  scoreIntroBackButton.addEventListener('click', () => {
    if (scoreImageMode === 'score') {
      const intro = activeScheduleIntro || currentPreviewSong?.scheduleIntro;
      if (intro) showScheduleIntroInScoreViewer(intro);
      return;
    }
    const instrument = findDefaultScoreInstrument(currentPreviewSong);
    if (instrument) {
      introGeneralNavigationActive = true;
      introGeneralSongIndex = currentSongIndex;
      openFullScoreImage(instrument, 0, true);
      return;
    }
    if (currentPreviewSong) {
      const song = currentPreviewSong;
      const queue = currentPreviewSongs;
      const index = currentSongIndex;
      scoreImageDialog.close();
      openSong(song, queue, index, true, currentPreviewFromCollection);
    }
  });
  scoreNextGeneralSongButton.addEventListener('click', openNextGeneralSong);
  scorePreviousGeneralSongButton.addEventListener('click', openPreviousGeneralSong);
  fullScoreImage.addEventListener('error', () => {
    const urls = JSON.parse(fullScoreImage.dataset.candidates || '[]');
    const attempt = Number(fullScoreImage.dataset.attempt || 0) + 1;
    fullScoreImage.dataset.attempt = String(attempt);
    if (attempt < urls.length) fullScoreImage.src = urls[attempt];
  });
  fullScoreImage.addEventListener('click', showScoreImageControls);
  scoreImageDialog.addEventListener('touchstart', (event) => {
    showScoreImageControls();
    if (event.target.closest('button, .score-image-instruments')) return;
    if (event.touches.length === 2) {
      event.preventDefault();
      const first = event.touches[0];
      const second = event.touches[1];
      scoreImagePinchStart = {
        distance: Math.hypot(second.clientX - first.clientX, second.clientY - first.clientY),
        zoom: scoreImageZoom,
        panX: scoreImagePanX,
        panY: scoreImagePanY,
        focusX: (first.clientX + second.clientX) / 2,
        focusY: (first.clientY + second.clientY) / 2
      };
      scoreImagePanStart = null;
      scoreSwipeStart = null;
      return;
    }
    if (event.touches.length !== 1) return;
    const touch = event.touches[0];
    if (scoreImageZoom > 1.001 && event.target === fullScoreImage) {
      event.preventDefault();
      scoreImagePanStart = { x: touch.clientX, y: touch.clientY, panX: scoreImagePanX, panY: scoreImagePanY };
      scoreSwipeStart = null;
    } else if (scoreImageZoom <= 1.001) {
      scoreSwipeStart = { x: touch.clientX, y: touch.clientY };
    }
  }, { passive: false });
  scoreImageDialog.addEventListener('touchmove', (event) => {
    if (scoreImagePinchStart && event.touches.length === 2) {
      event.preventDefault();
      const first = event.touches[0];
      const second = event.touches[1];
      const distance = Math.hypot(second.clientX - first.clientX, second.clientY - first.clientY);
      const centerX = (first.clientX + second.clientX) / 2;
      const centerY = (first.clientY + second.clientY) / 2;
      const start = scoreImagePinchStart;
      const zoom = Math.max(1, Math.min(5, start.zoom * distance / Math.max(start.distance, 1)));
      const viewportWidth = scoreImageDialog.clientWidth || window.innerWidth;
      const viewportHeight = scoreImageDialog.clientHeight || window.innerHeight;
      const imageFocusX = (start.focusX - viewportWidth / 2 - start.panX) / start.zoom;
      const imageFocusY = (start.focusY - viewportHeight / 2 - start.panY) / start.zoom;
      setScoreImageZoom(
        zoom,
        centerX - viewportWidth / 2 - imageFocusX * zoom,
        centerY - viewportHeight / 2 - imageFocusY * zoom
      );
      return;
    }
    if (scoreImagePanStart && event.touches.length === 1 && scoreImageZoom > 1.001) {
      event.preventDefault();
      const touch = event.touches[0];
      setScoreImageZoom(scoreImageZoom, scoreImagePanStart.panX + touch.clientX - scoreImagePanStart.x, scoreImagePanStart.panY + touch.clientY - scoreImagePanStart.y);
    }
  }, { passive: false });
  scoreImageDialog.addEventListener('click', showScoreImageControls);
  scoreImageDialog.addEventListener('touchend', (event) => {
    if (scoreImagePinchStart) {
      if (event.touches.length < 2) {
        scoreImagePinchStart = null;
        scoreSwipeStart = null;
        scoreImagePanStart = event.touches.length === 1 && scoreImageZoom > 1.001
          ? { x: event.touches[0].clientX, y: event.touches[0].clientY, panX: scoreImagePanX, panY: scoreImagePanY }
          : null;
      }
      return;
    }
    if (scoreImagePanStart) {
      if (!event.touches.length) scoreImagePanStart = null;
      return;
    }
    if (!scoreSwipeStart || !event.changedTouches.length || scoreImageZoom > 1.001) return;
    const dx = event.changedTouches[0].clientX - scoreSwipeStart.x;
    const dy = event.changedTouches[0].clientY - scoreSwipeStart.y;
    scoreSwipeStart = null;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.25) moveFullScoreImage(dx < 0 ? 1 : -1);
  }, { passive: false });
  scoreImageDialog.addEventListener('touchcancel', () => {
    scoreSwipeStart = null;
    scoreImagePinchStart = null;
    scoreImagePanStart = null;
  }, { passive: true });
  scoreImageDialog.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') showScoreImageControls();
    if (event.key === 'ArrowRight') moveFullScoreImage(1);
    if (event.key === 'ArrowLeft') moveFullScoreImage(-1);
  });
  document.getElementById('previous-song').addEventListener('click', () => openPreviewAt(currentSongIndex - 1));
  document.getElementById('next-song').addEventListener('click', () => openPreviewAt(currentSongIndex + 1));
  chordModeSelect.addEventListener('change', () => {
    transposeControls.hidden = chordModeSelect.value !== 'letters';
    renderPreviewMetadata();
    renderSongContent();
  });
  transposeKeySelect.addEventListener('change', () => {
    selectedPreviewKey = transposeKeySelect.value;
    renderPreviewMetadata();
    renderSongContent();
  });
  document.getElementById('transpose-down').addEventListener('click', () => stepTranspose(-1));
  document.getElementById('transpose-up').addEventListener('click', () => stepTranspose(1));
  scoreInstruments.addEventListener('click', (event) => {
    const button = event.target.closest('.score-instrument-button');
    if (!button) return;
    if (!scoreSection.hidden && button.getAttribute('aria-pressed') === 'true') closeScorePreview();
    else if (currentPreviewSong?.scheduleIntro || currentPreviewSong?.entryId) {
      introGeneralNavigationActive = true;
      introGeneralSongIndex = currentSongIndex;
      openFullScoreImage(button.dataset.instrument, 0, true);
    } else openScoreInstrument(button.dataset.instrument);
  });
  closeScorePreviewButton.addEventListener('click', closeScorePreview);
  scorePages.addEventListener('scroll', updateScoreCarouselControls, { passive: true });
  document.getElementById('score-previous').addEventListener('click', () => moveScorePage(-1));
  document.getElementById('score-next').addEventListener('click', () => moveScorePage(1));
  refreshButton.addEventListener('click', () => {
    if (!readProfileUserName()) {
      openRequiredProfile('memperbarui koleksi lagu');
      return;
    }
    loadSongs(true);
    loadVisibleSongTags(true);
  });
  const aboutProgramDialog = document.getElementById('about-program-dialog');
  document.getElementById('about-program-open').addEventListener('click', () => aboutProgramDialog.showModal());
  document.getElementById('sidebar-about-open').addEventListener('click', () => {
    closeSidebar();
    aboutProgramDialog.showModal();
  });
  document.getElementById('close-about-program').addEventListener('click', () => aboutProgramDialog.close());
  aboutProgramDialog.addEventListener('click', (event) => { if (event.target === aboutProgramDialog) aboutProgramDialog.close(); });
  document.getElementById('create-schedule').addEventListener('click', addSchedule);
  document.getElementById('deactivate-schedule').addEventListener('click', deactivateAllSchedules);
  document.getElementById('share-schedule-open').addEventListener('click', () => {
    if (activeScheduleShare && activeScheduleShare.expiresAt > Date.now()) {
      stopSharing(false);
      return;
    }
    fillShareSchedules();
    document.getElementById('share-result').hidden = true;
    document.getElementById('share-status').textContent = '';
    renderShareButtonState();
    shareDialog.showModal();
  });
  document.getElementById('pull-schedule-open').addEventListener('click', () => { document.getElementById('pull-status').textContent = ''; pullDialog.showModal(); });
  document.querySelector('[data-close-share]').addEventListener('click', () => shareDialog.close());
  document.querySelector('[data-close-pull]').addEventListener('click', () => pullDialog.close());
  document.getElementById('share-schedule-submit').addEventListener('click', shareSelectedSchedule);
  document.getElementById('minimize-share-dialog').addEventListener('click', () => shareDialog.close());
  document.getElementById('share-schedule-options').addEventListener('click', (event) => {
    const choice = event.target.closest('[data-schedule-id]');
    if (!choice) return;
    const select = document.getElementById('share-schedule-select');
    select.value = choice.dataset.scheduleId;
    document.getElementById('share-schedule-picker-label').textContent = choice.textContent;
    document.querySelectorAll('.share-schedule-option').forEach((option) => option.setAttribute('aria-selected', String(option === choice)));
    document.getElementById('share-schedule-picker').open = false;
  });
  document.getElementById('share-schedule-picker').addEventListener('toggle', (event) => {
    const picker = event.currentTarget;
    if (!picker.open) {
      picker.classList.remove('opens-up');
      return;
    }
    const bounds = picker.getBoundingClientRect();
    const spaceBelow = window.innerHeight - bounds.bottom;
    const spaceAbove = bounds.top;
    picker.classList.toggle('opens-up', spaceBelow < Math.min(220, window.innerHeight * 0.35) && spaceAbove > spaceBelow);
  });
  document.getElementById('stop-sharing').addEventListener('click', () => stopSharing(false));
  document.getElementById('pull-schedule-submit').addEventListener('click', pullSharedSchedule);
  document.getElementById('pull-schedule-code').addEventListener('input', (event) => { event.target.value = event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3); });
  scheduleList.addEventListener('click', handleScheduleClick);
  scheduleList.addEventListener('input', handleScheduleInput);
  scheduleViewDialog.addEventListener('click', handleScheduleClick);
  scheduleViewDialog.addEventListener('input', handleScheduleNoteInput);
  scheduleViewList.addEventListener('click', handleScheduleRowClick);
  document.getElementById('close-schedule-view').addEventListener('click', () => scheduleViewDialog.close());
  document.getElementById('refresh-schedule-songs').addEventListener('click', refreshViewedScheduleSongsFromLibrary);
  document.getElementById('start-worship').addEventListener('click', startWorship);
  document.getElementById('toggle-schedule-compact').addEventListener('click', () => {
    const schedule = schedules.find((item) => item.id === viewedScheduleId);
    if (!schedule) return;
    schedule.compactView = !schedule.compactView;
    saveSchedules();
    renderScheduleView(schedule.id);
  });
  keyWatermarkSettingsButton.addEventListener('click', openKeyWatermarkSettings);
  scheduleKeyWatermarkEnabledInput.addEventListener('change', () => {
    const schedule = schedules.find((item) => item.id === viewedScheduleId);
    if (!schedule) return;
    schedule.keyWatermarkEnabled = scheduleKeyWatermarkEnabledInput.checked;
    saveSchedules();
    activeWorshipKeyWatermarkEnabled = Boolean(schedule.keyWatermarkEnabled);
  });
  keyWatermarkControlIds.forEach((name) => document.getElementById(`key-watermark-${name}`).addEventListener('input', updateKeyWatermarkPreview));
  document.querySelectorAll('.key-watermark-slider-toggle:not(.key-watermark-section-toggle):not(.key-watermark-align-toggle)').forEach((button) => {
    button.addEventListener('click', () => {
      const input = document.getElementById(button.getAttribute('aria-controls'));
      if (!input) return;
      const expanded = input.hidden;
      input.hidden = !expanded;
      button.setAttribute('aria-expanded', String(expanded));
      button.classList.toggle('is-expanded', expanded);
      if (expanded) input.focus({ preventScroll: true });
    });
  });
  const textAlignToggle = document.getElementById('key-watermark-text-align-toggle');
  const textAlignOptions = document.getElementById('key-watermark-text-align-options');
  textAlignToggle.addEventListener('click', () => {
    const expanded = textAlignOptions.hidden;
    textAlignOptions.hidden = !expanded;
    textAlignToggle.setAttribute('aria-expanded', String(expanded));
    textAlignToggle.classList.toggle('is-expanded', expanded);
  });
  document.querySelectorAll('input[name="key-watermark-text-align"]').forEach((input) => input.addEventListener('change', () => {
    document.getElementById('key-watermark-text-align-value').textContent = input.value[0].toUpperCase() + input.value.slice(1);
    updateKeyWatermarkPreview();
  }));
  ['key-watermark-show-key', 'key-watermark-show-genre', 'key-watermark-show-note'].forEach((id) => document.getElementById(id).addEventListener('change', (event) => {
    const status = event.target.closest('.key-watermark-check')?.querySelector('.key-watermark-status');
    if (status) status.textContent = event.target.checked ? 'Aktif' : 'Tidak aktif';
    updateKeyWatermarkPreview();
  }));
  ['key', 'genre', 'note'].forEach((prefix) => document.getElementById(`key-watermark-${prefix}-outline-position`).addEventListener('change', updateKeyWatermarkPreview));
  document.getElementById('close-key-watermark').addEventListener('click', () => keyWatermarkDialog.close());
  keyWatermarkForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const settings = saveKeyWatermarkSettings(keyWatermarkSettingsFromForm());
    activeWorshipKeyWatermarkSettings = settings;
    if (viewedScheduleId) {
      const schedule = schedules.find((item) => item.id === viewedScheduleId);
      if (schedule) {
        schedule.keyWatermarkSettings = settings;
        saveSchedules();
        renderScheduleView(schedule.id);
      }
    }
    updateScoreKeyWatermark();
    keyWatermarkDialog.close();
  });
  scheduleViewDialog.addEventListener('close', () => document.body.classList.remove('schedule-view-open'));
  document.getElementById('add-schedule-intro').addEventListener('click', openScheduleIntroForm);
  refreshScheduleIntroButton.addEventListener('click', () => {
    const scheduleId = viewedScheduleId;
    const latestIntro = pendingScheduleIntroUpdates[scheduleId];
    if (!scheduleId || !latestIntro) return;
    scheduleIntros[scheduleId] = latestIntro;
    delete pendingScheduleIntroUpdates[scheduleId];
    persistScheduleIntroCache();
    showScheduleIntro(latestIntro, false);
    scheduleStatus.textContent = 'Intro terbaru berhasil diperbarui di perangkat ini.';
  });
  removeScheduleIntroButton.addEventListener('click', removeScheduleIntro);
  scheduleIntroNameButton.addEventListener('click', () => {
    const schedule = schedules.find((item) => item.id === viewedScheduleId);
    openScheduleIntroImage(scheduleIntros[viewedScheduleId], false, schedule || null);
  });
  document.getElementById('schedule-intro-preview-button').addEventListener('click', () => {
    openScheduleIntroImage(currentPreviewSong && currentPreviewSong.scheduleIntro, true);
  });
  document.getElementById('close-schedule-intro').addEventListener('click', () => scheduleIntroDialog.close());
  const scheduleIntroFileInput = document.getElementById('schedule-intro-file');
  const scheduleIntroCameraInput = document.getElementById('schedule-intro-camera');
  const scheduleIntroCameraDialog = document.getElementById('schedule-intro-camera-dialog');
  const scheduleIntroCameraPreview = document.getElementById('schedule-intro-camera-preview');
  const scheduleIntroCameraStatus = document.getElementById('schedule-intro-camera-status');
  const stopScheduleIntroCamera = () => {
    if (scheduleIntroCameraStream) scheduleIntroCameraStream.getTracks().forEach((track) => track.stop());
    scheduleIntroCameraStream = null;
    scheduleIntroCameraPreview.srcObject = null;
    document.getElementById('take-schedule-intro-photo').disabled = true;
  };
  const openScheduleIntroWebcam = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      document.getElementById('schedule-intro-status').textContent = 'Webcam tidak tersedia. Buka aplikasi melalui HTTPS atau pilih gambar dari perangkat.';
      return;
    }
    scheduleIntroCameraStatus.textContent = 'Meminta izin akses webcam…';
    scheduleIntroCameraDialog.showModal();
    try {
      scheduleIntroCameraStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      if (!scheduleIntroCameraDialog.open) {
        stopScheduleIntroCamera();
        return;
      }
      scheduleIntroCameraPreview.srcObject = scheduleIntroCameraStream;
      await scheduleIntroCameraPreview.play();
      scheduleIntroCameraStatus.textContent = '';
      document.getElementById('take-schedule-intro-photo').disabled = false;
    } catch (error) {
      stopScheduleIntroCamera();
      scheduleIntroCameraStatus.textContent = error.name === 'NotAllowedError'
        ? 'Izin webcam ditolak. Izinkan akses kamera di pengaturan browser.'
        : 'Webcam tidak dapat dibuka. Periksa koneksi kamera atau pilih gambar dari perangkat.';
    }
  };
  document.getElementById('choose-schedule-intro-file').addEventListener('click', () => {
    scheduleIntroCameraInput.value = '';
    capturedScheduleIntroFile = null;
    scheduleIntroFileInput.click();
  });
  document.getElementById('capture-schedule-intro-file').addEventListener('click', () => {
    scheduleIntroFileInput.value = '';
    capturedScheduleIntroFile = null;
    const isMobileDevice = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
    if (isMobileDevice) scheduleIntroCameraInput.click();
    else openScheduleIntroWebcam();
  });
  [scheduleIntroFileInput, scheduleIntroCameraInput].forEach((input) => {
    input.addEventListener('change', () => {
      const otherInput = input === scheduleIntroFileInput ? scheduleIntroCameraInput : scheduleIntroFileInput;
      if (input.files.length) otherInput.value = '';
      const selectedFile = input.files[0] || otherInput.files[0];
      if (selectedFile) capturedScheduleIntroFile = null;
      document.getElementById('schedule-intro-file-name').textContent = selectedFile
        ? selectedFile.name
        : 'Pilih gambar dari perangkat atau ambil foto dengan kamera.';
      document.getElementById('schedule-intro-status').textContent = '';
    });
  });
  document.getElementById('close-schedule-intro-camera').addEventListener('click', () => scheduleIntroCameraDialog.close());
  scheduleIntroCameraDialog.addEventListener('close', stopScheduleIntroCamera);
  document.getElementById('take-schedule-intro-photo').addEventListener('click', () => {
    const video = scheduleIntroCameraPreview;
    if (!video.videoWidth || !video.videoHeight) {
      scheduleIntroCameraStatus.textContent = 'Kamera belum siap. Coba beberapa saat lagi.';
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (!blob) {
        scheduleIntroCameraStatus.textContent = 'Foto tidak dapat diproses. Silakan coba lagi.';
        return;
      }
      capturedScheduleIntroFile = new File([blob], `intro-${Date.now()}.jpg`, { type: 'image/jpeg' });
      scheduleIntroFileInput.value = '';
      scheduleIntroCameraInput.value = '';
      document.getElementById('schedule-intro-file-name').textContent = capturedScheduleIntroFile.name;
      document.getElementById('schedule-intro-status').textContent = '';
      scheduleIntroCameraDialog.close();
    }, 'image/jpeg', 0.88);
  });
  scheduleIntroForm.addEventListener('submit', saveScheduleIntro);
  document.getElementById('confirm-remove-schedule-intro').addEventListener('click', () => finishIntroRemovalConfirmation(true));
  document.getElementById('cancel-remove-schedule-intro').addEventListener('click', () => finishIntroRemovalConfirmation(false));
  document.getElementById('close-remove-schedule-intro').addEventListener('click', () => finishIntroRemovalConfirmation(false));
  removeScheduleIntroDialog.addEventListener('close', () => {
    if (resolveIntroRemovalConfirmation) finishIntroRemovalConfirmation(false);
  });
  document.getElementById('delete-viewed-schedule').addEventListener('click', () => {
    const schedule = schedules.find((item) => item.id === viewedScheduleId);
    confirmScheduleDeletion(schedule);
  });
  document.getElementById('confirm-delete-schedule').addEventListener('click', () => finishScheduleDeletion(true));
  document.getElementById('cancel-delete-schedule').addEventListener('click', () => finishScheduleDeletion(false));
  document.getElementById('close-delete-schedule').addEventListener('click', () => finishScheduleDeletion(false));
  deleteScheduleDialog.addEventListener('close', () => { pendingScheduleDeletionId = ''; });
  songList.addEventListener('click', handleCollectionClick);
  songList.addEventListener('scroll', () => {
    if (!collectionVirtualMode || collectionWindowFrame) return;
    collectionWindowFrame = window.requestAnimationFrame(() => {
      collectionWindowFrame = 0;
      updateCollectionVirtualWindow();
    });
  }, { passive: true });
  scheduleList.addEventListener('change', handleActiveScheduleChange);
  scheduleList.addEventListener('focusin', (event) => {
    const titleInput = event.target.closest('input.schedule-title-input');
    const schedule = titleInput && schedules.find((item) => item.id === titleInput.closest('.schedule-card')?.dataset.scheduleId);
    scheduleTitleBeforeEdit = schedule ? schedule.title || '' : null;
  });
  scheduleList.addEventListener('change', (event) => {
    const titleInput = event.target.closest('input.schedule-title-input');
    if (!titleInput || scheduleTitleBeforeEdit === null) return;
    const schedule = schedules.find((item) => item.id === titleInput.closest('.schedule-card')?.dataset.scheduleId);
    const previousName = scheduleTitleBeforeEdit;
    scheduleTitleBeforeEdit = null;
    if (!schedule || schedule.title === previousName) return;
    if (saveSchedules()) trackSuccessfulAction('schedule_rename_success', { previousName, scheduleName: schedule.title });
  });
  scheduleList.addEventListener('change', (event) => {
    const dateInput = event.target.closest('input[data-field="date"]');
    if (!dateInput) return;
    saveSchedules();
    renderScheduleTargets();
  });
  // Focus the field immediately on mobile. The collection list stays mounted
  // while search changes only toggle each card's display state.
  searchBox?.addEventListener('pointerdown', (event) => {
    if (event.target === search || event.target === clearSearchButton) {
      search.focus({ preventScroll: true });
    }
  }, { capture: true, passive: true });
  search.addEventListener('input', handleSearchInput);
  clearSearchButton.addEventListener('click', (event) => {
    // The search field lives inside a label, so the browser may focus it as
    // part of the same click. Focus first and give the mobile keyboard a
    // chance to start its viewport transition before rebuilding the full
    // collection list.
    event.preventDefault();
    search.value = '';
    search.focus({ preventScroll: true });
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => handleSearchInput()));
  });
  scheduleList.addEventListener('pointerdown', handleScheduleDragStart);
  scheduleList.addEventListener('pointermove', handleScheduleDragMove);
  scheduleList.addEventListener('pointerup', finishScheduleDrag);
  scheduleList.addEventListener('pointercancel', finishScheduleDrag);
  scheduleViewList.addEventListener('pointerdown', handleScheduleDragStart);
  scheduleViewList.addEventListener('pointermove', handleScheduleDragMove);
  scheduleViewList.addEventListener('pointerup', finishScheduleDrag);
  scheduleViewList.addEventListener('pointercancel', finishScheduleDrag);
  scheduleEditForm.addEventListener('submit', saveScheduleSongEdit);
  scheduleContentInput.addEventListener('input', updateScheduleContentHighlight);
  scheduleContentInput.addEventListener('scroll', updateScheduleContentHighlight, { passive: true });
  document.getElementById('cancel-schedule-edit').addEventListener('click', () => { scheduleEditDialog.close(); editingEntry = null; });
  scheduleEditDialog.addEventListener('cancel', (event) => event.preventDefault());
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && appSidebar.classList.contains('is-open')) {
      event.preventDefault();
      closeSidebar();
      return;
    }
    if (event.key === '/' && !dialog.open && !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
      event.preventDefault();
      search.focus();
    }
    if (dialog.open && !scoreImageDialog.open && event.key === 'ArrowRight') openPreviewAt(currentSongIndex + 1);
    if (dialog.open && !scoreImageDialog.open && event.key === 'ArrowLeft') openPreviewAt(currentSongIndex - 1);
  });
  const resumeOfflineDownload = () => {
    if (!offlineAppEnabled || document.visibilityState !== 'visible') return;
    const now = Date.now();
    if (now - (resumeOfflineDownload.lastRun || 0) < 5000) return;
    resumeOfflineDownload.lastRun = now;
    void downloadAllOfflineImages();
  };
  document.addEventListener('visibilitychange', resumeOfflineDownload);
  window.addEventListener('online', resumeOfflineDownload);
  filters.replaceChildren();
  const initialAppView = currentSidebarOrder()[0] || 'collection';
  activateAppView(initialAppView, { skipInitialLoad: true });
  // Reveal the shell before parsing potentially large local caches so the sidebar
  // remains interactive while data is restored in the next task.
  document.documentElement.classList.remove('app-preload');
  if (offlineAppEnabled) window.setTimeout(() => {
    if (!offlineAppEnabled) return;
    void loadOfflineImageCache();
    void updateOfflineStorageUsage();
  }, 900);
  if (!preferredUserName) openRequiredProfile();
  window.setTimeout(() => {
    loadSchedules();
    renderSchedules();
    restoreActiveScheduleShare();
    const hasCache = loadCachedSongs();
    loadVisibleSongTags();
    if (!hasCache) {
      count.textContent = '0';
      setStatus('Belum ada data lokal. Tekan "Perbarui data" untuk memuat lagu dari database.');
      setSyncStatus('Belum disinkronkan');
      if (initialAppView === 'collection') loadSongs(true, false);
    }
    if (hasCache && isSongCacheOlderThanOneDay(cachedSongsUpdatedAt)) loadSongs(true, false);
    activateAppView(initialAppView);
  }, 50);
})();


