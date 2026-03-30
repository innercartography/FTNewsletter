// api/luma.js
// Fetches live Frontier Tower events from two sources:
//   1. Luma ICS calendar feed (primary — fast, structured)
//   2. Frontier Tower berlinhouse API (secondary — requires API key)
//
// Based on the official data layer:
//   https://github.com/frontiertower/timeline/blob/master/src/lib/data.ts

const LUMA_ICS_URL = 'https://api2.luma.com/ics/get?entity=calendar&id=cal-Sl7q1nHTRXQzjP2';
const FT_API_URL = 'https://api.berlinhouse.com/events/';

// Location → room/floor normalization (from official FT timeline repo)
const LOCATION_MAP = {
  'spaceship': 'spaceship',
  'floor 2': 'spaceship',
  'floor_2': 'spaceship',
  'arts-music-default': 'f6',
  'arts & music': 'f6',
  'arts and music': 'f6',
  'artificial intelligence': 'f9',
  '9th-floor-annex': 'f9-annex',
  'f9-annex': 'f9-annex',
  'longevity': 'f11',
  'floor 11': 'f11',
  'longevity & health': 'f11',
  'biotech': 'f8',
  'floor 8': 'f8',
  'ethereum': 'f12',
  'floor 12': 'f12',
  'makerspace': 'f7',
  'maker space': 'f7',
  'floor 7': 'f7',
  'human flourishing': 'f14',
  'floor 14': 'f14',
  'floor 16': 'f16',
  'rooftop': 'f17',
  'hard tech': 'f4',
  'robotics': 'f4',
};

function normalizeLocation(location) {
  if (!location) return 'frontier-tower';
  const lower = location.toLowerCase();

  // Exact match
  if (LOCATION_MAP[lower]) return LOCATION_MAP[lower];

  // Partial match
  for (const [key, val] of Object.entries(LOCATION_MAP)) {
    if (lower.includes(key)) return val;
  }

  return 'frontier-tower';
}

// Map room slug to narrative floor code
function roomToFloorCode(room) {
  if (!room) return null;
  if (room === 'spaceship' || room === 'f2') return 'F2';
  if (room === 'f6') return 'F6';
  if (room === 'f9' || room === 'f9-annex') return 'F9';
  if (room === 'f11' || room === 'f11-annex') return 'F11';
  if (room === 'f8') return 'F8';
  if (room === 'f12') return 'F12';
  if (room === 'f7') return 'F7';
  if (room === 'f14' || room.startsWith('14th-') || room.startsWith('f14')) return 'F14';
  if (room === 'f4') return 'F4';
  if (room.startsWith('f16') || room === 'rooftop-lounge') return 'F16';
  if (room === 'f17') return 'F17';
  return 'General';
}

