/**
 * Frontier Tower Hyperblog Builder
 * app.js — Source adapter architecture with grounded signal synthesis
 */

// ═══════════════════════════════════════════
// 1. TOWER KNOWLEDGE BASE
// ═══════════════════════════════════════════

const TOWER_FLOORS = {
  'F2':  'The Arena',
  'F4':  'Robotics & Hard Tech',
  'F5':  'Movement & Restoration',
  'F6':  'Art & Music',
  'F7':  'Makerspace',
  'F8':  'Neuro / Biotech',
  'F9':  'AI & Autonomous Systems',
  'F10': 'Accelerate',
  'F11': 'Health & Longevity',
  'F12': 'Ethereum & Web3',
  'F14': 'Human Flourishing',
  'F15': 'The Archive',
  'F16': 'The Commons',
  'F17': 'Rooftop',
  'General': 'Frontier Tower'
};

const KEYWORDS_TO_FLOOR = {
  'hackathon': 'F2', 'builder': 'F2', 'cowork': 'F2', 'spaceship': 'F2', 'demo night': 'F2', 'sprint': 'F2',
  'ai ': 'F9', 'llm': 'F9', 'agent': 'F9', 'machine learning': 'F9', 'paper reading': 'F9',
  'music': 'F6', 'performance': 'F6', 'improv': 'F6', 'poetry': 'F6', 'DJ': 'F6', 'techno': 'F6', 'comedy': 'F6', 'art ': 'F6', 'dance': 'F6', 'clown': 'F6', 'fashion': 'F6', 'underground': 'F6', 'spoken word': 'F6', 'open mic': 'F6',
  'longevity': 'F11', 'health': 'F11', 'wellness': 'F11', 'breakfast': 'F11', 'accountability': 'F11', 'bio-track': 'F11', 'tea circle': 'F11'
};

const SIGNAL_PATTERNS = {
  builder:   { keywords: ['hackathon', 'build', 'sprint', 'demo', 'ship'], label: 'Strong builder energy with collaborative sessions.' },
  knowledge: { keywords: ['workshop', 'talk', 'salon', 'reading', 'deep dive', 'lecture'], label: 'Knowledge exchange and discussion.' },
  ritual:    { keywords: ['recurring', 'weekly', 'bi-weekly', 'accountability', 'breakfast', 'circle'], label: 'Consistent recurring rituals.' },
  social:    { keywords: ['social', 'mixer', 'dinner', 'gathering', 'welcome'], label: 'Community gatherings and social activity.' }
};

// ═══════════════════════════════════════════
// 2. STATE
// ═══════════════════════════════════════════

let currentMode = 'ft-feed';   // ft-feed | luma | manual
let currentWindow = 'all';     // all | past | future
let normalizedEvents = [];     // NormalizedEvent[]
let floorSummaries = {};       // { [floorCode]: FloorSummary }
let historicalEvents = [];     // Historical event seed data
let narrativeResults = [];     // FloorNarrative[]

// ═══════════════════════════════════════════
// 3. DOM REFERENCES
// ═══════════════════════════════════════════

const $ = id => document.getElementById(id);

const els = {
  btnLoad:      $('btn-load-data'),
  btnNormalize: $('btn-normalize'),
  btnGenerate:  $('btn-generate'),
  btnCopyHtml:  $('btn-copy-html'),
  btnCopyMd:    $('btn-copy-md'),
  ftFeedInput:  $('ft-feed-input'),
  lumaInput:    $('luma-input'),
  floorNotes:   $('floor-notes'),
  ftSection:    $('ft-feed-section'),
  lumaSection:  $('luma-section'),
  notesSection: $('notes-section'),
  eventSummary: $('event-summary'),
  floorMap:     $('floor-map-preview'),
  floorMapSection: $('floor-map-section'),
  output:       $('hyperblog-output'),
  overlay:      $('pipeline-overlay'),
  fileUpload:   $('json-file-upload'),
  fileStatus:   $('file-upload-status'),
  btnFetchLive: $('btn-fetch-live'),
  btnPreview: $('btn-preview'),
  dataSourceStatus: $('data-source-status')
};

// ═══════════════════════════════════════════
// 4. SOURCE MODE SWITCHING
// ═══════════════════════════════════════════

document.querySelectorAll('#mode-selector .mode-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#mode-selector .mode-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentMode = btn.dataset.mode;

    els.ftSection.classList.toggle('hidden', currentMode !== 'ft-feed');
    els.lumaSection.classList.toggle('hidden', currentMode !== 'luma');
  });
});

// Time Window Toggle
document.querySelectorAll('#time-toggle .mode-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#time-toggle .mode-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentWindow = btn.dataset.window;
  });
});

// File Upload
els.fileUpload.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  els.fileStatus.textContent = file.name;
  const reader = new FileReader();
  reader.onload = (ev) => {
    els.ftFeedInput.value = ev.target.result;
  };
  reader.readAsText(file);
});

// ═══════════════════════════════════════════
// 5. SOURCE ADAPTERS
// ═══════════════════════════════════════════

function parseFTFeed(jsonStr) {
  let raw;
  try { raw = JSON.parse(jsonStr); } catch { return []; }
  if (!Array.isArray(raw)) return [];

  return raw.map((e, i) => ({
    id:          e.id || `evt_${i + 1}`,
    title:       e.title || 'Untitled Event',
    start_at:    e.start_at || null,
    end_at:      e.end_at || null,
    description: e.description || '',
    url:         e.url || null,
    source:      'sample',
    _source:     'sample',
    floor_code:  e.floor_code || null,
    floor_name:  e.floor_name || null,
    tags:        Array.isArray(e.tags) ? e.tags : [],
    visibility:  e.visibility || 'unknown'
  }));
}

/**
 * Normalize events from the /api/luma response into the pipeline schema.
 * Luma API uses: startAt, floorNumber, locationRaw
 * Pipeline needs: start_at, floor_code, floor_name
 */
function parseLumaApiEvents(lumaEvents, mode) {
  if (!Array.isArray(lumaEvents)) return [];

  const FLOOR_NUMBER_TO_CODE = {
    2: 'F2', 6: 'F6', 9: 'F9', 11: 'F11',
    1: 'General', 4: 'General', 7: 'General',
    10: 'General', 14: 'General', 16: 'General'
  };

  return lumaEvents.map((e, i) => {
    const floorCode = e.floorNumber ? (FLOOR_NUMBER_TO_CODE[e.floorNumber] || 'General') : null;
    const floorName = floorCode && TOWER_FLOORS[floorCode] ? TOWER_FLOORS[floorCode] : null;

    // Infer floor from location text if floorNumber missing
    let inferredFloor = floorCode;
    if (!inferredFloor && e.locationRaw) {
      const m = e.locationRaw.match(/floor\s*(\d+)/i);
      if (m) inferredFloor = FLOOR_NUMBER_TO_CODE[parseInt(m[1])] || 'General';
    }

    return {
      id:          e.id || `luma_${i + 1}`,
      title:       e.title || 'Untitled Event',
      start_at:    e.startAt || null,
      end_at:      e.endAt || null,
      description: e.description || '',
      url:         e.url || null,
      source:      mode === 'live-scraped' ? 'live' : 'sample',
      _source:     mode === 'live-scraped' ? 'live' : 'sample',
      floor_code:  inferredFloor || null,
      floor_name:  floorName || (e.locationRaw || null),
      tags:        [],
      visibility:  'public'
    };
  });
}

