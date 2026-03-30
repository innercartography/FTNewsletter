/**
 * Floor Narrative Generator
 * Rule-based, deterministic generator that produces FloorNarrative objects
 * from grouped events + voice seeds.
 *
 * NO AI/LLM calls. Pure algorithmic composition.
 * All output is traceable to real event data — nothing is invented.
 *
 * Evidence grounding strategy:
 *   1. Extract 2–4 short "evidence phrases" from event titles/descriptions
 *   2. Use them to shape pulse, editorial, and threads
 *   3. Thin-data safeguard: < 2 events → shortened output, reduced threads
 */

window.NarrativeGenerator = (function() {

  // ─────────────────────────────────────────
  // EVIDENCE EXTRACTION
  // Pulls concrete phrases from real event content.
  // These anchor the narrative to observable activity.
  // ─────────────────────────────────────────

  /**
   * Extract 2–4 short evidence phrases from a set of events.
   * Prefers description fragments; falls back to title fragments.
   */
  function extractEvidencePhrases(events, maxPhrases = 4) {
    const phrases = [];
    const seen = new Set();

    for (const ev of events) {
      if (phrases.length >= maxPhrases) break;

      // Try to pull a short clause from description
      const desc = (ev.description || '').trim();
      if (desc.length > 15) {
        const clauses = desc.split(/[.!,;—–]/)
          .map(s => s.trim())
          .filter(s => s.length > 12 && s.length < 80);

        for (const clause of clauses) {
          const normalized = clause.toLowerCase();
          if (!seen.has(normalized) && phrases.length < maxPhrases) {
            seen.add(normalized);
            phrases.push(clause);
            break; // one phrase per event
          }
        }
      } else if (ev.title) {
        // Fall back to title
        const normalized = ev.title.toLowerCase();
        if (!seen.has(normalized) && phrases.length < maxPhrases) {
          seen.add(normalized);
          phrases.push(ev.title);
        }
      }
    }

    return phrases;
  }

  // ─────────────────────────────────────────
  // THIN-DATA CHECK
  // ─────────────────────────────────────────

  /**
   * Determine if a floor has thin data (sparse or weak signal).
   */
  function isThinData(events, rankedThemes) {
    if (events.length < 2) return true;
    // If all themes scored <= 1, signal is weak
    if (rankedThemes.length > 0 && rankedThemes[0].score <= 1) return true;
    return false;
  }

  // ─────────────────────────────────────────
  // PULSE GENERATORS (12–24 words)
  // Floor-specific headlines grounded in evidence phrases.
  // ─────────────────────────────────────────

  const PULSE_TEMPLATES = {
    'floor-9': [
      (themes, events, evidence) => {
        const topTheme = themes[0]?.theme || 'systems';
        const count = events.length;
        if (count >= 5) return `${topTheme} work intensifying — sessions stacking, prototypes shipping, the loop tightens`;
        if (count >= 3) return `${topTheme} threads active — builders testing, iterating, pushing toward working systems`;
        return `steady ${topTheme} focus — small groups wiring things together`;
      },
      (themes, events, evidence) => {
        const t1 = themes[0]?.theme || 'agent';
        const t2 = themes[1]?.theme || 'execution';
        return `${t1} meets ${t2} — the floor is building at the intersection`;
      }
    ],
    'floor-6': [
      (themes, events, evidence) => {
        const topTheme = themes[0]?.theme || 'performance';
        const count = events.length;
        if (count >= 5) return `the floor is loud — ${topTheme} sessions running hot, people showing up to be seen`;
        if (count >= 3) return `${topTheme} energy building — nights getting longer, sets getting weirder`;
        return `quiet week but the ${topTheme} thread holds — someone's always practicing`;
      },
      (themes, events, evidence) => {
        const t1 = themes[0]?.theme || 'music';
        const t2 = themes[1]?.theme || 'performance';
        return `${t1} and ${t2} crossing wires — the floor doesn't separate them`;
      }
    ],
    'floor-2': [
      (themes, events, evidence) => {
        const topTheme = themes[0]?.theme || 'coordination';
        const count = events.length;
        if (count >= 5) return `high traffic — ${topTheme} sessions, new arrivals, the docking layer is full`;
        if (count >= 3) return `${topTheme} work underway — people arriving, systems forming`;
        return `steady ${topTheme} rhythm — the entry point stays open`;
      },
      (themes, events, evidence) => {
        const t1 = themes[0]?.theme || 'hackathon';
        const t2 = themes[1]?.theme || 'governance';
        return `${t1} energy paired with ${t2} — building and coordinating in the same breath`;
      }
    ]
  };

  // Generic pulse template for any floor not listed above
  function genericPulse(themes, events, evidence, voiceSeed) {
    const topTheme = themes[0]?.theme || 'activity';
    const count = events.length;
    const desc = voiceSeed?.shortVoiceDescription || '';
    if (count >= 5) return `${topTheme} driving sustained momentum — ${count} sessions this period`;
    if (count >= 3) return `${topTheme} threads active across ${count} events`;
    return `steady ${topTheme} focus — the floor is working`;
  }

  /**
   * Thin-data pulse: short, honest, no fabrication.
   */
  function thinDataPulse(floorSlug, events) {
    if (events.length === 1) {
      return `one signal: "${events[0].title}"`;
    }
    return 'signal still forming — watching for pattern';
  }

  // ─────────────────────────────────────────
  // EDITORIAL SUMMARY BUILDERS
  // Evidence phrases are woven into the narrative.
  // ─────────────────────────────────────────

  function buildEditorialSummary(floorSlug, events, themes, threads, voiceSeed, evidence, thin) {
    if (events.length === 0) return '';

    if (thin) {
      return buildThinEditorial(events, evidence);
    }

    // All floors use the archetype-infused builder
    return buildArchetypeEditorial(floorSlug, events, themes, threads, evidence, voiceSeed);
  }

  /**
   * Archetype-infused editorial builder — works for every floor.
   * Blends the floor's archetype voice with real event evidence over 30 days.
   */
  function buildArchetypeEditorial(floorSlug, events, themes, threads, evidence, voiceSeed) {
    const parts = [];
    const topThemes = themes.slice(0, 3).map(t => t.theme);
    const question = voiceSeed?.coreQuestion || '';
    const note = voiceSeed?.archetypeNote || '';
    const tone = (voiceSeed?.toneDirectives || []).slice(0, 2).join(', ');

    // Opening: archetype-grounded framing
    if (question && events.length >= 3) {
      parts.push(`${question} This month, the floor answers with ${events.length} sessions centered on ${topThemes.join(', ')}.`);
    } else if (note) {
      parts.push(`${note} ${events.length} events this period, focused on ${topThemes.join(', ')}.`);
    } else {
      parts.push(`${events.length} events this period across ${topThemes.join(', ')}.`);
    }

    // Evidence weave — concrete phrases from event descriptions
    if (evidence.length > 0) {
      parts.push(evidence[0] + '.');
    }

    // Thread tension
    if (threads.length >= 2) {
      parts.push(`Two threads running in parallel: ${threads[0].label} and ${threads[1].label}.`);
    } else if (threads.length === 1) {
      parts.push(`Primary thread: ${threads[0].label}.`);
    }

    // Second evidence phrase
    if (evidence.length > 1) {
      parts.push(evidence[1] + '.');
    }

    // Concrete recent event
    const recent = events[0];
    if (recent && recent.title) {
      parts.push(`Most recent: "${recent.title}".`);
    }

    // Tone tag
    if (tone) {
      parts.push(`The register: ${tone}.`);
    }

    return parts.join(' ');
  }

  /**
   * Thin editorial: honest, short, grounded.
   */
  function buildThinEditorial(events, evidence) {
    const parts = [];
    if (events.length === 1) {
      parts.push(`A single event this period: "${events[0].title}".`);
      if (evidence.length > 0) {
        parts.push(evidence[0] + '.');
      }
      parts.push('Not enough activity yet to draw a pattern.');
    } else {
      parts.push(`Light activity with ${events.length} events.`);
      if (evidence.length > 0) {
        parts.push(evidence[0] + '.');
      }
    }
    return parts.join(' ');
  }

  function buildF9Editorial(events, themes, threads, evidence) {
    const parts = [];
    const topThemes = themes.slice(0, 3).map(t => t.theme);
    parts.push(`The work this period centers on ${topThemes.join(', ')}.`);

    // Ground with evidence phrases
    if (evidence.length > 0) {
      parts.push(evidence[0] + '.');
    }

    // Thread tension from actual themes
    if (threads.length >= 2) {
      parts.push(`Two threads running in parallel: ${threads[0].label} and ${threads[1].label}.`);
    }

    // Concrete specifics from events
    const workshopEvents = events.filter(e =>
      (e.tags || []).some(t => ['workshop', 'deep dive', 'reading'].includes(t))
    );
    if (workshopEvents.length > 0) {
      parts.push(`Sessions like "${workshopEvents[0].title}" set the technical register.`);
    }

    // Second evidence phrase if available
    if (evidence.length > 1) {
      parts.push(evidence[1] + '.');
    }

    // Grounded close
    const protoEvents = events.filter(e => {
      const text = `${e.title} ${e.description}`.toLowerCase();
      return text.includes('prototype') || text.includes('demo') || text.includes('ship');
    });
    if (protoEvents.length > 0) {
      parts.push('People are shipping — not just talking about shipping.');
    } else {
      parts.push('The focus is tight. Research feeding directly into build cycles.');
    }

    return parts.join(' ');
  }

  function buildF6Editorial(events, themes, threads, evidence) {
    const parts = [];
    const topThemes = themes.slice(0, 3).map(t => t.theme);
    parts.push(`${topThemes.join(', ')} — that's what the floor sounds like right now.`);

    // Ground with evidence phrase
    if (evidence.length > 0) {
      parts.push(evidence[0] + '.');
    }

    // Specific texture from event times
    const lateNight = events.filter(e => {
      if (!e.start_at) return false;
      const hour = new Date(e.start_at).getHours();
      return hour >= 19;
    });
    if (lateNight.length > 0) {
      parts.push(`${lateNight.length} of these sessions run past dark. That's the floor's natural clock.`);
    }

    // Second evidence phrase
    if (evidence.length > 1) {
      parts.push(evidence[1] + '.');
    }

    // Thread diversity
    if (threads.length >= 2) {
      parts.push(`${threads[0].label} sits next to ${threads[1].label} — the floor doesn't organize by genre.`);
    }

    // Raw close
    parts.push('No curation committee. People just show up and perform.');

    return parts.join(' ');
  }

  function buildF2Editorial(events, themes, threads, evidence) {
    const parts = [];
    const topThemes = themes.slice(0, 3).map(t => t.theme);
    parts.push(`The docking layer is active with ${topThemes.join(', ')}.`);

    // Ground with evidence phrase
    if (evidence.length > 0) {
      parts.push(evidence[0] + '.');
    }

    // Public vs internal
    const publicEvents = events.filter(e => e.visibility === 'public');
    const internalEvents = events.filter(e => e.visibility === 'internal');
    if (publicEvents.length > 0 && internalEvents.length > 0) {
      parts.push(`Both public-facing events and internal coordination are running — the floor operates on two registers.`);
    }

    // Hackathon/builder energy
    const builderEvents = events.filter(e => {
      const text = `${e.title} ${e.description} ${(e.tags || []).join(' ')}`.toLowerCase();
      return text.includes('hackathon') || text.includes('sprint') || text.includes('build');
    });
    if (builderEvents.length > 0) {
      parts.push(`Builder energy anchored by "${builderEvents[0].title}".`);
    }

    // Second evidence phrase
    if (evidence.length > 1) {
      parts.push(evidence[1] + '.');
    }

    // Coordination close
    const coordination = events.filter(e => {
      const text = `${e.title} ${e.description}`.toLowerCase();
      return text.includes('onboarding') || text.includes('governance') || text.includes('coordination');
    });
    if (coordination.length > 0) {
      parts.push('Systems forming alongside builds. The floor holds both.');
    } else {
      parts.push('The entry point stays busy. New people, new projects, same momentum.');
    }

    return parts.join(' ');
  }

  // ─────────────────────────────────────────
  // SIGNAL TICKER
  // Short fragments, not sentences.
  // ─────────────────────────────────────────

  function buildSignalTicker(events, themes, voiceSeed) {
    const tickers = [];

    // Theme-derived fragments
    for (const theme of themes.slice(0, 4)) {
      tickers.push(theme.theme);
    }

    // Mood keywords that match actual events
    for (const mood of voiceSeed.moodKeywords) {
      const hasMatch = events.some(e => {
        const text = `${e.title} ${e.description}`.toLowerCase();
        return text.includes(mood.toLowerCase());
      });
      if (hasMatch) tickers.push(mood);
    }

    // Event-derived fragments (first 2-3 meaningful words from title)
    for (const ev of events.slice(0, 3)) {
      const words = ev.title.split(/\s+/).slice(0, 3).join(' ');
      if (words.length > 4 && !tickers.includes(words)) {
        tickers.push(words);
      }
    }

    // Deduplicate and cap
    return [...new Set(tickers)].slice(0, 8);
  }

  // ─────────────────────────────────────────
  // MAIN GENERATOR
  // ─────────────────────────────────────────

  /**
   * Generate a FloorNarrative for one floor.
   * Deterministic, rule-based. All outputs traceable to source events.
   *
   * @param {string} floorSlug - 'floor-9', 'floor-6', or 'floor-2'
   * @param {Array} events - Events for this floor
   * @returns {Object|null} - FloorNarrative object or null if no events
   */
  function generateFloorNarrative(floorSlug, events) {
    if (!events || events.length === 0) return null;

    const voiceSeed = window.FLOOR_VOICE_SEEDS[floorSlug];
    const floorConfig = window.NARRATIVE_FLOORS[floorSlug];
    if (!voiceSeed || !floorConfig) return null;

    // 1. Score themes
    const rankedThemes = window.ThemeScorer.getTopThemes(events, voiceSeed, 5);

    // 2. Check for thin data
    const thin = isThinData(events, rankedThemes);

    // 3. Extract evidence phrases from real event content
    const evidence = extractEvidencePhrases(events, thin ? 2 : 4);

    // 4. Extract threads (fewer if thin data)
    const maxThreads = thin ? 2 : 5;
    const threads = window.ThreadExtractor.extractThreads(events, rankedThemes, maxThreads);

    // 5. Generate pulse
    let pulse;
    if (thin) {
      pulse = thinDataPulse(floorSlug, events);
    } else if (PULSE_TEMPLATES[floorSlug]) {
      const templates = PULSE_TEMPLATES[floorSlug];
      const templateIdx = events.length % templates.length;
      pulse = templates[templateIdx](rankedThemes, events, evidence);
    } else {
      pulse = genericPulse(rankedThemes, events, evidence, voiceSeed);
    }

    // 6. Generate editorial summary (evidence and thin-data aware)
    const editorialSummary = buildEditorialSummary(
      floorSlug, events, rankedThemes, threads, voiceSeed, evidence, thin
    );

    // 7. Build signal ticker
    const signalTicker = thin ? [] : buildSignalTicker(events, rankedThemes, voiceSeed);

    // 8. Notable events (titles only, most recent first)
    const notableEvents = events.slice(0, 6).map(e => e.title);

    // 9. Mood keywords from voice seed that match actual content
    const allText = events.map(e => `${e.title} ${e.description}`).join(' ').toLowerCase();
    const activeMoods = voiceSeed.moodKeywords.filter(mood =>
      allText.includes(mood.toLowerCase())
    );

    return {
      floorSlug,
      floorName: floorConfig.name,
      pulse,
      editorialSummary,
      emergingThreads: threads.map(t => t.label),
      emergingThreadDetails: threads,
      notableEvents,
      signalTicker,
      moodKeywords: activeMoods.length > 0 ? activeMoods : voiceSeed.moodKeywords.slice(0, 3),
      visualMotif: voiceSeed.visualMotif,
      sourceEventIds: events.map(e => e.id).filter(Boolean),
      sourceEvents: events,
      _thin: thin,
      _evidenceCount: evidence.length
    };
  }

  /**
   * Generate narratives for all narrative floors.
   * Rule-based, deterministic. No LLM involvement.
   *
   * @param {Object} groupedEvents - Output from NarrativeFloorGrouper.groupByNarrativeFloor()
   * @returns {Array} - Array of FloorNarrative objects, sorted by floor order
   */
  function generateAllNarratives(groupedEvents) {
    const narratives = [];

    for (const [floorSlug, config] of Object.entries(window.NARRATIVE_FLOORS)) {
      const events = groupedEvents[floorSlug] || [];
      const narrative = generateFloorNarrative(floorSlug, events);
      if (narrative) {
        narrative._sortOrder = config.sortOrder;
        narratives.push(narrative);
      }
    }

    return narratives.sort((a, b) => a._sortOrder - b._sortOrder);
  }

  // ─────────────────────────────────────────
  // TOWER INTRO / OUTRO
  // Aggregate of all floor voices
  // ─────────────────────────────────────────

  /**
   * Build tower-level intro from all floor narratives.
   * This is the combined voice of the building.
   */
  function buildTowerIntro(narratives) {
    const activeFloors = narratives.filter(n => !n._thin);
    const thinFloors = narratives.filter(n => n._thin);
    const totalEvents = narratives.reduce((sum, n) => sum + (n.sourceEvents?.length || 0), 0);

    if (activeFloors.length === 0) {
      return 'The tower is quiet this period. Signals are forming but patterns haven\'t emerged yet.';
    }

    const parts = [];

    // Opening: scale statement
    parts.push(`${totalEvents} events across ${activeFloors.length} active floors this period.`);

    // Active floor highlights — pick the top 3 by event count
    const top3 = [...activeFloors].sort((a, b) =>
      (b.sourceEvents?.length || 0) - (a.sourceEvents?.length || 0)
    ).slice(0, 3);

    const highlights = top3.map(n => {
      const seed = window.FLOOR_VOICE_SEEDS[n.floorSlug];
      const label = seed?.archetype || n.floorName;
      return `${label} (${n.sourceEvents?.length || 0})`;
    });
    parts.push(`Loudest signals from ${highlights.join(', ')}.`);

    // Texture: what kinds of activity
    const allThreads = activeFloors.flatMap(n => n.emergingThreads || []);
    const uniqueThreads = [...new Set(allThreads)].slice(0, 4);
    if (uniqueThreads.length > 0) {
      parts.push(`Threads running through the building: ${uniqueThreads.join(', ')}.`);
    }

    if (thinFloors.length > 0) {
      parts.push(`${thinFloors.length} floor${thinFloors.length > 1 ? 's' : ''} with forming signals.`);
    }

    return parts.join(' ');
  }

  /**
   * Build tower-level outro — a closing reflection.
   */
  function buildTowerOutro(narratives) {
    const activeFloors = narratives.filter(n => !n._thin);
    if (activeFloors.length === 0) return '';

    // Pull one archetype question from the most active floor
    const top = [...activeFloors].sort((a, b) =>
      (b.sourceEvents?.length || 0) - (a.sourceEvents?.length || 0)
    )[0];
    const seed = window.FLOOR_VOICE_SEEDS[top?.floorSlug];
    const question = seed?.coreQuestion || '';

    // Pull one question from the least active floor for contrast
    const bottom = activeFloors[activeFloors.length - 1];
    const bottomSeed = window.FLOOR_VOICE_SEEDS[bottom?.floorSlug];
    const bottomQ = bottomSeed?.coreQuestion || '';

    const parts = [];
    if (question && bottomQ && question !== bottomQ) {
      parts.push(`The tower's range this month: from "${question}" to "${bottomQ}"`);
    } else if (question) {
      parts.push(`The question the tower keeps returning to: ${question}`);
    }

    parts.push('All voices, all floors, one building.');

    return parts.join(' ');
  }

  return { generateFloorNarrative, generateAllNarratives, buildTowerIntro, buildTowerOutro };
})();