// Simple ICS parser (no external dependency needed)
function parseICS(text) {
  const events = [];
  const blocks = text.split('BEGIN:VEVENT');

  for (let i = 1; i < blocks.length; i++) {
    const block = blocks[i].split('END:VEVENT')[0];

    const get = (key) => {
      const re = new RegExp(`^${key}[;:](.*)`, 'm');
      const m = block.match(re);
      if (!m) return '';
      // Handle multi-line values
      let val = m[1];
      // Handle property parameters (e.g., DTSTART;VALUE=DATE:20260101)
      if (val.includes(':')) {
        // Check if this is a parameter-value pair like TZID=...:actual_value
        const colonIdx = val.indexOf(':');
        // If before the colon is a parameter (no spaces, has =), take after colon
        if (!val.substring(0, colonIdx).includes(' ') && val.substring(0, colonIdx).includes('=')) {
          val = val.substring(colonIdx + 1);
        }
      }
      return val.replace(/\\n/g, '\n').replace(/\\,/g, ',').trim();
    };

    const uid = get('UID');
    const summary = get('SUMMARY');
    const dtstart = get('DTSTART');
    const dtend = get('DTEND');
    const description = get('DESCRIPTION');
    const location = get('LOCATION');

    if (summary && dtstart) {
      // Parse ICS date format (20260328T170000Z or 20260328)
      let startAt = null;
      if (dtstart.length >= 8) {
        const y = dtstart.substring(0, 4);
        const mo = dtstart.substring(4, 6);
        const d = dtstart.substring(6, 8);
        if (dtstart.length >= 15) {
          const h = dtstart.substring(9, 11);
          const mi = dtstart.substring(11, 13);
          const s = dtstart.substring(13, 15);
          startAt = `${y}-${mo}-${d}T${h}:${mi}:${s}Z`;
        } else {
          startAt = `${y}-${mo}-${d}T00:00:00Z`;
        }
      }

      let endAt = null;
      if (dtend && dtend.length >= 8) {
        const y = dtend.substring(0, 4);
        const mo = dtend.substring(4, 6);
        const d = dtend.substring(6, 8);
        if (dtend.length >= 15) {
          const h = dtend.substring(9, 11);
          const mi = dtend.substring(11, 13);
          const s = dtend.substring(13, 15);
          endAt = `${y}-${mo}-${d}T${h}:${mi}:${s}Z`;
        }
      }

      const room = normalizeLocation(location);
      const floorCode = roomToFloorCode(room);

      // Extract host from description
      let host = null;
      if (description) {
        const hostMatch = description.match(/Hosted by (.+)/);
        if (hostMatch) host = hostMatch[1].split('\n')[0].trim();
      }

      // Clean description — strip Luma footer
      let cleanDesc = description || '';
      const footerIdx = cleanDesc.indexOf('Powered by Luma');
      if (footerIdx > 0) cleanDesc = cleanDesc.substring(0, footerIdx).trim();
      // Also strip "Hosted by..." line
      cleanDesc = cleanDesc.replace(/Hosted by .+$/m, '').trim();
      // Cap length
      if (cleanDesc.length > 300) cleanDesc = cleanDesc.substring(0, 297) + '...';

      events.push({
        id: uid ? `luma-${uid}` : `luma-${i}`,
        title: summary,
        start_at: startAt,
        end_at: endAt,
        description: cleanDesc,
        host: host,
        floor_code: floorCode,
        floor_name: location || null,
        room: room,
        source: 'luma',
        _source: 'live',
        tags: [],
        visibility: 'public'
      });
    }
  }

  return events;
}

// Fetch from Frontier Tower berlinhouse API (if API key is available)
async function fetchFTApiEvents() {
  const apiKey = process.env.FRONTIER_TOWER_API_KEY;
  if (!apiKey) return [];

  const events = [];
  try {
    let nextUrl = FT_API_URL;
    let pages = 0;

    while (nextUrl && pages < 5) {
      pages++;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);

      const resp = await fetch(nextUrl, {
        signal: controller.signal,
        headers: {
          'X-API-Key': apiKey,
          'Accept': 'application/json'
        }
      });
      clearTimeout(timeout);

      if (!resp.ok) break;
      const json = await resp.json();

      if (json.results && Array.isArray(json.results)) {
        for (const e of json.results) {
          const room = normalizeLocation(e.location);
          events.push({
            id: `ft-${e.id}`,
            title: e.name,
            start_at: e.startsAt,
            end_at: e.endsAt,
            description: e.description || '',
            host: e.host || null,
            floor_code: roomToFloorCode(room),
            floor_name: e.displayLocation || e.location || null,
            room: room,
            source: 'frontier-tower',
            _source: 'live',
            tags: [],
            visibility: 'public'
          });
        }
      }
      nextUrl = json.next;
    }
  } catch (err) {
    console.error('[FT API] Error:', err.message);
  }
  return events;
}

// ─── Rate limiter (in-memory, per IP) ───
const rateStore = new Map(); // ip → { count, resetAt }
const RATE_LIMIT = 10;       // max requests
const RATE_WINDOW_MS = 60000; // per 1 minute

