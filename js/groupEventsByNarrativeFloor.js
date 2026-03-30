/**
 * Group Events by Narrative Floor
 * Merges live + historical events, deduplicates, and groups into narrative floors.
 *
 * Dedup strategy:
 *   Primary key:  floor_bucket | date | slugified_title
 *   Secondary:    first ~100 characters of normalized description
 *   Live events always take priority over historical.
 */

window.NarrativeFloorGrouper = (function() {

  /**
   * Slugify a string: lowercase, strip punctuation, collapse whitespace.
   */
  function slugify(str) {
    return (str || '')
      .toLowerCase()
      .replace(/[''""]/g, '')         // smart quotes
      .replace(/[^\w\s-]/g, '')       // strip punctuation
      .replace(/[\s_-]+/g, '-')       // collapse whitespace/dashes
      .replace(/^-+|-+$/g, '')        // trim leading/trailing dashes
      .trim();
  }

  /**
   * Normalize a description to its first ~100 characters for secondary dedup.
   */
  function normalizeDesc(desc) {
    if (!desc) return '';
    return desc.toLowerCase()
      .replace(/[^\w\s]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .substring(0, 100);
  }

  /**
   * Normalize a floor code to a narrative floor slug.
   * Also checks event title/description for floor-indicative keywords.
   */
  function resolveNarrativeFloor(event) {
    // 1. Direct floor_code mapping
    const code = event.floor_code;
    if (code && window.NARRATIVE_FLOOR_MAP[code]) {
      return window.NARRATIVE_FLOOR_MAP[code];
    }

    // 2. Check floor_name for known identities
    const floorName = (event.floor_name || '').toLowerCase();
    if (floorName.includes('spaceship')) return 'floor-2';
    if (floorName.includes('art') || floorName.includes('music')) return 'floor-6';
    if (floorName.includes('ai') || floorName.includes('autonomous')) return 'floor-9';

    // 3. Keyword inference from title + description
    const haystack = `${event.title || ''} ${event.description || ''}`.toLowerCase();
    const seeds = window.FLOOR_VOICE_SEEDS;

    // Score each floor by keyword matches
    let bestFloor = null;
    let bestScore = 0;

    for (const [floorSlug, seed] of Object.entries(seeds)) {
      let score = 0;
      for (const kw of seed.keyThemes) {
        if (haystack.includes(kw.toLowerCase())) score++;
      }
      if (score > bestScore) {
        bestScore = score;
        bestFloor = floorSlug;
      }
    }

    return bestScore >= 1 ? bestFloor : null;
  }

  /**
   * Generate a robust dedup key:
   *   floor_bucket | date | slugified_title
   */
  function dedupKey(event) {
    const floor = resolveNarrativeFloor(event) || 'unknown';
    const date = event.start_at ? event.start_at.substring(0, 10) : 'nodate';
    const title = slugify(event.title);
    return `${floor}|${date}|${title}`;
  }

  /**
   * Check if two events are soft-duplicates via description overlap.
   * Used as secondary check when primary keys are similar but not identical.
   */
  function isSoftDuplicate(existing, candidate) {
    const descA = normalizeDesc(existing.description);
    const descB = normalizeDesc(candidate.description);
    if (!descA || !descB) return false;
    // If first 60 normalized chars match, treat as duplicate
    return descA.length > 20 && descB.length > 20
      && descA.substring(0, 60) === descB.substring(0, 60);
  }

  /**
   * Merge live + historical events, deduplicate, group by narrative floor.
   *
   * @param {Array} liveEvents - Events from the current data source
   * @param {Array} historicalEvents - Events from historical-events.json
   * @returns {Object} - { 'floor-9': Event[], 'floor-6': Event[], 'floor-2': Event[], 'unassigned': Event[] }
   */
  function groupByNarrativeFloor(liveEvents, historicalEvents) {
    const merged = [];
    const seenKeys = new Set();
    const allMerged = [];  // for secondary dedup checks

    // Primary events take priority (may be live or sample)
    for (const ev of (liveEvents || [])) {
      const key = dedupKey(ev);
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        const tagged = { ...ev, _source: ev._source || 'live' };
        merged.push(tagged);
        allMerged.push(tagged);
      }
    }

    // Historical events fill gaps — check both primary key and description overlap
    for (const ev of (historicalEvents || [])) {
      const key = dedupKey(ev);
      if (seenKeys.has(key)) continue;

      // Secondary check: no soft-duplicate with any already-merged event
      const isDup = allMerged.some(existing => isSoftDuplicate(existing, ev));
      if (isDup) continue;

      seenKeys.add(key);
      const tagged = { ...ev, _source: 'historical' };
      merged.push(tagged);
      allMerged.push(tagged);
    }

    // Group into narrative floors — dynamically from config
    const groups = {};
    const floorSlugs = Object.keys(window.NARRATIVE_FLOORS || {});
    for (const slug of floorSlugs) {
      groups[slug] = [];
    }
    // Always have a frontier-tower catch-all
    if (!groups['frontier-tower']) groups['frontier-tower'] = [];

    for (const ev of merged) {
      const floor = resolveNarrativeFloor(ev);
      if (floor && groups[floor] !== undefined) {
        groups[floor].push(ev);
      } else {
        groups['frontier-tower'].push(ev);
      }
    }

    // Sort each group by date (newest first)
    for (const floorEvents of Object.values(groups)) {
      floorEvents.sort((a, b) => {
        if (!a.start_at) return 1;
        if (!b.start_at) return -1;
        return new Date(b.start_at) - new Date(a.start_at);
      });
    }

    return groups;
  }

  return { groupByNarrativeFloor, resolveNarrativeFloor, slugify };
})();