function parseLumaText(text) {
  if (!text.trim()) return [];
  return text.split('\n')
    .map(l => l.replace(/^[•\-\*]\s*/, '').trim())
    .filter(l => l.length > 3)
    .map((line, i) => ({
      id:          `luma_${i + 1}`,
      title:       line,
      start_at:    null,
      end_at:      null,
      description: '',
      url:         null,
      source:      'luma',
      floor_code:  null,
      floor_name:  null,
      tags:        [],
      visibility:  'unknown'
    }));
}

// ═══════════════════════════════════════════
// 6. FLOOR MAPPER
// ═══════════════════════════════════════════

function inferFloorCode(event) {
  // 1. Explicit
  if (event.floor_code && TOWER_FLOORS[event.floor_code]) return event.floor_code;

  // 2. Explicit tag match
  const floorTag = (event.floor_code || '').match(/^F\d+$/i);
  if (floorTag) return floorTag[0].toUpperCase();

  // 3. Keyword inference
  const haystack = `${event.title} ${event.description}`.toLowerCase();
  for (const [kw, floor] of Object.entries(KEYWORDS_TO_FLOOR)) {
    if (haystack.includes(kw)) return floor;
  }

  return 'General';
}

function buildFloorSummaries(events) {
  const floors = {};

  // Seed known floors
  for (const [code, name] of Object.entries(TOWER_FLOORS)) {
    floors[code] = { floor_code: code, floor_name: name, events: [], signal_summary: '', activity_level: 'none' };
  }
  floors['General'] = { floor_code: 'General', floor_name: 'Tower Commons', events: [], signal_summary: '', activity_level: 'none' };

  for (const ev of events) {
    const code = inferFloorCode(ev);
    if (!floors[code]) {
      floors[code] = { floor_code: code, floor_name: TOWER_FLOORS[code] || 'Unassigned', events: [], signal_summary: '', activity_level: 'none' };
    }
    floors[code].events.push(ev);
  }

  // Activity levels
  for (const f of Object.values(floors)) {
    const n = f.events.length;
    f.activity_level = n === 0 ? 'none' : n === 1 ? 'light' : n <= 3 ? 'moderate' : 'high';
  }

  return floors;
}

// ═══════════════════════════════════════════
// 7. SIGNAL SYNTHESIZER
// ═══════════════════════════════════════════

function synthesizeSignal(floor, notesText) {
  const events = floor.events;
  if (events.length === 0) {
    floor.signal_summary = '';
    return;
  }

  const allText = events.map(e => `${e.title} ${e.description} ${e.tags.join(' ')}`).join(' ').toLowerCase();

  // Detect dominant pattern
  let bestPattern = null;
  let bestScore = 0;
  for (const [key, pat] of Object.entries(SIGNAL_PATTERNS)) {
    const score = pat.keywords.filter(kw => allText.includes(kw)).length;
    if (score > bestScore) { bestScore = score; bestPattern = key; }
  }

  // Activity summary
  let summary = '';
  if (events.length === 1) {
    summary = `Light activity this period, anchored by ${events[0].title}.`;
  } else if (events.length <= 3) {
    if (bestPattern && bestScore > 0) {
      summary = `Moderate activity. ${SIGNAL_PATTERNS[bestPattern].label}`;
    } else {
      summary = `Moderate activity with ${events.length} events this period.`;
    }
  } else {
    if (bestPattern && bestScore > 0) {
      summary = `Strong activity with consistent momentum. ${SIGNAL_PATTERNS[bestPattern].label}`;
    } else {
      summary = `Strong activity with ${events.length} events driving sustained momentum.`;
    }
  }

  // Append floor notes if present
  if (notesText) {
    const lines = notesText.split('\n');
    for (const line of lines) {
      const m = line.match(new RegExp(`^${floor.floor_code}:\\s*(.+)`, 'i'));
      if (m) {
        summary += ` ${m[1].trim()}`;
        break;
      }
    }
  }

  floor.signal_summary = summary;
}

// ═══════════════════════════════════════════
// 8. TIME FILTER
// ═══════════════════════════════════════════

function filterByWindow(events, window) {
  if (window === 'all') return events;
  const now = new Date();
  return events.filter(e => {
    if (!e.start_at) return true; // keep undated events
    const d = new Date(e.start_at);
    return window === 'past' ? d <= now : d > now;
  });
}

// ═══════════════════════════════════════════
// 9. RENDER HELPERS
// ═══════════════════════════════════════════

function renderEventSummary(events) {
  if (events.length === 0) {
    els.eventSummary.innerHTML = '<div class="empty-state">No events loaded.</div>';
    return;
  }
  const now = new Date();
  const past = events.filter(e => e.start_at && new Date(e.start_at) <= now).length;
  const future = events.filter(e => e.start_at && new Date(e.start_at) > now).length;
  const undated = events.filter(e => !e.start_at).length;

  // Per-floor counts
  const floorCounts = {};
  events.forEach(e => {
    const fc = inferFloorCode(e);
    floorCounts[fc] = (floorCounts[fc] || 0) + 1;
  });

  let html = `<div class="summary-grid">`;
  html += `<div class="summary-stat"><span class="stat-value">${events.length}</span><span class="stat-label">Total Events</span></div>`;
  html += `<div class="summary-stat"><span class="stat-value">${past}</span><span class="stat-label">Past 30 Days</span></div>`;
  html += `<div class="summary-stat"><span class="stat-value">${future}</span><span class="stat-label">Next 30 Days</span></div>`;
  if (undated > 0) html += `<div class="summary-stat"><span class="stat-value">${undated}</span><span class="stat-label">Undated</span></div>`;
  html += `</div>`;

  html += `<div class="floor-counts">`;
  for (const [code, count] of Object.entries(floorCounts).sort((a, b) => b[1] - a[1])) {
    const name = TOWER_FLOORS[code] || 'Commons';
    html += `<span class="floor-count-tag">${code === 'General' ? 'Commons' : code} <strong>${count}</strong></span>`;
  }
  html += `</div>`;

  els.eventSummary.innerHTML = html;
}

function renderFloorMap(summaries) {
  const active = Object.values(summaries).filter(f => f.events.length > 0);
  if (active.length === 0) {
    els.floorMap.innerHTML = '<div class="empty-state">No floor assignments yet.</div>';
    return;
  }

  let html = `<table class="floor-table">
    <thead><tr><th>Floor</th><th>Name</th><th>Events</th><th>Activity</th></tr></thead><tbody>`;

  const sorted = active.sort((a, b) => {
    if (a.floor_code === 'General') return 1;
    if (b.floor_code === 'General') return -1;
    return b.events.length - a.events.length;
  });

  for (const f of sorted) {
    html += `<tr>
      <td class="floor-code">${f.floor_code}</td>
      <td>${f.floor_name}</td>
      <td>${f.events.length}</td>
      <td><span class="activity-badge ${f.activity_level}">${f.activity_level}</span></td>
    </tr>`;
  }

  html += `</tbody></table>`;
  els.floorMap.innerHTML = html;
  els.floorMapSection.open = true;
}

