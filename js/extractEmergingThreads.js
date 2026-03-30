/**
 * Emerging Thread Extractor
 * Identifies top 3–5 emerging threads from scored themes.
 * Returns short phrase clusters grounded in actual event content.
 *
 * Quality controls:
 *   - Semantic dedup: threads with overlapping keyword sets are merged
 *   - Max 5 threads per floor
 *   - Each thread must be backed by ≥1 matching event
 *   - No near-duplicate labels (edit distance / word overlap check)
 */

window.ThreadExtractor = (function() {

  /**
   * Semantic similarity groups — themes that map to the same concept.
   * If two themes share a group, only the first (higher-scored) thread wins.
   */
  const SEMANTIC_GROUPS = {
    'agent-systems':    ['agent', 'autonomous', 'harness'],
    'execution':        ['execution', 'workflow', 'loop'],
    'prototyping':      ['prototype', 'build'],
    'research':         ['research'],
    'orchestration':    ['orchestration'],
    'memory':           ['memory'],
    'live-performance': ['music', 'DJ', 'techno'],
    'stage-work':       ['performance', 'improv', 'clown'],
    'written-word':     ['poetry'],
    'material-art':     ['fashion'],
    'underground':      ['underground'],
    'builder-events':   ['hackathon', 'builders', 'build'],
    'governance':       ['governance', 'coordination', 'decentralized'],
    'public-access':    ['open day', 'onboarding'],
    'founder':          ['founders'],
    'decentral-infra':  ['bittensor']
  };

  /**
   * Thread template fragments keyed by theme keyword.
   * These are combined with actual event data to produce grounded threads.
   */
  const THREAD_TEMPLATES = {
    // Floor 9
    'agent':         (events) => buildThread('agent systems', events, ['agent', 'autonomous']),
    'orchestration': (events) => buildThread('orchestration patterns', events, ['orchestration', 'multi-agent', 'coordination']),
    'harness':       (events) => buildThread('execution harnesses', events, ['harness', 'execution']),
    'workflow':      (events) => buildThread('workflow architecture', events, ['workflow', 'pipeline']),
    'autonomous':    (events) => buildThread('autonomous loops', events, ['autonomous', 'loop']),
    'memory':        (events) => buildThread('memory systems', events, ['memory', 'vector', 'retrieval']),
    'execution':     (events) => buildThread('execution patterns', events, ['execution', 'loop', 'retry']),
    'prototype':     (events) => buildThread('live prototyping', events, ['prototype', 'demo', 'ship']),
    'research':      (events) => buildThread('research threads', events, ['paper', 'reading', 'research']),
    'build':         (events) => buildThread('build sessions', events, ['build', 'ship', 'sprint']),

    // Floor 6
    'music':         (events) => buildThread('live music', events, ['music', 'DJ', 'set', 'techno']),
    'performance':   (events) => buildThread('stage work', events, ['performance', 'improv', 'spoken']),
    'clown':         (events) => buildThread('physical comedy', events, ['clown', 'comedy', 'movement']),
    'improv':        (events) => buildThread('improv sessions', events, ['improv', 'drop-in']),
    'poetry':        (events) => buildThread('spoken word', events, ['poetry', 'spoken', 'word']),
    'fashion':       (events) => buildThread('wearable art', events, ['fashion', 'wearable']),
    'DJ':            (events) => buildThread('DJ sets', events, ['DJ', 'techno', 'ambient']),
    'techno':        (events) => buildThread('electronic sound', events, ['techno', 'ambient', 'electronic']),
    'underground':   (events) => buildThread('underground culture', events, ['underground', 'late', 'night']),

    // Floor 2
    'open day':      (events) => buildThread('public access', events, ['open day', 'tour', 'public']),
    'hackathon':     (events) => buildThread('hackathon energy', events, ['hackathon', 'sprint', '48']),
    'governance':    (events) => buildThread('governance work', events, ['governance', 'policy', 'budget']),
    'bittensor':     (events) => buildThread('decentralized infra', events, ['bittensor', 'subnet']),
    'decentralized': (events) => buildThread('decentralized coordination', events, ['decentralized', 'governance']),
    'builders':      (events) => buildThread('builder cohorts', events, ['builders', 'build', 'ship']),
    'founders':      (events) => buildThread('founder activity', events, ['founders', 'founder']),
    'coordination':  (events) => buildThread('coordination work', events, ['coordination', 'sync', 'planning']),
    'onboarding':    (events) => buildThread('onboarding flow', events, ['onboarding', 'orientation', 'new resident'])
  };

  /**
   * Build a grounded thread description from matching events.
   */
  function buildThread(label, events, keywords) {
    const matching = events.filter(e => {
      const text = `${e.title || ''} ${e.description || ''}`.toLowerCase();
      return keywords.some(kw => text.includes(kw.toLowerCase()));
    });

    if (matching.length === 0) return null;

    // Extract a specific detail from the most recent matching event
    const recent = matching[0];
    const detail = extractDetail(recent);

    return {
      label: label,
      detail: detail,
      eventCount: matching.length,
      sourceEvents: matching.map(e => e.id || e.title)
    };
  }

  /**
   * Extract a concrete, specific detail from an event description.
   * Avoids generic summaries — pulls actual content.
   */
  function extractDetail(event) {
    const desc = event.description || '';
    if (!desc) return event.title;

    // Try to extract the first concrete sentence/clause
    const sentences = desc.split(/[.!]/).filter(s => s.trim().length > 10);
    if (sentences.length > 0) {
      let detail = sentences[0].trim();
      // Cap length
      if (detail.length > 100) detail = detail.substring(0, 97) + '...';
      return detail;
    }

    return event.title;
  }

  /**
   * Determine the semantic group for a theme keyword.
   */
  function getSemanticGroup(themeKey) {
    for (const [group, members] of Object.entries(SEMANTIC_GROUPS)) {
      if (members.includes(themeKey)) return group;
    }
    return themeKey; // use theme itself as a unique group
  }

  /**
   * Check if two thread labels are near-duplicates via word overlap.
   */
  function areLabelsOverlapping(a, b) {
    const wordsA = new Set(a.toLowerCase().split(/\s+/));
    const wordsB = new Set(b.toLowerCase().split(/\s+/));
    let overlap = 0;
    for (const w of wordsA) {
      if (wordsB.has(w) && w.length > 2) overlap++;
    }
    const minSize = Math.min(wordsA.size, wordsB.size);
    return minSize > 0 && (overlap / minSize) >= 0.6;
  }

  /**
   * Extract emerging threads for a floor.
   *
   * @param {Array} events - Events for this floor
   * @param {Array} rankedThemes - Output from ThemeScorer.getTopThemes()
   * @param {number} maxThreads - Maximum threads to return (3–5)
   * @returns {Array} - Array of { label, detail, eventCount, sourceEvents }
   */
  function extractThreads(events, rankedThemes, maxThreads = 5) {
    if (!events || events.length === 0 || !rankedThemes || rankedThemes.length === 0) {
      return [];
    }

    const threads = [];
    const seenLabels = new Set();
    const seenSemanticGroups = new Set();

    for (const theme of rankedThemes) {
      const templateFn = THREAD_TEMPLATES[theme.theme];
      if (!templateFn) continue;

      // Semantic dedup: skip if this theme's semantic group already has a thread
      const group = getSemanticGroup(theme.theme);
      if (seenSemanticGroups.has(group)) continue;

      const thread = templateFn(events);
      if (!thread) continue;

      // Label dedup: skip if label is too similar to an existing thread
      if (seenLabels.has(thread.label)) continue;
      const tooSimilar = threads.some(t => areLabelsOverlapping(t.label, thread.label));
      if (tooSimilar) continue;

      seenLabels.add(thread.label);
      seenSemanticGroups.add(group);
      threads.push(thread);

      if (threads.length >= maxThreads) break;
    }

    return threads;
  }

  return { extractThreads };
})();