function checkRateLimit(ip) {
  const now = Date.now();
  let entry = rateStore.get(ip);
  if (!entry || now > entry.resetAt) {
    entry = { count: 0, resetAt: now + RATE_WINDOW_MS };
    rateStore.set(ip, entry);
  }
  entry.count++;
  // Cleanup old entries every 100 requests
  if (rateStore.size > 100) {
    for (const [k, v] of rateStore) { if (now > v.resetAt) rateStore.delete(k); }
  }
  return entry.count <= RATE_LIMIT;
}

// ─── Allowed origins ───
const ALLOWED_ORIGINS = [
  'http://localhost:3456',
  'http://127.0.0.1:3456',
  'https://frontiertower.io',
  'https://www.frontiertower.io',
  'https://ft0.sh',
];

// ─── Response cache (avoid hammering upstream) ───
let cachedResponse = null;
let cacheTimestamp = 0;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

module.exports = async function handler(request, response) {
  if (request.method !== 'GET') {
    return response.status(405).json({ error: 'Method not allowed' });
  }

  // CORS — restrict to known origins
  const origin = request.headers.origin || request.headers.referer || '';
  const matchedOrigin = ALLOWED_ORIGINS.find(o => origin.startsWith(o));
  response.setHeader('Access-Control-Allow-Origin', matchedOrigin || ALLOWED_ORIGINS[0]);
  response.setHeader('Access-Control-Allow-Credentials', 'true');

  // Rate limiting
  const ip = request.headers['x-forwarded-for'] || request.socket?.remoteAddress || 'unknown';
  if (!checkRateLimit(ip)) {
    return response.status(429).json({ success: false, error: 'Rate limit exceeded. Max 10 requests per minute.' });
  }

  // Return cached response if fresh
  if (cachedResponse && (Date.now() - cacheTimestamp < CACHE_TTL_MS)) {
    return response.status(200).json(cachedResponse);
  }

  try {
    // 1. Fetch from Luma ICS feed (fast, no auth needed)
    console.log('[Luma] Fetching ICS from', LUMA_ICS_URL);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);

    const icsResp = await fetch(LUMA_ICS_URL, {
      signal: controller.signal,
      headers: { 'User-Agent': 'FrontierTower-Hyperblog/1.0' }
    });
    clearTimeout(timeout);

    let lumaEvents = [];
    if (icsResp.ok) {
      const icsText = await icsResp.text();
      lumaEvents = parseICS(icsText);
      console.log(`[Luma] Parsed ${lumaEvents.length} events from ICS feed`);
    } else {
      console.log(`[Luma] ICS fetch returned ${icsResp.status}`);
    }

    // 2. Fetch from FT berlinhouse API (if key available)
    const ftEvents = await fetchFTApiEvents();
    if (ftEvents.length > 0) {
      console.log(`[FT API] Fetched ${ftEvents.length} events`);
    }

    // 3. Merge + deduplicate
    const allEvents = [...lumaEvents, ...ftEvents];
    const seen = new Set();
    const deduped = [];
    for (const ev of allEvents) {
      const key = `${ev.title}|${ev.start_at ? ev.start_at.substring(0, 10) : ''}`;
      if (!seen.has(key)) {
        seen.add(key);
        deduped.push(ev);
      }
    }

    console.log(`[Live Feed] Total: ${deduped.length} events (${lumaEvents.length} luma, ${ftEvents.length} FT API)`);

    const payload = {
      success: true,
      source: 'luma-ics + ft-api',
      mode: deduped.length > 0 ? 'live-scraped' : 'fallback-demo',
      events: deduped,
      stats: {
        luma: lumaEvents.length,
        ftApi: ftEvents.length,
        total: deduped.length
      }
    };

    // Cache the response
    cachedResponse = payload;
    cacheTimestamp = Date.now();

    return response.status(200).json(payload);

  } catch (error) {
    console.error('[Live Feed] Error:', error.message);
    return response.status(200).json({
      success: true,
      source: 'error-fallback',
      mode: 'fallback-demo',
      events: [],
      error: error.message
    });
  }
}