// ═══════════════════════════════════════════
// 10. NARRATIVE HYPERBLOG COMPOSER
// ═══════════════════════════════════════════

/**
 * Load historical events from the seed file.
 */
async function loadHistoricalEvents() {
  try {
    const resp = await fetch('data/historical-events.json');
    if (resp.ok) {
      historicalEvents = await resp.json();
      console.log(`[Narrative] Loaded ${historicalEvents.length} historical events`);
    }
  } catch (err) {
    console.warn('[Narrative] Could not load historical events, continuing without them.');
    historicalEvents = [];
  }
}

// ═══════════════════════════════════════════
// SHARED HELPERS — Event Items, Floor Chips, Key Moment Cards
// ═══════════════════════════════════════════

/**
 * Render a floor chip for an event.
 */
function renderFloorChip(floorCode) {
  if (!floorCode) return '';
  const label = floorCode === 'General' ? 'Tower' : floorCode;
  return `<span class="floor-chip" data-floor="${floorCode}">${label}</span>`;
}

/**
 * Render a single event as a text + link row (for Highlights / Looking Ahead).
 * No media. Clean list item with floor chip.
 */
function renderEventListItem(ev) {
  const dateStr = ev.start_at
    ? new Date(ev.start_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    : '';
  const floorCode = inferFloorCode(ev);
  let html = `<li class="nl-event-item" data-floor="${floorCode}">`;
  html += renderFloorChip(floorCode);
  if (dateStr) html += `<span class="nl-event-date">${dateStr}</span>`;
  if (ev.url) {
    html += `<a class="nl-event-link" href="${ev.url}" target="_blank" rel="noopener">${ev.title}</a>`;
  } else {
    html += `<span class="nl-event-title">${ev.title}</span>`;
  }
  html += `</li>`;
  return html;
}

/**
 * Render a Key Moment card (hero card with optional media).
 */
function renderKeyMomentCard(km) {
  let html = `<div class="km-card" data-floor="${km.floor_code || 'General'}">`;

  // Optional media — YouTube embed, video embed, or image
  if (km.media && km.media.type === 'youtube' && km.media.src) {
    html += `<div class="km-media">`;
    html += `<iframe src="${km.media.src}" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
    html += `</div>`;
  } else if (km.media && km.media.type === 'video' && km.media.src) {
    html += `<div class="km-media">`;
    html += `<iframe src="${km.media.src}" frameborder="0" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media; web-share" allowfullscreen></iframe>`;
    html += `</div>`;
  } else if (km.media && km.media.type === 'image' && km.media.src) {
    html += `<div class="km-media">`;
    html += `<img src="${km.media.src}" alt="${km.title}" loading="lazy">`;
    html += `</div>`;
  }

  html += `<div class="km-content">`;
  html += renderFloorChip(km.floor_code);
  html += `<h3 class="km-title">${km.title}</h3>`;
  html += `<p class="km-desc">${km.description}</p>`;
  if (km.url) {
    html += `<a class="km-cta" href="${km.url}" target="_blank" rel="noopener">View on Luma →</a>`;
  }
  html += `</div>`;
  html += `</div>`;
  return html;
}

/**
 * Render a Forward Signal card (hero image + editorial future-facing content).
 */
function renderForwardSignalCard(card) {
  let html = `<div class="fs-card">`;

  // Hero image
  if (card.media && card.media.type === 'image' && card.media.src) {
    html += `<div class="fs-media">`;
    html += `<img src="${card.media.src}" alt="${card.title}" loading="lazy">`;
    html += `<div class="fs-media-overlay"></div>`;
    html += `</div>`;
  }

  html += `<div class="fs-content">`;
  html += `<div class="fs-meta">`;
  if (card.date) html += `<span class="fs-date">${card.date}</span>`;
  if (card.location) html += `<span class="fs-location">${card.location}</span>`;
  html += `</div>`;
  html += `<h3 class="fs-title">${card.title}</h3>`;
  html += `<p class="fs-desc">${card.description}</p>`;
  if (card.url) {
    html += `<a class="fs-cta" href="${card.url}" target="_blank" rel="noopener">Details \u2192</a>`;
  }
  html += `</div>`;
  html += `</div>`;
  return html;
}

/**
 * Render a Confluence card (text-only pattern-recognition insight).
 */
function renderConfluenceCard(card) {
  let html = `<div class="cf-card">`;
  html += `<div class="cf-content">`;
  if (card.date_range) html += `<span class="cf-date">${card.date_range}</span>`;
  html += `<h3 class="cf-title">${card.title}</h3>`;
  html += `<p class="cf-desc">${card.description}</p>`;
  html += `</div>`;
  html += `</div>`;
  return html;
}

/**
 * Build Rolling Pulse — 2–4 concise pattern-recognition bullet points.
 */
function buildRollingPulse(narratives, allEvents) {
  const bullets = [];
  const now = new Date();

  // Count activity
  const totalEvents = allEvents.length;
  const activeFloors = narratives.filter(n => !n._thin).length;
  if (totalEvents > 0) {
    bullets.push(`${totalEvents} events across ${activeFloors} active floors this period.`);
  }

  // Top signal floor
  const sorted = [...narratives].sort((a, b) =>
    (b.sourceEvents?.length || 0) - (a.sourceEvents?.length || 0)
  );
  if (sorted.length > 0 && sorted[0].sourceEvents?.length >= 2) {
    bullets.push(`Strongest signal from ${sorted[0].floorName} (${sorted[0].sourceEvents.length} events).`);
  }

  // Emerging threads across all floors
  const allThreads = narratives.flatMap(n => n.emergingThreads || []);
  const uniqueThreads = [...new Set(allThreads)].slice(0, 3);
  if (uniqueThreads.length > 0) {
    bullets.push(`Threads: ${uniqueThreads.join(', ')}.`);
  }

  // Thin floors
  const thin = narratives.filter(n => n._thin);
  if (thin.length > 0) {
    bullets.push(`${thin.length} floor${thin.length > 1 ? 's' : ''} with forming signals.`);
  }

  return bullets.slice(0, 4);
}

/**
 * Wire floor chip filtering on the output container.
 */
function wireFloorChipFilters(containerEl) {
  containerEl.addEventListener('click', (e) => {
    const chip = e.target.closest('.floor-chip');
    if (!chip) return;

    const floor = chip.dataset.floor;
    const isActive = chip.classList.contains('floor-chip-active');

    // Clear all active chips
    containerEl.querySelectorAll('.floor-chip').forEach(c => c.classList.remove('floor-chip-active'));

    if (isActive) {
      // De-filter: show all
      containerEl.querySelectorAll('.nl-event-item, .km-card').forEach(el => {
        el.style.display = '';
      });
    } else {
      // Activate this chip and filter
      containerEl.querySelectorAll(`.floor-chip[data-floor="${floor}"]`).forEach(c => c.classList.add('floor-chip-active'));
      containerEl.querySelectorAll('.nl-event-item, .km-card').forEach(el => {
        el.style.display = el.dataset.floor === floor ? '' : 'none';
      });
    }
  });
}

/**
 * Compose the full newsletter output with new section structure.
 */
function composeNarrativeHyperblog(narratives, allEvents) {
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

  // Split events by time
  const pastEvents = allEvents.filter(e => e.start_at && new Date(e.start_at) <= now);
  const futureEvents = allEvents.filter(e => e.start_at && new Date(e.start_at) > now);
  const undatedEvents = allEvents.filter(e => !e.start_at);

  // Counts
  const liveCount = allEvents.filter(e => e._source === 'live').length;
  const totalCount = allEvents.length;

  // Key Moments data
  const keyMoments = (window.KEY_MOMENTS || []).slice(0, 6);

  // Forward Signal + Confluence data
  const forwardSignal = (window.FORWARD_SIGNAL || []).slice(0, 4);
  const confluence = (window.CONFLUENCE || []).slice(0, 2);

  let h = '';

  // ── HEADER ──
  h += `<header class="hyperblog-header">`;
  h += `<h1 class="hyperblog-title">Frontier Tower</h1>`;
  h += `<p class="hyperblog-subtitle">Dispatches from 995 Market St</p>`;
  h += `<div class="hyperblog-meta">`;
  h += `<span class="meta-date">${dateStr}</span>`;
  h += `<span class="meta-sep">·</span>`;
  h += `<span class="meta-stat">${totalCount} events</span>`;
  if (liveCount > 0) {
    h += `<span class="meta-sep">·</span>`;
    h += `<span class="meta-stat source-live-text">${liveCount} live from Luma</span>`;
  }
  h += `</div>`;
  h += `</header>`;

  // ── FORWARD SIGNAL (PRIMARY — FIRST) ──
  if (forwardSignal.length > 0) {
    h += `<section class="fs-section" id="nl-forward-signal">`;
    h += `<div class="nl-section-header">`;
    h += `<h2 class="nl-section-title">\u{1F53A} Forward Signal</h2>`;
    h += `<span class="nl-section-badge">primary</span>`;
    h += `</div>`;
    h += `<div class="fs-grid">`;
    for (const card of forwardSignal) {
      h += renderForwardSignalCard(card);
    }
    h += `</div>`;
    h += `</section>`;
  }

  // ── ROLLING PULSE ──
  const pulseBullets = buildRollingPulse(narratives, allEvents);
  if (pulseBullets.length > 0) {
    h += `<section class="rolling-pulse">`;
    h += `<ul class="pulse-list">`;
    for (const bullet of pulseBullets) {
      h += `<li>${bullet}</li>`;
    }
    h += `</ul>`;
    h += `</section>`;
  }

  // ── HIGHLIGHTS FROM LAST 30 DAYS ──
  if (pastEvents.length > 0) {
    h += `<section class="nl-section" id="nl-highlights">`;
    h += `<div class="nl-section-header">`;
    h += `<h2 class="nl-section-title">Highlights from Last 30 Days</h2>`;
    h += `<span class="nl-section-count">${pastEvents.length}</span>`;
    h += `</div>`;
    h += `<ul class="nl-event-list">`;
    const sortedPast = [...pastEvents].sort((a, b) => new Date(b.start_at) - new Date(a.start_at));
    for (const ev of sortedPast) {
      h += renderEventListItem(ev);
    }
    h += `</ul>`;
    h += `</section>`;
  }

  // ── KEY MOMENTS ──
  if (keyMoments.length > 0) {
    h += `<section class="key-moments-section" id="nl-key-moments">`;
    h += `<div class="nl-section-header">`;
    h += `<h2 class="nl-section-title">Key Moments</h2>`;
    h += `<span class="nl-section-badge">curated</span>`;
    h += `</div>`;
    h += `<div class="km-grid">`;
    for (const km of keyMoments) {
      h += renderKeyMomentCard(km);
    }
    h += `</div>`;
    h += `</section>`;
  }

  // ── CONFLUENCE (FINAL — AFTER KEY MOMENTS) ──
  if (confluence.length > 0) {
    h += `<section class="cf-section" id="nl-confluence">`;
    h += `<div class="nl-section-header">`;
    h += `<h2 class="nl-section-title">\u{1F9ED} Confluence</h2>`;
    h += `<span class="nl-section-badge">pattern</span>`;
    h += `</div>`;
    h += `<div class="cf-grid">`;
    for (const card of confluence) {
      h += renderConfluenceCard(card);
    }
    h += `</div>`;
    h += `</section>`;
  }

  // ── LOOKING AHEAD ──
  if (futureEvents.length > 0) {
    h += `<section class="nl-section" id="nl-looking-ahead">`;
    h += `<div class="nl-section-header">`;
    h += `<h2 class="nl-section-title">Looking Ahead</h2>`;
    h += `<span class="nl-section-count">${futureEvents.length}</span>`;
    h += `</div>`;
    h += `<ul class="nl-event-list">`;
    const sortedFuture = [...futureEvents].sort((a, b) => new Date(a.start_at) - new Date(b.start_at));
    for (const ev of sortedFuture) {
      h += renderEventListItem(ev);
    }
    h += `</ul>`;
    h += `</section>`;
  }

  // ── OUTRO ──
  if (window.NarrativeGenerator && window.NarrativeGenerator.buildTowerOutro) {
    const outro = window.NarrativeGenerator.buildTowerOutro(narratives);
    if (outro) {
      h += `<section class="tower-outro"><p>${outro}</p></section>`;
    }
  }

  return h;
}

// Legacy composer kept for backwards compatibility
function composeHyperblog(summaries, events, notesText) {
  if (window.NarrativeGenerator && narrativeResults.length > 0) {
    return composeNarrativeHyperblog(narrativeResults, events);
  }
  const activeFloors = Object.values(summaries).filter(f => f.events.length > 0 && f.floor_code !== 'General');
  let h = `<h1 class="hblog-title">This Month at Frontier Tower</h1>`;
  h += `<p class="hblog-text">${events.length} events tracked across ${activeFloors.length} active floors.</p>`;
  for (const f of activeFloors) {
    h += `<div class="hblog-floor-panel"><h3 class="hblog-floor-name">${f.floor_code} — ${f.floor_name}</h3>`;
    if (f.signal_summary) h += `<p class="hblog-floor-signal">${f.signal_summary}</p>`;
    h += `</div>`;
  }
  return h;
}

// ═══════════════════════════════════════════
// EXPORT — Markdown + Standalone HTML
// ═══════════════════════════════════════════

function narrativesToMarkdown(narratives) {
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  const allEvents = narratives.flatMap(n => n.sourceEvents || []);
  const pastEvents = allEvents.filter(e => e.start_at && new Date(e.start_at) <= now);
  const futureEvents = allEvents.filter(e => e.start_at && new Date(e.start_at) > now);
  const keyMoments = (window.KEY_MOMENTS || []).slice(0, 6);

  const forwardSignal = (window.FORWARD_SIGNAL || []).slice(0, 4);
  const confluence = (window.CONFLUENCE || []).slice(0, 2);

  let md = `# Frontier Tower — Dispatches from 995 Market St\n\n`;
  md += `> ${dateStr} · ${allEvents.length} events\n\n`;

  // Forward Signal
  if (forwardSignal.length > 0) {
    md += `## \u{1F53A} Forward Signal\n\n`;
    for (const card of forwardSignal) {
      md += `### ${card.title}\n\n`;
      const meta = [card.date, card.location].filter(Boolean).join(' · ');
      if (meta) md += `*${meta}*\n\n`;
      md += `${card.description}\n\n`;
      if (card.url) md += `[Details \u2192](${card.url})\n\n`;
    }
    md += `---\n\n`;
  }

  // Rolling Pulse
  const pulseBullets = buildRollingPulse(narratives, allEvents);
  if (pulseBullets.length > 0) {
    for (const b of pulseBullets) md += `- ${b}\n`;
    md += `\n`;
  }
  md += `---\n\n`;

  // Highlights
  if (pastEvents.length > 0) {
    md += `## Highlights from Last 30 Days\n\n`;
    const sorted = [...pastEvents].sort((a, b) => new Date(b.start_at) - new Date(a.start_at));
    for (const ev of sorted) {
      const date = ev.start_at ? new Date(ev.start_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '';
      const floor = inferFloorCode(ev);
      const link = ev.url ? ` [→](${ev.url})` : '';
      md += `- \`${floor}\` **${ev.title}**${date ? ` (${date})` : ''}${link}\n`;
    }
    md += `\n---\n\n`;
  }

  // Key Moments
  if (keyMoments.length > 0) {
    md += `## Key Moments\n\n`;
    for (const km of keyMoments) {
      md += `### ${km.title}\n\n`;
      md += `${km.description}\n\n`;
      if (km.url) md += `[View on Luma →](${km.url})\n\n`;
    }
    md += `---\n\n`;
  }

  // Confluence
  if (confluence.length > 0) {
    md += `## \u{1F9ED} Confluence\n\n`;
    for (const card of confluence) {
      md += `### ${card.title}\n\n`;
      if (card.date_range) md += `*${card.date_range}*\n\n`;
      md += `${card.description}\n\n`;
    }
    md += `---\n\n`;
  }

  // Looking Ahead
  if (futureEvents.length > 0) {
    md += `## Looking Ahead\n\n`;
    const sorted = [...futureEvents].sort((a, b) => new Date(a.start_at) - new Date(b.start_at));
    for (const ev of sorted) {
      const date = ev.start_at ? new Date(ev.start_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '';
      const floor = inferFloorCode(ev);
      const link = ev.url ? ` [→](${ev.url})` : '';
      md += `- \`${floor}\` **${ev.title}**${date ? ` (${date})` : ''}${link}\n`;
    }
    md += `\n`;
  }

  // Outro
  if (window.NarrativeGenerator && window.NarrativeGenerator.buildTowerOutro) {
    const outro = window.NarrativeGenerator.buildTowerOutro(narratives);
    if (outro) md += `---\n\n*${outro}*\n`;
  }

  return md;
}

function narrativesToStandaloneHTML(narratives) {
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  const allEvents = narratives.flatMap(n => n.sourceEvents || []);
  const pastEvents = allEvents.filter(e => e.start_at && new Date(e.start_at) <= now);
  const futureEvents = allEvents.filter(e => e.start_at && new Date(e.start_at) > now);
  const keyMoments = (window.KEY_MOMENTS || []).slice(0, 6);
  const forwardSignal = (window.FORWARD_SIGNAL || []).slice(0, 4);
  const confluence = (window.CONFLUENCE || []).slice(0, 2);
  const pulseBullets = buildRollingPulse(narratives, allEvents);

  let outroText = '';
  if (window.NarrativeGenerator && window.NarrativeGenerator.buildTowerOutro) {
    outroText = window.NarrativeGenerator.buildTowerOutro(narratives);
  }

  let html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Frontier Tower — Dispatches | ${dateStr}</title>
<meta name="description" content="Dispatches from Frontier Tower, 995 Market St SF. ${allEvents.length} events.">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;700&display=swap" rel="stylesheet">
<style>
:root { --bg: #0A0A0A; --text: #EBEBEB; --accent: #938DEE; --dim: rgba(235,235,235,0.4); --border: rgba(147,141,238,0.12); --purple-dark: #764AE2; }
* { margin: 0; padding: 0; box-sizing: border-box; }
body { background: var(--bg); color: var(--text); font-family: 'Inter', sans-serif; line-height: 1.7; max-width: 720px; margin: 0 auto; padding: 3rem 1.5rem; }
h1 { font-family: 'Space Grotesk', sans-serif; font-size: 2rem; letter-spacing: -0.02em; margin-bottom: 0.25rem; }
.subtitle { color: var(--dim); font-size: 0.85rem; margin-bottom: 0.5rem; }
.meta { color: var(--dim); font-size: 0.75rem; margin-bottom: 1.5rem; }
.section-title { font-family: 'Space Grotesk', sans-serif; font-size: 1rem; text-transform: uppercase; letter-spacing: 0.06em; color: var(--accent); margin: 2rem 0 1rem; border-bottom: 1px solid var(--border); padding-bottom: 0.4rem; }
.pulse-list { list-style: none; padding: 0.5rem 0; margin: 0 0 1.5rem; border-top: 1px solid var(--border); border-bottom: 1px solid var(--border); }
.pulse-list li { font-size: 0.78rem; color: var(--dim); padding: 0.15rem 0; }
.pulse-list li::before { content: '·'; margin-right: 0.5rem; color: var(--accent); }
ul.event-list { list-style: none; padding: 0; }
ul.event-list li { font-size: 0.78rem; color: var(--dim); padding: 0.3rem 0; border-bottom: 1px solid rgba(255,255,255,0.03); display: flex; align-items: baseline; gap: 0.5rem; flex-wrap: wrap; }
.floor-tag { font-size: 0.55rem; text-transform: uppercase; letter-spacing: 0.08em; padding: 0.1rem 0.4rem; border: 1px solid var(--border); border-radius: 2px; color: var(--accent); font-family: 'Space Grotesk', sans-serif; }
.event-date { font-size: 0.65rem; color: rgba(235,235,235,0.3); }
a { color: var(--accent); text-decoration: none; }
a:hover { text-decoration: underline; }
.km-card { background: linear-gradient(135deg, rgba(118,74,226,0.06), rgba(10,10,10,0.8)); border: 1px solid rgba(147,141,238,0.15); border-radius: 6px; padding: 1.2rem 1.4rem; margin-bottom: 1rem; }
.km-card h3 { font-family: 'Space Grotesk', sans-serif; font-size: 0.95rem; margin: 0.3rem 0 0.4rem; }
.km-card p { font-size: 0.78rem; color: var(--dim); line-height: 1.6; margin: 0 0 0.5rem; }
.km-card a.cta { font-size: 0.7rem; color: var(--accent); text-transform: uppercase; letter-spacing: 0.06em; }
.km-card iframe { width: 100%; aspect-ratio: 16/9; border-radius: 4px; margin-bottom: 0.75rem; }
.km-card img { width: 100%; border-radius: 4px; margin-bottom: 0.75rem; }
.tower-outro { margin: 2rem 0 0; padding: 1rem 0; border-top: 1px solid var(--border); }
.tower-outro p { font-size: 0.78rem; line-height: 1.8; color: var(--dim); font-style: italic; }
</style>
</head>
<body>
<h1>Frontier Tower</h1>
<p class="subtitle">Dispatches from 995 Market St</p>
<p class="meta">${dateStr} · ${allEvents.length} events</p>
`;

  // Forward Signal
  if (forwardSignal.length > 0) {
    html += `<h2 class="section-title" style="color:#e17055;">\u{1F53A} Forward Signal</h2>\n`;
    for (const card of forwardSignal) {
      html += `<div class="km-card" style="margin-bottom:1.2rem;">\n`;
      if (card.media && card.media.type === 'image' && card.media.src) {
        html += `<img src="${card.media.src}" alt="${card.title}" style="width:100%;border-radius:4px 4px 0 0;max-height:220px;object-fit:cover;">\n`;
      }
      const meta = [card.date, card.location].filter(Boolean).join(' \u00B7 ');
      if (meta) html += `<p style="font-size:0.65rem;color:rgba(235,235,235,0.4);text-transform:uppercase;letter-spacing:0.08em;margin:0.8rem 1.2rem 0.2rem;">${meta}</p>\n`;
      html += `<h3 style="margin:0.2rem 1.2rem 0.4rem;">${card.title}</h3>\n`;
      html += `<p style="margin:0 1.2rem 1rem;">${card.description}</p>\n`;
      if (card.url) html += `<a class="cta" href="${card.url}" target="_blank" style="margin:0 1.2rem 1rem;display:inline-block;">Details \u2192</a>\n`;
      html += `</div>\n`;
    }
  }

  // Rolling Pulse
  if (pulseBullets.length > 0) {
    html += `<ul class="pulse-list">\n`;
    for (const b of pulseBullets) html += `<li>${b}</li>\n`;
    html += `</ul>\n`;
  }

  // Highlights
  if (pastEvents.length > 0) {
    html += `<h2 class="section-title">Highlights from Last 30 Days</h2>\n`;
    html += `<ul class="event-list">\n`;
    const sorted = [...pastEvents].sort((a, b) => new Date(b.start_at) - new Date(a.start_at));
    for (const ev of sorted) {
      const date = ev.start_at ? new Date(ev.start_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '';
      const floor = inferFloorCode(ev);
      const floorLabel = floor === 'General' ? 'Tower' : floor;
      html += `<li><span class="floor-tag">${floorLabel}</span>`;
      if (date) html += `<span class="event-date">${date}</span>`;
      if (ev.url) { html += `<a href="${ev.url}" target="_blank">${ev.title}</a>`; }
      else { html += `<span>${ev.title}</span>`; }
      html += `</li>\n`;
    }
    html += `</ul>\n`;
  }

  // Key Moments
  if (keyMoments.length > 0) {
    html += `<h2 class="section-title">Key Moments</h2>\n`;
    for (const km of keyMoments) {
      html += `<div class="km-card">\n`;
      if (km.media && km.media.type === 'youtube' && km.media.src) {
        html += `<iframe src="${km.media.src}" frameborder="0" allowfullscreen></iframe>\n`;
      } else if (km.media && km.media.type === 'video' && km.media.src) {
        html += `<iframe src="${km.media.src}" frameborder="0" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media; web-share" allowfullscreen></iframe>\n`;
      } else if (km.media && km.media.type === 'image' && km.media.src) {
        html += `<img src="${km.media.src}" alt="${km.title}">\n`;
      }
      const floorLabel = (km.floor_code === 'General' || !km.floor_code) ? 'Tower' : km.floor_code;
      html += `<span class="floor-tag">${floorLabel}</span>\n`;
      html += `<h3>${km.title}</h3>\n`;
      html += `<p>${km.description}</p>\n`;
      if (km.url) html += `<a class="cta" href="${km.url}" target="_blank">View on Luma →</a>\n`;
      html += `</div>\n`;
    }
  }

  // Confluence
  if (confluence.length > 0) {
    html += `<h2 class="section-title" style="color:#00cec9;">\u{1F9ED} Confluence</h2>\n`;
    for (const card of confluence) {
      html += `<div style="background:linear-gradient(135deg,rgba(0,206,201,0.06),rgba(10,10,10,0.8));border:1px solid rgba(0,206,201,0.15);border-radius:6px;padding:1.4rem 1.6rem;margin-bottom:1rem;border-left:3px solid rgba(0,206,201,0.4);">\n`;
      if (card.date_range) html += `<p style="font-size:0.65rem;color:rgba(235,235,235,0.4);text-transform:uppercase;letter-spacing:0.08em;margin:0 0 0.3rem;">${card.date_range}</p>\n`;
      html += `<h3 style="font-family:'Space Grotesk',sans-serif;font-size:0.95rem;margin:0 0 0.5rem;">${card.title}</h3>\n`;
      html += `<p style="font-size:0.78rem;color:rgba(235,235,235,0.5);line-height:1.7;margin:0;">${card.description}</p>\n`;
      html += `</div>\n`;
    }
  }

  // Looking Ahead
  if (futureEvents.length > 0) {
    html += `<h2 class="section-title">Looking Ahead</h2>\n`;
    html += `<ul class="event-list">\n`;
    const sorted = [...futureEvents].sort((a, b) => new Date(a.start_at) - new Date(b.start_at));
    for (const ev of sorted) {
      const date = ev.start_at ? new Date(ev.start_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '';
      const floor = inferFloorCode(ev);
      const floorLabel = floor === 'General' ? 'Tower' : floor;
      html += `<li><span class="floor-tag">${floorLabel}</span>`;
      if (date) html += `<span class="event-date">${date}</span>`;
      if (ev.url) { html += `<a href="${ev.url}" target="_blank">${ev.title}</a>`; }
      else { html += `<span>${ev.title}</span>`; }
      html += `</li>\n`;
    }
    html += `</ul>\n`;
  }

  // Outro
  if (outroText) {
    html += `<section class="tower-outro"><p>${outroText}</p></section>\n`;
  }

  html += `</body></html>`;
  return html;
}

// ═══════════════════════════════════════════
// 11. PIPELINE UI
// ═══════════════════════════════════════════

const delay = ms => new Promise(r => setTimeout(r, ms));

function setPipelineStep(i, status) {
  const el = $(`step-${i}`);
  if (!el) return;
  el.classList.remove('active', 'done');
  if (status === 'active') el.classList.add('active');
  if (status === 'done') el.classList.add('done');
}

// ═══════════════════════════════════════════
// 12. EVENT HANDLERS
// ═══════════════════════════════════════════

// Load Sample Data
els.btnLoad.addEventListener('click', async () => {
  try {
    const resp = await fetch('sample-events.json');
    const data = await resp.json();
    els.ftFeedInput.value = JSON.stringify(data, null, 2);
    doNormalize();
    els.dataSourceStatus.textContent = `Sample: ${normalizedEvents.length} events loaded`;
    els.dataSourceStatus.className = 'helper-text source-sample';
    console.log(`[Source] Loaded ${normalizedEvents.length} sample events from sample-events.json`);
  } catch (err) {
    els.ftFeedInput.value = JSON.stringify(EMBEDDED_SAMPLE, null, 2);
    doNormalize();
    els.dataSourceStatus.textContent = `Sample (fallback): ${normalizedEvents.length} events loaded`;
    els.dataSourceStatus.className = 'helper-text source-sample';
  }
});

// Fetch Live Events from /api/luma (ICS feed + FT API)
els.btnFetchLive.addEventListener('click', async () => {
  els.dataSourceStatus.textContent = 'Fetching live events...';
  els.dataSourceStatus.className = 'helper-text source-loading';

  try {
    const resp = await fetch('/api/luma');
    const data = await resp.json();

    if (!data.success) {
      throw new Error(data.error || 'API returned failure');
    }

    const mode = data.mode; // 'live-scraped' or 'fallback-demo'
    // Events from the new API are already in pipeline schema (start_at, floor_code, _source)
    const events = (data.events || []).map(e => ({
      ...e,
      _source: 'live',
      tags: e.tags || [],
      visibility: e.visibility || 'public'
    }));

    // Populate the FT Feed input with the normalized events
    els.ftFeedInput.value = JSON.stringify(events, null, 2);

    // Switch to ft-feed mode
    currentMode = 'ft-feed';
    document.querySelectorAll('#mode-selector .mode-btn').forEach(b => b.classList.remove('active'));
    document.querySelector('#mode-selector .mode-btn[data-mode="ft-feed"]').classList.add('active');
    els.ftSection.classList.remove('hidden');
    els.lumaSection.classList.add('hidden');

    // Normalize directly (events are already in the right format)
    normalizedEvents = events;
    floorSummaries = buildFloorSummaries(normalizedEvents);
    const notesText = els.floorNotes ? els.floorNotes.value : '';
    for (const f of Object.values(floorSummaries)) {
      synthesizeSignal(f, notesText);
    }
    renderEventSummary(normalizedEvents);
    renderFloorMap(floorSummaries);

    // Update status with stats
    const stats = data.stats || {};
    const sourceLabel = mode === 'live-scraped' ? 'Live' : 'Demo (fallback)';
    const detail = stats.luma ? `${stats.luma} from Luma` + (stats.ftApi ? `, ${stats.ftApi} from FT API` : '') : '';
    els.dataSourceStatus.textContent = `${sourceLabel}: ${events.length} events${detail ? ' (' + detail + ')' : ''}`;
    els.dataSourceStatus.className = mode === 'live-scraped' ? 'helper-text source-live' : 'helper-text source-sample';
    console.log(`[Source] Fetched ${events.length} live events (${detail || 'no stats'})`);

  } catch (err) {
    console.error('[Source] Failed to fetch live events:', err);
    els.dataSourceStatus.textContent = `Fetch failed: ${err.message}`;
    els.dataSourceStatus.className = 'helper-text source-error';
  }
});

// Normalize
function doNormalize() {
  if (currentMode === 'ft-feed') {
    normalizedEvents = parseFTFeed(els.ftFeedInput.value);
  } else if (currentMode === 'luma') {
    normalizedEvents = parseLumaText(els.lumaInput.value);
  } else {
    normalizedEvents = [];
  }

  // Apply time filter
  normalizedEvents = filterByWindow(normalizedEvents, currentWindow);

  // Build floor map
  floorSummaries = buildFloorSummaries(normalizedEvents);

  // Synthesize signals
  const notesText = els.floorNotes ? els.floorNotes.value : '';
  for (const f of Object.values(floorSummaries)) {
    synthesizeSignal(f, notesText);
  }

  // Render previews
  renderEventSummary(normalizedEvents);
  renderFloorMap(floorSummaries);
}

els.btnNormalize.addEventListener('click', doNormalize);

// Generate (rewired for narrative pipeline)
els.btnGenerate.addEventListener('click', async () => {
  // Make sure we have normalized data
  if (normalizedEvents.length === 0) doNormalize();

  els.overlay.classList.add('active');
  for (let i = 1; i <= 4; i++) setPipelineStep(i, 'idle');

  try {
    // Step 1: Load data
    setPipelineStep(1, 'active');
    await loadHistoricalEvents();
    await delay(300);
    setPipelineStep(1, 'done');

    // Step 2: Group by narrative floor
    setPipelineStep(2, 'active');
    const grouped = window.NarrativeFloorGrouper.groupByNarrativeFloor(normalizedEvents, historicalEvents);
    await delay(400);
    setPipelineStep(2, 'done');

    // Log source provenance breakdown
    const allMerged = [...(grouped['floor-9'] || []), ...(grouped['floor-6'] || []), ...(grouped['floor-2'] || []), ...(grouped['unassigned'] || [])];
    const liveCount = allMerged.filter(e => e._source === 'live').length;
    const sampleCount = allMerged.filter(e => e._source === 'sample').length;
    const historicalCount = allMerged.filter(e => e._source === 'historical').length;
    console.log(`[Narrative] Source provenance: ${liveCount} live, ${sampleCount} sample, ${historicalCount} historical (${allMerged.length} total)`);

    // Step 3: Generate narratives
    setPipelineStep(3, 'active');
    narrativeResults = window.NarrativeGenerator.generateAllNarratives(grouped);
    console.log('[Narrative] Generated narratives for', narrativeResults.map(n => n.floorSlug));
    await delay(500);
    setPipelineStep(3, 'done');

    // Step 4: Compose output
    setPipelineStep(4, 'active');
    const html = composeNarrativeHyperblog(narrativeResults, normalizedEvents);
    await delay(300);
    setPipelineStep(4, 'done');

    await delay(200);
    els.output.innerHTML = html;

    // Wire floor chip filtering
    wireFloorChipFilters(els.output);
  } finally {
    els.overlay.classList.remove('active');
  }
});

// Export
function toMarkdown(html) {
  return html
    .replace(/<h1[^>]*>(.*?)<\/h1>/g, '# $1\n\n')
    .replace(/<h2[^>]*>(.*?)<\/h2>/g, '## $1\n\n')
    .replace(/<h3[^>]*>(.*?)<\/h3>/g, '### $1\n\n')
    .replace(/<a[^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/g, '[$2]($1)')
    .replace(/<strong>(.*?)<\/strong>/g, '**$1**')
    .replace(/<ul[^>]*>/g, '').replace(/<\/ul>/g, '\n')
    .replace(/<li[^>]*>(.*?)<\/li>/g, '- $1\n')
    .replace(/<p[^>]*>(.*?)<\/p>/g, '$1\n\n')
    .replace(/<div[^>]*>/g, '').replace(/<\/div>/g, '')
    .replace(/<span[^>]*class="[^"]*status-tag[^"]*"[^>]*>(.*?)<\/span>/g, '`$1`')
    .replace(/<span[^>]*class="[^"]*event-date[^"]*"[^>]*>(.*?)<\/span>/g, '($1)')
    .replace(/<span[^>]*class="[^"]*activity-badge[^"]*"[^>]*>(.*?)<\/span>/g, '[$1]')
    .replace(/<span[^>]*>(.*?)<\/span>/g, '$1')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function copyToClipboard(text, btn) {
  navigator.clipboard.writeText(text).then(() => {
    const orig = btn.innerText;
    btn.innerText = 'Copied!';
    setTimeout(() => btn.innerText = orig, 1500);
  }).catch(() => {
    // Fallback
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    const orig = btn.innerText;
    btn.innerText = 'Copied!';
    setTimeout(() => btn.innerText = orig, 1500);
  });
}

els.btnCopyHtml.addEventListener('click', () => {
  if (narrativeResults.length > 0) {
    copyToClipboard(narrativesToStandaloneHTML(narrativeResults), els.btnCopyHtml);
  } else {
    copyToClipboard(els.output.innerHTML, els.btnCopyHtml);
  }
});
els.btnCopyMd.addEventListener('click', () => {
  if (narrativeResults.length > 0) {
    copyToClipboard(narrativesToMarkdown(narrativeResults), els.btnCopyMd);
  } else {
    copyToClipboard(els.output.innerText, els.btnCopyMd);
  }
});

// Preview — open standalone HTML in new tab
els.btnPreview.addEventListener('click', () => {
  if (narrativeResults.length === 0) {
    alert('Generate the newsletter first.');
    return;
  }
  const html = narrativesToStandaloneHTML(narrativeResults);
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank');
});

// ═══════════════════════════════════════════
// 13. EMBEDDED FALLBACK SAMPLE (if fetch fails)
// ═══════════════════════════════════════════

const EMBEDDED_SAMPLE = [
  { id:"evt_01", title:"FT Internal Hackathon Sprint 2", start_at:"2026-03-08T10:00:00", description:"48-hour hackathon sprint.", url:"https://lu.ma/ft-hackathon-2", floor_code:"F2", floor_name:"Spaceship", tags:["hackathon","build"], visibility:"internal" },
  { id:"evt_02", title:"Spaceship Co-working Wednesday", start_at:"2026-03-12T14:00:00", description:"Open co-working session on F2.", url:"https://lu.ma/ft-cowork-wed", floor_code:"F2", floor_name:"Spaceship", tags:["coworking"], visibility:"public" },
  { id:"evt_03", title:"Builder Demo Night", start_at:"2026-03-19T18:00:00", description:"Residents demo what they shipped.", url:"https://lu.ma/ft-demo-night", floor_code:"F2", floor_name:"Spaceship", tags:["demo","build"], visibility:"public" },
  { id:"evt_04", title:"Spaceship Strategy Sync", start_at:"2026-04-02T10:00:00", description:"Monthly planning for F2.", url:"https://lu.ma/ft-strategy-sync", floor_code:"F2", floor_name:"Spaceship", tags:["planning"], visibility:"internal" },
  { id:"evt_05", title:"Longevity Breakfast Circle", start_at:"2026-03-10T08:00:00", description:"Weekly accountability breakfast.", url:"https://lu.ma/ft-longevity-bfast", floor_code:"F11", floor_name:"Longevity & Health", tags:["breakfast","wellness","recurring"], visibility:"public" },
  { id:"evt_06", title:"Health Metrics Workshop", start_at:"2026-03-22T11:00:00", description:"Bio-tracking tools and protocols.", url:"https://lu.ma/ft-health-metrics", floor_code:"F11", floor_name:"Longevity & Health", tags:["workshop","health"], visibility:"public" },
  { id:"evt_07", title:"Accountability Tea Circle", start_at:"2026-04-07T08:30:00", description:"Morning session with tea and journaling.", url:"https://lu.ma/ft-tea-circle", floor_code:"F11", floor_name:"Longevity & Health", tags:["wellness","recurring"], visibility:"internal" },
  { id:"evt_08", title:"AI Agents Deep Dive", start_at:"2026-03-14T17:00:00", description:"Multi-agent orchestration patterns.", url:"https://lu.ma/ft-ai-agents", floor_code:"F9", floor_name:"AI", tags:["ai","workshop"], visibility:"public" },
  { id:"evt_09", title:"AI x Crypto Salon", start_at:"2026-03-26T18:30:00", description:"Cross-domain AI and decentralized systems.", url:"https://lu.ma/ft-ai-crypto", floor_code:"F9", floor_name:"AI", tags:["ai","salon"], visibility:"public" },
  { id:"evt_10", title:"LLM Paper Reading Group", start_at:"2026-04-04T16:00:00", description:"Bi-weekly paper reading: tool-use and reasoning.", url:"https://lu.ma/ft-paper-reading", floor_code:"F9", floor_name:"AI", tags:["ai","knowledge","recurring"], visibility:"internal" },
  { id:"evt_f6_01", title:"Open Mic Night: Music & Spoken Word", start_at:"2026-03-13T19:30:00", description:"Residents shared original music and spoken word. Raw energy.", url:"https://lu.ma/ft-open-mic", floor_code:"F6", floor_name:"Art & Music", tags:["music","performance","poetry"], visibility:"public" },
  { id:"evt_f6_02", title:"Late Night DJ Takeover", start_at:"2026-03-20T21:00:00", description:"Resident DJs running techno and ambient sets until late.", url:null, floor_code:"F6", floor_name:"Art & Music", tags:["DJ","techno","underground","music"], visibility:"public" },
  { id:"evt_f6_03", title:"Improv Comedy Lab", start_at:"2026-04-03T19:00:00", description:"Drop-in improv session. Learning to fail in front of people.", url:"https://lu.ma/ft-improv", floor_code:"F6", floor_name:"Art & Music", tags:["improv","comedy","performance"], visibility:"public" },
  { id:"evt_f6_04", title:"Poetry Slam & Dance Night", start_at:"2026-04-08T20:00:00", description:"Spoken word and dance. The floor's most chaotic event format.", url:null, floor_code:"F6", floor_name:"Art & Music", tags:["poetry","dance","performance","art"], visibility:"public" },
  { id:"evt_11", title:"Tower-wide Town Hall", start_at:"2026-03-15T12:00:00", description:"Monthly all-hands with floor updates.", url:"https://lu.ma/ft-townhall-mar", floor_code:null, floor_name:null, tags:["community"], visibility:"public" },
  { id:"evt_12", title:"New Resident Welcome Mixer", start_at:"2026-04-10T17:30:00", description:"Social mixer for new tower residents.", url:null, floor_code:null, floor_name:null, tags:["social"], visibility:"public" }
];
