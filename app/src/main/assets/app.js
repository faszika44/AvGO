/* AlternatívGO Android WebView UI. BKK requests are proxied by the native bridge. */
(() => {
  'use strict';

  const FUTAR = 'https://futar.bkk.hu/api/query/v1/ws/otp/api/where/';
  const APP_VERSION = 'V0.2.0';
  const MODE_ORDER = ['Metró', 'Villamos', 'Busz', 'Troli', 'HÉV', 'Vasút', 'Egyéb'];
  const METRO_MODELS = {
    M1: 'Ganz metrószerelvény',
    M2: 'Alstom metrószerelvény',
    M3: 'Felújított Metrowagonmash metrószerelvény',
    M4: 'Önvezető Alstom metrószerelvény'
  };
  const EN = {
    'Magyar': 'Hungarian', 'Angol': 'English', 'Beállítások': 'Settings', 'Általános': 'General',
    'Megjelenés': 'Appearance', 'Nyelv': 'Language', 'Infó': 'Info', 'Tovább': 'Continue',
    'Add meg a BKK FUTÁR API-kulcsodat a folytatáshoz.': 'Enter your BKK FUTÁR API key to continue.',
    'API-kulcs': 'API key', 'API-kulcs szükséges a folytatáshoz.': 'An API key is required to continue.',
    'Megálló kiválasztása': 'Select a stop', 'Válaszd ki, melyik megálló indulásait szeretnéd látni.': 'Choose the stop whose departures you want to see.',
    'Keresés a megállók között…': 'Search stops…', 'Keresés': 'Search', 'Járat': 'Route', 'Megálló': 'Stop',
    'Jármű': 'Vehicle', 'Pályaszám': 'Fleet number', 'Összes': 'All', 'Térkép': 'Map',
    'Teljes napi menetrend': 'Full daily timetable', 'Frissítés': 'Refresh', 'Vissza': 'Back',
    'Nincs indulás a következő 90 percben.': 'No departures in the next 90 minutes.',
    'Adatok betöltése…': 'Loading data…', 'Megállóadatok betöltése…': 'Loading stop data…',
    'Nem sikerült betölteni a megállóadatokat.': 'Could not load stop data.',
    'A BKK FUTÁR API-kulcs megadása kötelező.': 'A BKK FUTÁR API key is required.',
    'Következő indulások': 'Upcoming departures', 'Metró': 'Metro', 'Villamos': 'Tram', 'Busz': 'Bus', 'Troli': 'Trolleybus', 'Vasút': 'Rail', 'HÉV': 'Suburban rail', 'Egyéb': 'Other',
    'Valós idejű előrejelzés': 'Real-time prediction', 'Menetrend szerint': 'Scheduled',
    'Nincs élő járműadat ehhez az induláshoz.': 'No live vehicle data for this departure.',
    'A jármű típusa nem érhető el.': 'Vehicle type is unavailable.', 'Nincs kép ehhez a járműtípushoz.': 'No image for this vehicle type.',
    'Fotó / kredit:': 'Photo / credit:', 'Járat és irány': 'Route and direction', 'BKK-azonosító': 'BKK ID',
    'Rendszám': 'License plate', 'Járműtípus': 'Vehicle type', 'Menetazonosító': 'Trip ID', 'Helyzet': 'Position',
    'A jármű teljes menetrendje': 'Full vehicle timetable', 'Érkezés': 'Arrival', 'Indulás': 'Departure',
    'Várható érkezés': 'Predicted arrival', 'Várható indulás': 'Predicted departure', 'Eltérés / állapot': 'Deviation / status',
    'Napi menetrend': 'Daily timetable', 'Közlekedési mód': 'Transport mode', 'Úticél': 'Destination',
    'Indulási idő': 'Departure time', 'Mai menetrend': "Today's timetable", 'Nincs napi menetrendi adat ehhez a megállóhoz.': 'No daily timetable data for this stop.',
    'Automatikus': 'Automatic', 'Sötét': 'Dark', 'Világos': 'Light', 'Világos mód kezdete': 'Light mode starts',
    'Sötét mód kezdete': 'Dark mode starts', 'Az alkalmazás neve': 'Application name', 'Verzió': 'Version',
    'Fejlesztők': 'Developers', 'Android verzió: V0.1': 'Android version: V0.1',
    'A kiválasztott állomás élő járművei': 'Live vehicles at the selected station', 'Kattints egy járműre a részletekért.': 'Tap a vehicle for details.',
    'Nincs találat.': 'No results.', 'Járathoz tartozó megállók': 'Stops on route', 'Megnyitás': 'Open', 'Bezárás': 'Close',
    'API-kulcs módosítása': 'Change API key', 'Aktuális megálló': 'Current stop', 'Megálló módosítása': 'Change stop',
    'Az indulási idők a FUTÁR-adatokból származnak. A GTFS csak a megálló- és járatjegyzékhez használatos.': 'Departure times come from FUTÁR. GTFS is used only for the stop and route catalogue.',
    'Menetrendi indulás – nincs élő előrejelzés': 'Scheduled departure – no live prediction', 'FUTÁR-előrejelzés': 'FUTÁR prediction',
    'Pályaszám csak akkor található, ha a BKK külön elküldi.': 'A fleet number is searchable only if BKK provides it.',
    'Mai teljes indulási menetrend': "Today's complete departure timetable", 'Járművek': 'Vehicles', 'Peron': 'Platform',
    'Sietés': 'Early', 'Késés': 'Late', 'Menetrend szerinti idő': 'Scheduled time', 'Fotó': 'Photo',
    'Adatforrás: BKK Zrt., CC BY 4.0': 'Data source: BKK Ltd., CC BY 4.0', 'Hiba': 'Error', 'Újrapróbálás': 'Retry'
  };

  const state = {
    apiKey: '', catalog: null, stopGroups: [], selectedStop: null, activeMode: 'Összes',
    departures: [], vehicles: [], dailyRows: [], language: localStorage.getItem('altgo.lang') || 'hu',
    themeMode: localStorage.getItem('altgo.theme') || 'auto', lightStart: localStorage.getItem('altgo.light') || '07:00',
    darkStart: localStorage.getItem('altgo.dark') || '19:00', images: [], refreshing: false, lastUpdated: '',
    activeSettingsTab: 'general', lastDepartureError: ''
  };

  let requestCounter = 0;
  const pendingRequests = new Map();
  window.__nativeResult = (id, payload) => {
    const resolver = pendingRequests.get(String(id));
    if (!resolver) return;
    pendingRequests.delete(String(id));
    resolver(payload);
  };

  function nativeCall(method, ...args) {
    return new Promise((resolve) => {
      const id = String(++requestCounter);
      pendingRequests.set(id, resolve);
      try {
        if (!window.Altgo || typeof window.Altgo[method] !== 'function') {
          pendingRequests.delete(id);
          resolve(JSON.stringify({_nativeError: 'Android native bridge not available.'}));
          return;
        }
        window.Altgo[method](id, ...args);
      } catch (error) {
        pendingRequests.delete(id);
        resolve(JSON.stringify({_nativeError: String(error)}));
      }
    });
  }

  function t(text) {
    return state.language === 'en' ? (EN[text] || text) : text;
  }
  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }
  function normalize(value) {
    return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
  }
  function parseBridgeJson(raw) {
    try {
      const data = JSON.parse(raw);
      if (data && data._nativeError) throw new Error(data._nativeError);
      return data;
    } catch (error) {
      throw new Error(error.message || 'Invalid response');
    }
  }
  function futarUrl(endpoint, params) {
    const query = new URLSearchParams({...params, version: 3, appVersion: 'apiary-1.0', key: state.apiKey});
    return FUTAR + endpoint + '?' + query.toString();
  }
  async function getFutar(endpoint, params) {
    const raw = await nativeCall('requestJson', futarUrl(endpoint, params));
    const data = parseBridgeJson(raw);
    if (data && data.code != null && data.code !== 200) throw new Error(data.text || data.message || `BKK API ${data.code}`);
    return data;
  }
  function displayTime(stamp) {
    if (stamp == null || stamp === '') return '—';
    let value = Number(stamp);
    if (!Number.isFinite(value)) return '—';
    if (value > 1e12) value /= 1000;
    const date = new Date(value * 1000);
    return Number.isNaN(date.getTime()) ? '—' : date.toLocaleTimeString(state.language === 'en' ? 'en-GB' : 'hu-HU', {hour:'2-digit', minute:'2-digit'});
  }
  function localDateCompact() {
    const d = new Date();
    return `${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`;
  }
  function normalizeStopId(id) { return String(id || '').startsWith('BKK_') ? String(id) : `BKK_${id}`; }
  function distanceMeters(a, b) {
    const lat1 = Number(a.lat), lon1 = Number(a.lon), lat2 = Number(b.lat), lon2 = Number(b.lon);
    if (![lat1, lon1, lat2, lon2].every(Number.isFinite)) return 999999;
    return 111000 * Math.hypot(lat1-lat2, (lon1-lon2)*Math.cos(lat1*Math.PI/180));
  }
  function stopMode(stop) {
    const types = (stop.route_types || []).map(String);
    const lines = (stop.routes || []).map(x => String(x).toUpperCase());
    if (types.includes('2') && lines.some(x => x.startsWith('H'))) return 'HÉV';
    if (types.includes('1')) return 'Metró';
    if (types.includes('0')) return 'Villamos';
    if (types.includes('11')) return 'Troli';
    if (types.includes('3')) return 'Busz';
    if (types.includes('2')) return 'Vasút';
    return 'Egyéb';
  }
  function buildStopGroups(stops) {
    const buckets = new Map();
    for (const stop of stops || []) {
      if (!stop.id || String(stop.location_type || '0') !== '0') continue;
      const key = normalize(stop.name);
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(stop);
    }
    const groups = [];
    for (const [key, members] of buckets) {
      const clusters = [];
      for (const stop of members) {
        let target = clusters.find(group => distanceMeters(stop, group[0]) <= 350);
        if (!target) { target = []; clusters.push(target); }
        target.push(stop);
      }
      for (const cluster of clusters) {
        const modes = {};
        for (const stop of cluster) {
          const mode = stopMode(stop);
          (modes[mode] ||= []).push(stop);
        }
        groups.push({id: cluster.map(x=>x.id).join('|'), name: cluster[0].name, stops: cluster, modes});
      }
    }
    return groups.sort((a,b)=>a.name.localeCompare(b.name, state.language === 'en' ? 'en' : 'hu'));
  }
  function getModes(stop) {
    const keys = Object.keys(stop?.modes || {});
    return MODE_ORDER.filter(x => keys.includes(x));
  }

  function applyTheme() {
    let theme = state.themeMode;
    if (theme === 'auto') {
      const now = new Date();
      const current = now.getHours()*60 + now.getMinutes();
      const parse = (s) => { const [h,m] = String(s).split(':').map(Number); return (h||0)*60 + (m||0); };
      const light = parse(state.lightStart), dark = parse(state.darkStart);
      const isLight = light < dark ? (current >= light && current < dark) : (current >= light || current < dark);
      theme = isLight ? 'light' : 'dark';
    }
    document.body.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#dceaf2' : '#071526');
  }

  function renderHeader(subtitle = '') {
    return `<header class="header glass">
      <img class="header-logo" src="alternativgo_icon.png" alt="" />
      <div class="header-brand"><strong>AlternatívGO</strong><small>${escapeHtml(subtitle)}</small></div>
      <button class="icon-btn" aria-label="Search" id="search-open">⌕</button>
      <button class="icon-btn" aria-label="Map" id="map-open">⌖</button>
      <button class="icon-btn" aria-label="Settings" id="settings-open">⚙</button>
    </header>`;
  }
  function showSplash() {
    const splash = document.getElementById('splash');
    const caption = document.getElementById('splash-caption');
    caption.textContent = state.language === 'en' ? 'Budapest public transport, live' : 'Budapesti közlekedés, valós időben';
    splash.style.display = 'flex';
    setTimeout(() => { splash.style.opacity = '0'; setTimeout(() => { splash.style.display = 'none'; showApiScreen(); }, 280); }, 1050);
  }
  function showApiScreen(errorText = '') {
    const app = document.getElementById('app');
    app.innerHTML = `<section class="screen-card glass" style="margin-top:11vh">
      <div class="eyebrow">BKK FUTÁR · LIVE TRANSIT</div>
      <h1>${state.language === 'en' ? 'Welcome to AlternatívGO' : 'Üdvözöl az AlternatívGO'}</h1>
      <p>${t('Add meg a BKK FUTÁR API-kulcsodat a folytatáshoz.')}</p>
      <label class="field-label" for="api-key">${t('API-kulcs')}</label>
      <input id="api-key" class="input" type="password" autocomplete="off" placeholder="BKK FUTÁR API key" />
      <div class="button-row"><button class="primary-btn" id="api-continue">${t('Tovább')}　›</button></div>
      <div class="status-line" id="api-status">${errorText ? escapeHtml(errorText) : (state.language === 'en' ? 'The key is used only while this app is open.' : 'A kulcs csak az alkalmazás futása alatt marad a memóriában.')}</div>
      <div class="bottom-note">${t('Az indulási idők a FUTÁR-adatokból származnak. A GTFS csak a megálló- és járatjegyzékhez használatos.')}</div>
    </section>`;
    document.getElementById('api-continue').addEventListener('click', continueFromApi);
    document.getElementById('api-key').addEventListener('keydown', e => { if (e.key === 'Enter') continueFromApi(); });
  }
  async function continueFromApi() {
    const input = document.getElementById('api-key');
    const key = input?.value.trim() || '';
    const status = document.getElementById('api-status');
    if (!key) { status.textContent = t('API-kulcs szükséges a folytatáshoz.'); input?.focus(); return; }
    state.apiKey = key;
    status.innerHTML = `<span class="spinner"></span>${t('Megállóadatok betöltése…')}`;
    try {
      const raw = await nativeCall('loadGtfsCatalog');
      state.catalog = parseBridgeJson(raw);
      state.stopGroups = buildStopGroups(state.catalog.stops || []);
      if (!state.stopGroups.length) throw new Error(t('Nem sikerült betölteni a megállóadatokat.'));
      const defaultStop = state.stopGroups.find(s => normalize(s.name).includes('deak ferenc ter')) || state.stopGroups.find(s => normalize(s.name).includes('deak')) || state.stopGroups[0];
      try { state.images = parseBridgeJson(await nativeCall('listVehicleImages')); } catch (_) { state.images = []; }
      showStopScreen(defaultStop);
    } catch (error) {
      state.apiKey = '';
      showApiScreen(`${t('Hiba')}: ${error.message}`);
    }
  }

  function showStopScreen(defaultStop) {
    const app = document.getElementById('app');
    const selected = defaultStop || state.selectedStop || state.stopGroups[0];
    app.innerHTML = `${renderHeader(t('Megálló kiválasztása'))}
      <section class="screen-card glass">
        <div class="eyebrow">STATION SELECTOR</div><h1>${t('Megálló kiválasztása')}</h1>
        <p>${t('Válaszd ki, melyik megálló indulásait szeretnéd látni.')}</p>
        <input id="stop-search" class="input" type="search" placeholder="${t('Keresés a megállók között…')}" value="${escapeHtml(selected?.name || '')}" />
        <div class="status-line">${state.stopGroups.length.toLocaleString()} ${state.language === 'en' ? 'stations / grouped platforms' : 'megálló / összevont peroncsoport'}</div>
        <div id="stop-results" class="stop-results"></div>
        <div class="button-row"><button class="primary-btn" id="stop-continue">${t('Tovább')}　›</button></div>
      </section>`;
    let chosen = selected;
    const results = document.getElementById('stop-results');
    const render = (query='') => {
      const q = normalize(query);
      const items = state.stopGroups.filter(s => !q || normalize(s.name).includes(q) || s.stops.some(p => p.id.toLowerCase().includes(q))).slice(0, 60);
      results.innerHTML = items.map(s => `<button class="result-btn" data-stop="${escapeHtml(s.id)}"><strong>${escapeHtml(s.name)}</strong><small>${escapeHtml(getModes(s).join(' · '))} · ${s.stops.length} ${t('Peron').toLowerCase()}</small></button>`).join('') || `<div class="empty-state">${t('Nincs találat.')}</div>`;
      results.querySelectorAll('[data-stop]').forEach(btn => btn.addEventListener('click', () => {
        chosen = items.find(s=>s.id===btn.dataset.stop) || chosen;
        results.querySelectorAll('.result-btn').forEach(x=>x.style.borderColor = x===btn ? 'var(--accent)' : 'var(--border)');
      }));
    };
    render(selected?.name || '');
    document.getElementById('stop-search').addEventListener('input', e => render(e.target.value));
    document.getElementById('stop-continue').addEventListener('click', () => { if (chosen) { state.selectedStop = chosen; state.activeMode = getModes(chosen)[0] || 'Összes'; renderBoard(); refreshAll(); } });
    document.getElementById('search-open')?.addEventListener('click', openSearch);
    document.getElementById('map-open')?.addEventListener('click', openMap);
    document.getElementById('settings-open')?.addEventListener('click', openSettings);
  }

  function renderBoard() {
    const app = document.getElementById('app');
    const modes = getModes(state.selectedStop);
    if (!modes.includes(state.activeMode) && state.activeMode !== 'Összes') state.activeMode = modes[0] || 'Összes';
    app.innerHTML = `${renderHeader(state.selectedStop?.name || '')}
      <div class="board-actions">
        <button class="secondary-btn" id="change-stop">⇄ ${t('Megálló módosítása')}</button>
        <button class="secondary-btn" id="daily-open">▤ ${t('Teljes napi menetrend')}</button>
        <button class="secondary-btn" id="refresh">↻ ${t('Frissítés')}</button>
      </div>
      <section class="screen-card glass">
        <div class="board-heading"><div><div class="eyebrow">LIVE DEPARTURES</div><h2>${t('Következő indulások')}</h2></div><small id="updated-at"></small></div>
        <nav class="mode-tabs" id="mode-tabs"></nav>
        <div class="departure-list" id="departure-list"><div class="empty-state"><span class="spinner"></span>${t('Adatok betöltése…')}</div></div>
        <div class="bottom-note">${t('Az indulási idők a FUTÁR-adatokból származnak. A GTFS csak a megálló- és járatjegyzékhez használatos.')}</div>
      </section>`;
    document.getElementById('change-stop').addEventListener('click', () => showStopScreen(state.selectedStop));
    document.getElementById('daily-open').addEventListener('click', openDailyTimetable);
    document.getElementById('refresh').addEventListener('click', refreshAll);
    document.getElementById('search-open').addEventListener('click', openSearch);
    document.getElementById('map-open').addEventListener('click', openMap);
    document.getElementById('settings-open').addEventListener('click', openSettings);
    renderModeTabs();
  }
  function renderModeTabs() {
    const container = document.getElementById('mode-tabs');
    if (!container) return;
    const modes = getModes(state.selectedStop);
    const tabs = ['Összes', ...modes];
    container.innerHTML = tabs.map(mode=>`<button class="tab-btn ${mode===state.activeMode?'active':''}" data-mode="${escapeHtml(mode)}">${escapeHtml(mode==='Összes'?t(mode):t(mode))}</button>`).join('');
    container.querySelectorAll('[data-mode]').forEach(button => button.addEventListener('click', () => {
      state.activeMode = button.dataset.mode; renderModeTabs(); refreshAll();
    }));
  }
  function modePlatforms() {
    const modes = state.selectedStop?.modes || {};
    if (state.activeMode === 'Összes') return Object.values(modes).flat();
    return modes[state.activeMode] || [];
  }
  function allPlatforms() { return state.selectedStop?.stops || []; }

  function extractVehicleRows(response, platformId) {
    const payload = response?.data || {};
    const refs = payload.references || response.references || {};
    const tripRefs = refs.trips || {}, routeRefs = refs.routes || {};
    let rows = payload.list || [];
    if (!Array.isArray(rows) && rows && typeof rows === 'object') rows = Object.entries(rows).map(([k,v])=>({...v,_collectionKey:k}));
    if (!Array.isArray(rows)) return [];
    return rows.map(raw => {
      const nested = raw.vehicle && typeof raw.vehicle === 'object' ? raw.vehicle : {};
      const vehicleId = raw.vehicleId || raw.vehicle_id || raw._collectionKey || '';
      const tripId = raw.tripId || raw.trip_id || '';
      const trip = tripRefs[tripId] || {};
      const routeId = raw.routeId || raw.route_id || trip.routeId || '';
      const route = routeRefs[routeId] || {};
      const staticRoute = (state.catalog?.routes || []).find(r => String(r.route_id || '') === String(routeId)) || {};
      const location = raw.location || raw.position || nested.location || nested.position || {};
      const lat = Number(raw.lat ?? raw.latitude ?? nested.lat ?? nested.latitude ?? location.lat ?? location.latitude);
      const lon = Number(raw.lon ?? raw.lng ?? raw.longitude ?? nested.lon ?? nested.lng ?? nested.longitude ?? location.lon ?? location.lng ?? location.longitude);
      let model = raw.model || raw.vehicleType || raw.vehicleModel || raw.vehicle_type || raw.vehicle_model || nested.model || nested.vehicleType || nested.vehicleModel || '';
      const number = raw.fleetNumber || raw.vehicleNumber || raw.vehicleNo || raw.fleet_number || raw.vehicle_number || raw.number || nested.fleetNumber || nested.vehicleNumber || '';
      const plate = raw.licensePlate || raw.license_plate || raw.registrationNumber || raw.registration || raw.plate || nested.licensePlate || nested.license_plate || '';
      const line = String(route.shortName || route.short_name || route.routeShortName || staticRoute.route_short_name || raw.line || '').trim();
      if (!vehicleId) { const fallbackModel = metroModel(line); if (fallbackModel) model = fallbackModel; }
      return {
        number: String(number || ''), vehicle_id: String(vehicleId || ''), trip_id: String(tripId || ''), route_id: String(routeId || ''),
        model: String(model || ''), plate: String(plate || ''), line, destination: String(raw.label || raw.headsign || ''),
        lat: Number.isFinite(lat) && lat >= -90 && lat <= 90 ? lat : null,
        lon: Number.isFinite(lon) && lon >= -180 && lon <= 180 ? lon : null,
        bearing: raw.bearing ?? null, stop_id: raw.stopId || raw.stop_id || platformId,
        stop_sequence: raw.stopSequence ?? raw.stop_sequence ?? null, service_date: raw.serviceDate || raw.service_date || '',
        status: raw.status || '', last_update: Number(raw.lastUpdateTime || raw.last_update_time || 0), vehicle_data_available: true
      };
    });
  }
  function metroModel(line) {
    const m = String(line || '').toUpperCase().match(/(?:^|\b)M([1-4])(?:\b|$)/);
    return m ? METRO_MODELS[`M${m[1]}`] : '';
  }
  async function fetchVehicles(platforms) {
    const unique = [...new Map(platforms.filter(p=>p?.id).map(p=>[p.id,p])).values()];
    const tasks = unique.map(async p => {
      const response = await getFutar('vehicles-for-stop.json', {stopId: normalizeStopId(p.id), includeReferences:'true', ifModifiedSince:-1});
      return extractVehicleRows(response, p.id);
    });
    const settled = await Promise.allSettled(tasks);
    const map = new Map();
    settled.forEach(result => {
      if (result.status !== 'fulfilled') return;
      for (const vehicle of result.value) {
        const identity = vehicle.vehicle_id ? `v:${vehicle.vehicle_id}` : vehicle.trip_id ? `t:${vehicle.trip_id}` : `a:${vehicle.route_id}:${vehicle.lat}:${vehicle.lon}`;
        const old = map.get(identity);
        if (!old || vehicle.last_update >= old.last_update) map.set(identity, vehicle);
      }
    });
    return {vehicles: [...map.values()], errors: settled.filter(x=>x.status==='rejected').map(x=>x.reason.message)};
  }
  function normalizeTimestamp(value) {
    if (value == null || value === '') return null;
    let n = Number(value); if (!Number.isFinite(n)) return null;
    if (n > 1e12) n = Math.floor(n/1000);
    return Math.floor(n);
  }
  async function fetchDepartures(platforms) {
    const tasks = platforms.filter(p=>p?.id).map(async p => {
      const response = await getFutar('arrivals-and-departures-for-stop.json', {
        stopId: normalizeStopId(p.id), onlyDepartures:'true', minutesBefore:0, minutesAfter:90,
        limit:500, includeReferences:'true'
      });
      const data = response.data || {}, entry = data.entry || {}, refs = data.references || {};
      const routes = refs.routes || {}, trips = refs.trips || {};
      return (entry.stopTimes || []).map(item => {
        const tripId = item.tripId || '';
        const trip = trips[tripId] || {};
        const routeId = trip.routeId || item.routeId || '';
        const route = routes[routeId] || {};
        let scheduled = normalizeTimestamp(item.departureTime ?? item.arrivalTime);
        let predicted = normalizeTimestamp(item.predictedDepartureTime ?? item.predictedArrivalTime);
        if (scheduled == null && predicted == null) return null;
        const effective = scheduled != null && predicted != null ? scheduled + (predicted - scheduled) : (predicted ?? scheduled);
        const line = String(route.shortName || route.short_name || route.routeShortName || '?');
        return {
          line, destination: String(item.stopHeadsign || '—'), trip_id: String(tripId), route_id: String(routeId),
          service_date: item.serviceDate || '', scheduled_timestamp: scheduled, predicted_timestamp: predicted,
          effective_timestamp: effective, time: displayTime(effective), scheduled_time: displayTime(scheduled),
          has_realtime_prediction: predicted != null, delay: scheduled != null && predicted != null ? predicted-scheduled : null,
          stop_id: item.stopId || p.id, stop_sequence: item.stopSequence ?? null, mode: stopMode(p)
        };
      }).filter(Boolean);
    });
    const results = await Promise.allSettled(tasks);
    const rows = results.filter(x=>x.status==='fulfilled').flatMap(x=>x.value);
    const unique = new Map();
    rows.forEach(row=>unique.set([row.trip_id,row.route_id,row.scheduled_timestamp,row.destination].join('|'),row));
    return {rows:[...unique.values()].filter(r=>r.effective_timestamp==null || r.effective_timestamp >= Date.now()/1000-60).sort((a,b)=>(a.effective_timestamp||0)-(b.effective_timestamp||0)), errors:results.filter(x=>x.status==='rejected').map(x=>x.reason.message)};
  }
  function matchVehicle(departure, vehicles) {
    const sameTrip = vehicles.find(v=>departure.trip_id && v.trip_id === departure.trip_id);
    if (sameTrip) return sameTrip;
    const sameRoute = vehicles.filter(v=>departure.route_id && v.route_id === departure.route_id);
    const unique = [...new Map(sameRoute.map(v=>[v.vehicle_id || v.trip_id || `${v.lat}:${v.lon}`,v])).values()];
    return unique.length === 1 ? unique[0] : null;
  }
  async function refreshAll() {
    if (state.refreshing || !state.selectedStop) return;
    state.refreshing = true;
    const list = document.getElementById('departure-list');
    if (list) list.innerHTML = `<div class="empty-state"><span class="spinner"></span>${t('Adatok betöltése…')}</div>`;
    try {
      const platforms = modePlatforms();
      const [departuresResult, vehiclesResult] = await Promise.all([fetchDepartures(platforms), fetchVehicles(allPlatforms())]);
      state.vehicles = vehiclesResult.vehicles;
      state.departures = departuresResult.rows.map(row => ({...row, vehicle:matchVehicle(row,state.vehicles)}));
      state.lastDepartureError = departuresResult.errors[0] || vehiclesResult.errors[0] || '';
      state.lastUpdated = new Date().toLocaleTimeString(state.language==='en'?'en-GB':'hu-HU',{hour:'2-digit',minute:'2-digit'});
      renderDepartures();
    } catch (error) {
      state.lastDepartureError = error.message;
      if (list) list.innerHTML = `<div class="empty-state">${escapeHtml(error.message)}</div>`;
    } finally { state.refreshing = false; }
  }
  function vehicleItem(vehicle, departure = null) {
    return {
      vehicle_number: vehicle?.number || '', vehicle_id: vehicle?.vehicle_id || '', vehicle_model: vehicle?.model || '',
      vehicle_license_plate: vehicle?.plate || '', vehicle_trip_id: vehicle?.trip_id || departure?.trip_id || '', trip_id: vehicle?.trip_id || departure?.trip_id || '',
      vehicle_service_date: vehicle?.service_date || departure?.service_date || '', vehicle_data_available: !!vehicle,
      vehicle_status: vehicle?.status || '', vehicle_stop_id: vehicle?.stop_id || departure?.stop_id || '',
      vehicle_stop_sequence: vehicle?.stop_sequence ?? departure?.stop_sequence ?? null,
      route_id: vehicle?.route_id || departure?.route_id || '', line: vehicle?.line || departure?.line || '—',
      destination: vehicle?.destination || departure?.destination || '—', time: departure?.time || '', delay: departure?.delay ?? null,
      lat: vehicle?.lat ?? null, lon: vehicle?.lon ?? null, bearing: vehicle?.bearing ?? null
    };
  }
  function renderDepartures() {
    const list = document.getElementById('departure-list');
    if (!list) return;
    const updated = document.getElementById('updated-at');
    if (updated) updated.textContent = state.lastUpdated ? `${state.language==='en'?'Updated':'Frissítve'} ${state.lastUpdated}` : '';
    if (!state.departures.length) {
      list.innerHTML = `<div class="empty-state">${t('Nincs indulás a következő 90 percben.')}${state.lastDepartureError ? `<br><br>${escapeHtml(state.lastDepartureError)}` : ''}</div>`;
      return;
    }
    list.innerHTML = state.departures.slice(0, 80).map((row, i) => {
      const vehicle = row.vehicle;
      const label = vehicle ? (vehicle.number || vehicle.vehicle_id || vehicle.model || vehicle.plate || t('Jármű')) : '';
      const status = row.has_realtime_prediction ? (row.delay == null ? t('FUTÁR-előrejelzés') : `${t('FUTÁR-előrejelzés')} · ${Math.round(row.delay/60)>0?'+':''}${Math.round(row.delay/60)} min`) : t('Menetrend szerint');
      return `<div class="departure-card">
        <div class="departure-time ${row.has_realtime_prediction?'live':''}">${escapeHtml(row.time)}</div>
        <div class="departure-meta"><div class="departure-line">${escapeHtml(row.line)}</div><div class="departure-destination">${escapeHtml(row.destination)}</div><div class="departure-status">${escapeHtml(status)}</div></div>
        ${vehicle ? `<button class="vehicle-pill" data-vehicle-row="${i}">${escapeHtml(label)}</button>` : `<span class="departure-status">${t('Nincs élő járműadat ehhez az induláshoz.')}</span>`}
      </div>`;
    }).join('');
    list.querySelectorAll('[data-vehicle-row]').forEach(button => button.addEventListener('click', () => {
      const row = state.departures[Number(button.dataset.vehicleRow)];
      if (row) openVehicleDetails(vehicleItem(row.vehicle,row));
    }));
  }

  function walkScheduleRecords(node, context = {}, output = []) {
    if (Array.isArray(node)) { node.forEach(child=>walkScheduleRecords(child,context,output)); return output; }
    if (!node || typeof node !== 'object') return output;
    const merged = {...context};
    ['routeId','tripId','serviceDate','serviceId','tripHeadsign','stopHeadsign','directionId','shortName','routeShortName'].forEach(k=>{ if (node[k] != null && node[k] !== '') merged[k]=node[k]; });
    const timeKeys = ['arrivalTime','departureTime','arrival_time','departure_time'];
    if (timeKeys.some(k=>node[k] != null && node[k] !== '')) output.push({...merged,...node});
    if (node.startTime != null && node.endTime != null && node.headway != null) output.push({...merged,...node,_frequency_record:true});
    Object.values(node).forEach(child=>{ if (child && typeof child === 'object') walkScheduleRecords(child,merged,output); });
    return output;
  }
  function scheduleTimestamp(value, serviceDate) {
    let stamp = normalizeTimestamp(value);
    if (stamp == null) return null;
    if (stamp >= 0 && stamp < 172800) {
      const str = String(serviceDate || localDateCompact()).replace(/[^0-9]/g,'').slice(0,8);
      const date = str.length===8 ? new Date(Number(str.slice(0,4)),Number(str.slice(4,6))-1,Number(str.slice(6,8))) : new Date();
      date.setHours(0,0,0,0);
      return Math.floor(date.getTime()/1000)+stamp;
    }
    return stamp;
  }
  function parseDailySchedule(response) {
    if (response?.code != null && response.code !== 200) throw new Error(response.text || response.message || `BKK API ${response.code}`);
    const data = response.data || {}, entry = data.entry || {}, refs = data.references || {}, routeRefs = refs.routes || {};
    const routeSchedules = entry.stopRouteSchedules || entry.schedules || [];
    const records = [];
    for (const routeSchedule of (Array.isArray(routeSchedules)?routeSchedules:[routeSchedules])) {
      if (!routeSchedule || typeof routeSchedule!=='object') continue;
      const routeId = routeSchedule.routeId || routeSchedule.route_id || '';
      const routeRef = routeRefs[routeId] || {};
      const line = routeRef.shortName || routeRef.short_name || routeSchedule.shortName || routeSchedule.routeShortName || '?';
      let directions = routeSchedule.stopRouteDirectionSchedules || routeSchedule.directions || routeSchedule.directionSchedules || [routeSchedule];
      if (!Array.isArray(directions)) directions = [directions];
      for (const direction of directions) {
        if (!direction || typeof direction!=='object') continue;
        const context = {routeId, line, destination:direction.tripHeadsign || direction.stopHeadsign || direction.headsign || '—'};
        const nodes = direction.scheduleStopTimes || direction.stopTimes || direction.tripsWithStopTimes;
        if (nodes) walkScheduleRecords(nodes,context,records);
        if (direction.groups) walkScheduleRecords(direction.groups,context,records);
        if (!nodes && !direction.groups) walkScheduleRecords(direction,context,records);
        for (const freq of direction.scheduleFrequencies || direction.frequencies || []) records.push({...context,...freq,_frequency_record:true});
      }
    }
    const output = [], seen = new Set();
    for (const record of records) {
      const line = String(record.line || '?');
      const destination = String(record.stopHeadsign || record.tripHeadsign || record.destination || '—');
      const tripId = String(record.tripId || record.trip_id || '');
      const routeId = String(record.routeId || record.route_id || '');
      const serviceDate = String(record.serviceDate || record.service_date || entry.date || '');
      if (record._frequency_record) {
        const start=scheduleTimestamp(record.startTime,serviceDate), end=scheduleTimestamp(record.endTime,serviceDate);
        const headway=normalizeTimestamp(record.headway) || Number(record.headway);
        if (start==null || end==null || !headway || headway<=0) continue;
        const key=[routeId,destination,start,end,headway].join('|'); if (seen.has(key)) continue; seen.add(key);
        output.push({line,destination,trip_id:tripId,route_id:routeId,service_date:serviceDate,scheduled_timestamp:start,
          display_time:`${displayTime(start)}–${displayTime(end)}`,frequency_text:`${Math.max(1,Math.round(headway/60))} ${state.language==='en'?'min headway':'percenként'}`,
          has_realtime_prediction:false,is_frequency:true,seconds:start%86400,mode:lineMode(line)});
        continue;
      }
      let departure=scheduleTimestamp(record.departureTime ?? record.departure_time,serviceDate);
      if (departure==null) departure=scheduleTimestamp(record.arrivalTime ?? record.arrival_time,serviceDate);
      if (departure==null) continue;
      const key=[routeId,tripId,departure,destination].join('|'); if (seen.has(key)) continue; seen.add(key);
      output.push({line,destination,trip_id:tripId,route_id:routeId,service_date:serviceDate,scheduled_timestamp:departure,
        display_time:displayTime(departure),scheduled_time:displayTime(departure),has_realtime_prediction:false,is_frequency:false,
        seconds:departure%86400,mode:lineMode(line)});
    }
    return output.sort((a,b)=>a.seconds-b.seconds || a.line.localeCompare(b.line));
  }
  function lineMode(line) {
    const s=String(line||'').toUpperCase();
    if (/^M[1-4]$/.test(s)) return 'Metró';
    if (/^H/.test(s)) return 'HÉV';
    if (/^[0-9]+$/.test(s)) return 'Busz';
    return 'Egyéb';
  }
  function mergeDailyRealtime(scheduleRows, realtimeRows) {
    const livePredictions = (realtimeRows || []).filter(row => row.has_realtime_prediction);
    return scheduleRows.map(row => {
      if (row.is_frequency) return row;
      const tripCandidates = livePredictions.filter(live => row.trip_id && live.trip_id === row.trip_id &&
        (!row.service_date || !live.service_date || row.service_date === live.service_date));
      let match = tripCandidates.length === 1 ? tripCandidates[0] : null;
      if (!match && row.route_id && row.scheduled_timestamp != null) {
        const close = livePredictions.filter(live => live.route_id === row.route_id && live.scheduled_timestamp != null &&
          Math.abs(Number(live.scheduled_timestamp) - Number(row.scheduled_timestamp)) <= 90);
        if (close.length === 1) match = close[0];
      }
      if (!match) return {...row, display_time: row.scheduled_time || row.display_time, has_realtime_prediction: false};
      return {...row, has_realtime_prediction: true, predicted_timestamp: match.predicted_timestamp,
        delay: match.delay, display_time: match.time || `${displayTime(match.scheduled_timestamp)} → ${displayTime(match.predicted_timestamp)}`};
    });
  }

  async function openDailyTimetable() {
    showModal(t('Napi menetrend'), `<div class="status-line" id="daily-status"><span class="spinner"></span>${t('Adatok betöltése…')}</div><div class="timetable-wrap"><table><thead><tr><th>${t('Közlekedési mód')}</th><th>${t('Járat')}</th><th>${t('Úticél')}</th><th>${t('Indulási idő')}</th><th>${t('Eltérés / állapot')}</th></tr></thead><tbody id="daily-rows"></tbody></table></div><div class="button-row"><button id="daily-refresh" class="secondary-btn">↻ ${t('Frissítés')}</button></div>`, true);
    document.getElementById('daily-refresh')?.addEventListener('click', load);
    await load();
    async function load() {
      const status = document.getElementById('daily-status'), body = document.getElementById('daily-rows');
      if (!status || !body) return;
      status.innerHTML = `<span class="spinner"></span>${t('Adatok betöltése…')}`; body.innerHTML='';
      const platforms = allPlatforms();
      const results = await Promise.allSettled(platforms.map(async p=>{
        const res = await getFutar('schedule-for-stop.json',{stopId:normalizeStopId(p.id),date:localDateCompact(),onlyDepartures:'true',includeReferences:'true'});
        const daily = parseDailySchedule(res);
        let live=[]; try { const l=await getFutar('arrivals-and-departures-for-stop.json',{stopId:normalizeStopId(p.id),onlyDepartures:'true',minutesBefore:0,minutesAfter:90,limit:500,includeReferences:'true'}); live=(l.data?.entry?.stopTimes||[]).map(x=>({route_id:(l.data?.references?.trips||{})[x.tripId]?.routeId||'',trip_id:x.tripId||'',scheduled_timestamp:normalizeTimestamp(x.departureTime),predicted_timestamp:normalizeTimestamp(x.predictedDepartureTime),has_realtime_prediction:x.predictedDepartureTime!=null,delay:normalizeTimestamp(x.predictedDepartureTime)-normalizeTimestamp(x.departureTime)})); } catch (_) {}
        return daily.map(row=>({...mergeDailyRealtime([row],live)[0],mode:stopMode(p)}));
      }));
      const rows = results.filter(x=>x.status==='fulfilled').flatMap(x=>x.value);
      const unique=new Map(); rows.forEach(r=>unique.set([r.mode,r.route_id,r.trip_id,r.scheduled_timestamp,r.destination].join('|'),r));
      const sorted=[...unique.values()].sort((a,b)=>a.seconds-b.seconds);
      body.innerHTML = sorted.map(row=>`<tr class="${row.has_realtime_prediction?'live':''}"><td>${escapeHtml(t(row.mode||'Egyéb'))}</td><td><b>${escapeHtml(row.line)}</b></td><td>${escapeHtml(row.destination)}</td><td class="time-cell">${escapeHtml(row.display_time||row.scheduled_time||'—')}</td><td>${escapeHtml(row.has_realtime_prediction?(row.delay!=null?`${Math.round(row.delay/60)>0?'+':''}${Math.round(row.delay/60)} min`:t('FUTÁR-előrejelzés')):(row.frequency_text||t('Menetrend szerint')))}</td></tr>`).join('');
      status.textContent= sorted.length ? `${t('Mai menetrend')} · ${sorted.length}` : `${t('Nincs napi menetrendi adat ehhez a megállóhoz.')}${results.some(x=>x.status==='rejected')?' '+results.find(x=>x.status==='rejected').reason.message:''}`;
    }
  }

  function showModal(title, html, full=false) {
    const root=document.getElementById('modal-root');
    root.innerHTML=`<div class="modal-backdrop" id="modal-backdrop"><section class="modal ${full?'full':''}" role="dialog"><div class="modal-head"><h2>${escapeHtml(title)}</h2><button class="icon-btn" id="modal-close" aria-label="Close">✕</button></div><div class="modal-content">${html}</div></section></div>`;
    document.getElementById('modal-close').addEventListener('click',closeModal);
    document.getElementById('modal-backdrop').addEventListener('click',e=>{if(e.target.id==='modal-backdrop')closeModal();});
  }
  function closeModal(){document.getElementById('modal-root').innerHTML='';}
  window.altgoHandleBack = () => { if (document.getElementById('modal-backdrop')) { closeModal(); return true; } return false; };

  async function fetchTripTimetable(tripId, serviceDate) {
    if (!tripId) throw new Error(state.language==='en'?'No tripId is available for this vehicle.':'Ehhez a járműhöz nem érkezett tripId.');
    const response=await getFutar('trip-details.json',{tripId,date:(String(serviceDate||'').replace(/[^0-9]/g,'').slice(0,8)||localDateCompact()),includeReferences:'true'});
    const payload=response.data&&typeof response.data==='object'?response.data:response;
    const entry=payload.entry&&typeof payload.entry==='object'?payload.entry:payload;
    const refs=payload.references||response.references||{}, stopRefs=refs.stops||{};
    function findStops(node,depth=0){
      if(depth>7||!node||typeof node!=='object')return null;
      for(const key of ['stopTimes','stop_times','stoptimes']){
        const candidate=node[key];
        if(Array.isArray(candidate))return candidate;
        if(candidate&&typeof candidate==='object')for(const sub of ['list','items','values'])if(Array.isArray(candidate[sub]))return candidate[sub];
      }
      for(const child of Object.values(node))if(child&&typeof child==='object'){const result=findStops(child,depth+1);if(result)return result;}
      return null;
    }
    const stopTimes=findStops(entry)||findStops(payload);
    if(!Array.isArray(stopTimes)||!stopTimes.length)throw new Error(response.text||response.message||(state.language==='en'?'BKK returned no trip stops.':'A BKK nem küldött megállólistát ehhez a menethez.'));
    return stopTimes.map((row,index)=>{
      const stopId=row.stopId||row.stop_id||'';
      const stopRef=stopRefs[stopId]||{}, nested=row.stop||{};
      const name=row.stopName||row.name||row.stop_name||row.stopHeadsign||stopRef.name||stopRef.stopName||nested.name||stopId||`${index+1}.`;
      const arrival=normalizeTimestamp(row.arrivalTime??row.arrival_time), departure=normalizeTimestamp(row.departureTime??row.departure_time);
      const predictedArrival=normalizeTimestamp(row.predictedArrivalTime??row.predicted_arrival_time), predictedDeparture=normalizeTimestamp(row.predictedDepartureTime??row.predicted_departure_time);
      const deltas=[predictedArrival!=null&&arrival!=null?predictedArrival-arrival:null,predictedDeparture!=null&&departure!=null?predictedDeparture-departure:null].filter(x=>x!=null);
      const delta=deltas.length?deltas.reduce((a,b)=>a+b,0)/deltas.length:null;
      const status=delta!=null?(delta<-30?`${t('Sietés')}: ${Math.round(Math.abs(delta)/60)} min`:delta>30?`${t('Késés')}: ${Math.round(delta/60)} min`:t('Menetrend szerint')):t('Menetrend szerinti idő');
      return {stop_id:stopId,stop_name:name,sequence:Number(row.stopSequence??row.stop_sequence??index+1),arrival,departure,predictedArrival,predictedDeparture,status};
    }).sort((a,b)=>a.sequence-b.sequence);
  }
  async function openVehicleDetails(item) {
    const model=item.vehicle_model||'';
    let photo=null;
    if(model){
      const key=normalize(model);
      photo=state.images.find(img=>normalize(img.type)===key)||null;
    }
    const imageHtml=photo?`<img class="vehicle-photo" src="jarmu_kepek/${encodeURIComponent(photo.file)}" alt="${escapeHtml(model)}" />${photo.credit?`<div class="photo-credit">${t('Fotó / kredit:')} ${escapeHtml(photo.credit)}</div>`:''}`:`<div class="empty-state">${t('Nincs kép ehhez a járműtípushoz.')}</div>`;
    const infoRows=[['Járat és irány',`${item.line||'—'} → ${item.destination||'—'}`],['Járműtípus',model||t('A jármű típusa nem érhető el.')],['BKK-azonosító',item.vehicle_id||'—'],['Pályaszám',item.vehicle_number||'—'],['Rendszám',item.vehicle_license_plate||'—'],['Menetazonosító',item.vehicle_trip_id||item.trip_id||'—'],['Indulás',item.time||'—']];
    showModal(item.vehicle_number||item.vehicle_id||model||t('Jármű'), `${imageHtml}<div>${infoRows.map(([label,value])=>`<div class="info-grid"><span>${t(label)}</span><b>${escapeHtml(value)}</b></div>`).join('')}</div><h3 style="margin:18px 0 7px">${t('A jármű teljes menetrendje')}</h3><div id="trip-status" class="status-line"><span class="spinner"></span>${t('Adatok betöltése…')}</div><div class="timetable-wrap"><table><thead><tr><th>${t('Érkezés')}</th><th>${t('Indulás')}</th><th>${t('Megálló')}</th><th>${t('Eltérés / állapot')}</th></tr></thead><tbody id="trip-rows"></tbody></table></div>`);
    const status=document.getElementById('trip-status'), body=document.getElementById('trip-rows');
    try {
      const rows=await fetchTripTimetable(item.vehicle_trip_id||item.trip_id,item.vehicle_service_date||'');
      if(!body)return;
      body.innerHTML=rows.map(row=>`<tr class="${row.stop_id===item.vehicle_stop_id?'current':''}"><td>${escapeHtml(displayTime(row.arrival))}${row.predictedArrival!=null?` → <b class="time-cell">${escapeHtml(displayTime(row.predictedArrival))}</b>`:''}</td><td>${escapeHtml(displayTime(row.departure))}${row.predictedDeparture!=null?` → <b class="time-cell">${escapeHtml(displayTime(row.predictedDeparture))}</b>`:''}</td><td>${escapeHtml(row.stop_name)}</td><td>${escapeHtml(row.status)}</td></tr>`).join('');
      status.textContent=`${rows.length} ${state.language==='en'?'stops loaded':'megálló betöltve'}`;
    } catch(error) { if(status)status.textContent=error.message; }
  }

  function openSearch() {
    const options=[['all',t('Összes')],['route',t('Járat')],['stop',t('Megálló')],['vehicle',t('Jármű')],['fleet',t('Pályaszám')]];
    showModal(t('Keresés'), `<select id="search-kind" class="select">${options.map(([v,l])=>`<option value="${v}">${l}</option>`).join('')}</select><input id="search-query" class="input" style="margin-top:9px" placeholder="${state.language==='en'?'Search route, stop, vehicle, fleet number…':'Keresés járatra, megállóra, járműre, pályaszámra…'}" /><div class="search-results" id="search-results"></div><div class="status-line">${t('Pályaszám csak akkor található, ha a BKK külön elküldi.')}</div>`);
    const input=document.getElementById('search-query'), kind=document.getElementById('search-kind'), results=document.getElementById('search-results');
    let timer;
    const render=()=>{
      const q=normalize(input.value), category=kind.value;
      if(!q){results.innerHTML='';return;}
      let found=[];
      if(category==='all'||category==='route') for(const route of state.catalog.routes||[]){const short=route.route_short_name||'',long=route.route_long_name||'';if(normalize(short+' '+long).includes(q))found.push({kind:'route',title:short,detail:long,payload:route});}
      if(category==='all'||category==='stop') for(const stop of state.stopGroups){if(normalize(stop.name+' '+stop.stops.map(x=>x.id).join(' ')).includes(q))found.push({kind:'stop',title:stop.name,detail:getModes(stop).join(' · '),payload:stop});}
      if(['all','vehicle','fleet'].includes(category)) for(const vehicle of state.vehicles){const hay=[vehicle.number,vehicle.vehicle_id,vehicle.plate,vehicle.model,vehicle.line,vehicle.trip_id].join(' ');if(normalize(hay).includes(q)&&(category!=='fleet'||normalize(vehicle.number).includes(q)))found.push({kind:'vehicle',title:vehicle.number||vehicle.vehicle_id||vehicle.model||t('Jármű'),detail:`${vehicle.line} · ${vehicle.destination||''}`,payload:vehicleItem(vehicle)});}
      found=found.slice(0,80);
      results.innerHTML=found.map((r,i)=>`<button class="result-btn" data-result="${i}"><strong>${escapeHtml(t(r.kind==='route'?'Járat':r.kind==='stop'?'Megálló':'Jármű'))} · ${escapeHtml(r.title)}</strong><small>${escapeHtml(r.detail)}</small></button>`).join('')||`<div class="empty-state">${t('Nincs találat.')}</div>`;
      results.querySelectorAll('[data-result]').forEach(btn=>btn.addEventListener('click',()=>{
        const r=found[Number(btn.dataset.result)]; if(!r)return; closeModal();
        if(r.kind==='stop'){state.selectedStop=r.payload;state.activeMode=getModes(r.payload)[0]||'Összes';renderBoard();refreshAll();}
        else if(r.kind==='vehicle')openVehicleDetails(r.payload);
        else openRouteResults(r.payload);
      }));
    };
    input.addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(render,180);});
    kind.addEventListener('change',render);
    input.focus();
    if (!state.vehicles.length) refreshAll().then(render);
  }
  function openRouteResults(route) {
    const short=String(route.route_short_name||'').trim();
    const matches=state.stopGroups.filter(stop=>stop.stops.some(p=>(p.routes||[]).some(line=>String(line).toLowerCase()===short.toLowerCase())));
    showModal(`${t('Járathoz tartozó megállók')} · ${short}`, `<div class="search-results">${matches.map((stop,i)=>`<button class="result-btn" data-route-stop="${i}"><strong>${escapeHtml(stop.name)}</strong><small>${escapeHtml(getModes(stop).join(' · '))}</small></button>`).join('')||`<div class="empty-state">${t('Nincs találat.')}</div>`}</div>`);
    document.querySelectorAll('[data-route-stop]').forEach(btn=>btn.addEventListener('click',()=>{state.selectedStop=matches[Number(btn.dataset.routeStop)];state.activeMode=getModes(state.selectedStop)[0]||'Összes';closeModal();renderBoard();refreshAll();}));
  }

  function latLonToWorld(lat, lon, zoom) {
    const size = 256 * Math.pow(2, zoom);
    const safeLat = Math.max(-85.05112878, Math.min(85.05112878, Number(lat)));
    const sin = Math.sin(safeLat * Math.PI / 180);
    return {
      x: (Number(lon) + 180) / 360 * size,
      y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size
    };
  }
  function worldToLatLon(x, y, zoom) {
    const size = 256 * Math.pow(2, zoom);
    const lon = x / size * 360 - 180;
    const n = Math.PI - 2 * Math.PI * y / size;
    const lat = 180 / Math.PI * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
    return {lat, lon};
  }
  async function openMap() {
    if (!state.vehicles.length) await refreshAll();
    const stops = allPlatforms().filter(p => Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lon)));
    const vehicles = state.vehicles.filter(v => v.lat != null && v.lon != null);
    const points = [...stops.map(p => ({lat:Number(p.lat),lon:Number(p.lon)})), ...vehicles.map(v => ({lat:v.lat,lon:v.lon}))];
    const center = points.length ? {lat:points.reduce((sum,p)=>sum+p.lat,0)/points.length,lon:points.reduce((sum,p)=>sum+p.lon,0)/points.length} : {lat:47.4979,lon:19.0402};
    showModal(t('Térkép'), `<div class="map-legend">🔵 ${t('Peron')}　🔴 ${t('Járművek')} · ${t('Kattints egy járműre a részletekért.')}</div><div id="map"></div><div class="map-attribution-note" style="font-size:9px;color:var(--muted);margin-top:5px">© OpenStreetMap contributors</div>`, true);
    const mapNode = document.getElementById('map');
    const mapState = {lat:center.lat, lon:center.lon, zoom:15, dragging:false, startX:0, startY:0};
    const render = () => {
      if (!mapNode) return;
      const width = Math.max(280, mapNode.clientWidth || window.innerWidth - 32);
      const height = Math.max(330, mapNode.clientHeight || Math.round(window.innerHeight * .58));
      const centerPx = latLonToWorld(mapState.lat,mapState.lon,mapState.zoom);
      const originX = centerPx.x - width/2, originY = centerPx.y - height/2;
      const firstX = Math.floor(originX/256)-1, lastX = Math.floor((originX+width)/256)+1;
      const firstY = Math.floor(originY/256)-1, lastY = Math.floor((originY+height)/256)+1;
      const maxTile = Math.pow(2,mapState.zoom);
      let html = '';
      for(let y=firstY;y<=lastY;y++) for(let x=firstX;x<=lastX;x++) {
        if(y<0||y>=maxTile) continue;
        const wrappedX=((x%maxTile)+maxTile)%maxTile;
        html += `<img class="map-tile" draggable="false" alt="" src="https://tile.openstreetmap.org/${mapState.zoom}/${wrappedX}/${y}.png" style="left:${x*256-originX}px;top:${y*256-originY}px">`;
      }
      stops.forEach((p,i)=>{
        const pixel=latLonToWorld(p.lat,p.lon,mapState.zoom), left=pixel.x-originX, top=pixel.y-originY;
        if(left < -25 || top < -25 || left > width+25 || top > height+25) return;
        html += `<button class="map-marker stop-marker" aria-label="${escapeHtml(p.name)}" title="${escapeHtml(p.name)}" style="left:${left}px;top:${top}px" data-map-stop="${i}"></button>`;
      });
      vehicles.forEach((v,i)=>{
        const pixel=latLonToWorld(v.lat,v.lon,mapState.zoom), left=pixel.x-originX, top=pixel.y-originY;
        if(left < -35 || top < -35 || left > width+35 || top > height+35) return;
        const label=v.number||v.vehicle_id||v.plate||v.model||'•';
        html += `<button class="map-marker" aria-label="${escapeHtml(label)}" title="${escapeHtml(label)} · ${escapeHtml(v.line)}" style="left:${left}px;top:${top}px" data-map-vehicle="${i}">↗</button>`;
      });
      html += `<div class="map-controls"><button data-map-zoom="1">＋</button><button data-map-zoom="-1">－</button></div><div class="map-hint">${t('Kattints egy járműre a részletekért.')}</div><div class="map-attribution">© OpenStreetMap</div>`;
      mapNode.innerHTML=html;
      mapNode.querySelectorAll('[data-map-vehicle]').forEach(button=>button.addEventListener('click',event=>{
        event.stopPropagation(); const vehicle=vehicles[Number(button.dataset.mapVehicle)]; if(vehicle){closeModal();openVehicleDetails(vehicleItem(vehicle));}
      }));
      mapNode.querySelectorAll('[data-map-zoom]').forEach(button=>button.addEventListener('click',event=>{
        event.stopPropagation();mapState.zoom=Math.max(11,Math.min(18,mapState.zoom+Number(button.dataset.mapZoom)));render();
      }));
      mapNode.onpointerdown = event => {
        if(event.target.closest('button')) return;
        mapState.dragging=true;mapState.startX=event.clientX;mapState.startY=event.clientY;
        try{mapNode.setPointerCapture(event.pointerId);}catch(_){}
      };
      mapNode.onpointermove = event => {
        if(!mapState.dragging)return;
        const dx=event.clientX-mapState.startX,dy=event.clientY-mapState.startY;
        mapState.startX=event.clientX;mapState.startY=event.clientY;
        const centerWorld=latLonToWorld(mapState.lat,mapState.lon,mapState.zoom);
        const next=worldToLatLon(centerWorld.x-dx,centerWorld.y-dy,mapState.zoom);
        mapState.lat=next.lat;mapState.lon=next.lon;render();
      };
      mapNode.onpointerup = () => {mapState.dragging=false;};
      mapNode.onpointercancel = () => {mapState.dragging=false;};
      mapNode.ondblclick = event => { if(!event.target.closest('button')){mapState.zoom=Math.min(18,mapState.zoom+1);render();} };
    };
    setTimeout(render,80);
  }

  function openSettings() {
    state.activeSettingsTab='general';
    renderSettings();
  }
  function renderSettings() {
    const tab=state.activeSettingsTab;
    const tabs=[['general','⚙',t('Általános')],['appearance','◐',t('Megjelenés')],['language','文',t('Nyelv')],['info','ⓘ',t('Infó')]];
    let content='';
    if(tab==='general') content=`<div class="setting-row"><div><label>${t('Aktuális megálló')}</label><small>${escapeHtml(state.selectedStop?.name||'—')}</small></div><button class="secondary-btn" id="settings-stop">${t('Megálló módosítása')}</button></div><div class="setting-row"><div><label>${t('API-kulcs módosítása')}</label><small>${state.apiKey?'••••••••':'—'}</small></div><button class="secondary-btn" id="settings-key">${t('Megnyitás')}</button></div><p>${t('Az indulási idők a FUTÁR-adatokból származnak. A GTFS csak a megálló- és járatjegyzékhez használatos.')}</p>`;
    if(tab==='appearance') content=`<div class="eyebrow">${t('Megjelenés')}</div><div class="segmented"><button class="${state.themeMode==='auto'?'primary-btn':'secondary-btn'}" data-theme-mode="auto">${t('Automatikus')}</button><button class="${state.themeMode==='dark'?'primary-btn':'secondary-btn'}" data-theme-mode="dark">${t('Sötét')}</button><button class="${state.themeMode==='light'?'primary-btn':'secondary-btn'}" data-theme-mode="light">${t('Világos')}</button></div><div class="setting-row"><label>${t('Világos mód kezdete')}</label><input class="input" id="light-start" type="time" value="${escapeHtml(state.lightStart)}"></div><div class="setting-row"><label>${t('Sötét mód kezdete')}</label><input class="input" id="dark-start" type="time" value="${escapeHtml(state.darkStart)}"></div><div class="status-line">${state.language==='en'?'The automatic mode follows these local times.':'Az automatikus mód a telefon helyi ideje alapján vált.'}</div>`;
    if(tab==='language') content=`<div class="eyebrow">${t('Nyelv')}</div><div class="segmented"><button class="${state.language==='hu'?'primary-btn':'secondary-btn'}" data-lang="hu">🇭🇺 Magyar</button><button class="${state.language==='en'?'primary-btn':'secondary-btn'}" data-lang="en">🇬🇧 English</button></div>`;
    if(tab==='info') content=`<div class="info-grid"><span>${t('Az alkalmazás neve')}</span><b>AlternatívGO</b></div><div class="info-grid"><span>${t('Verzió')}</span><div><b>${APP_VERSION}</b><br><small style="font-size:10px;color:var(--muted)">${t('Android verzió: V0.1')}</small></div></div><div class="info-grid"><span>${t('Fejlesztők')}</span><b>Gelybó Kristóf</b></div><p>${t('Adatforrás: BKK Zrt., CC BY 4.0')}</p>`;
    showModal(t('Beállítások'), `<nav class="settings-tabs">${tabs.map(([id,icon,label])=>`<button class="settings-tab ${tab===id?'active':''}" data-settings-tab="${id}">${icon} ${label}</button>`).join('')}</nav><div>${content}</div>`);
    document.querySelectorAll('[data-settings-tab]').forEach(btn=>btn.addEventListener('click',()=>{state.activeSettingsTab=btn.dataset.settingsTab;renderSettings();}));
    document.querySelectorAll('[data-theme-mode]').forEach(btn=>btn.addEventListener('click',()=>{state.themeMode=btn.dataset.themeMode;localStorage.setItem('altgo.theme',state.themeMode);applyTheme();renderSettings();}));
    document.querySelectorAll('[data-lang]').forEach(btn=>btn.addEventListener('click',()=>{state.language=btn.dataset.lang;localStorage.setItem('altgo.lang',state.language);applyTheme();closeModal();renderBoard();refreshAll();state.activeSettingsTab='language';renderSettings();}));
    document.getElementById('light-start')?.addEventListener('change',e=>{state.lightStart=e.target.value||'07:00';localStorage.setItem('altgo.light',state.lightStart);applyTheme();});
    document.getElementById('dark-start')?.addEventListener('change',e=>{state.darkStart=e.target.value||'19:00';localStorage.setItem('altgo.dark',state.darkStart);applyTheme();});
    document.getElementById('settings-stop')?.addEventListener('click',()=>{closeModal();showStopScreen(state.selectedStop);});
    document.getElementById('settings-key')?.addEventListener('click',()=>{state.apiKey='';closeModal();showApiScreen();});
  }

  // Native UI does not store the API key. It is intentionally asked again after a process restart.
  applyTheme();
  showSplash();
  setInterval(applyTheme, 60000);
  setInterval(() => { if (state.selectedStop && document.getElementById('departure-list') && !state.refreshing) refreshAll(); }, 30000);
})();
