/**
 * Theme Scorer
 * Extracts keywords from event titles + descriptions,
 * scores frequency clusters, maps to floor theme dictionaries.
 */

window.ThemeScorer = (function() {

  /**
   * Tokenize text into lowercase words, removing short/common words.
   */
  function tokenize(text) {
    const stopWords = new Set([
      'the', 'and', 'for', 'with', 'from', 'this', 'that', 'are', 'was',
      'will', 'has', 'had', 'have', 'been', 'were', 'they', 'their',
      'what', 'when', 'how', 'who', 'all', 'its', 'our', 'you', 'your',
      'can', 'but', 'not', 'into', 'about', 'more', 'than', 'also',
      'very', 'just', 'some', 'any', 'each', 'which', 'them', 'then',
      'here', 'there', 'other', 'over', 'such'
    ]);

    return text.toLowerCase()
      .replace(/[^a-z0-9\s\-]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length > 2 && !stopWords.has(w));
  }

  /**
   * Extract bigrams (two-word phrases) from text.
   */
  function extractBigrams(text) {
    const words = text.toLowerCase()
      .replace(/[^a-z0-9\s\-]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length > 1);

    const bigrams = [];
    for (let i = 0; i < words.length - 1; i++) {
      bigrams.push(`${words[i]} ${words[i + 1]}`);
    }
    return bigrams;
  }

  /**
   * Score themes for a set of events against a floor's key themes.
   *
   * @param {Array} events - Events for one floor
   * @param {Object} voiceSeed - The FloorVoiceSeed for this floor
   * @returns {Array} - Sorted array of { theme, score, matchingEvents }
   */
  function scoreThemes(events, voiceSeed) {
    if (!events || events.length === 0) return [];

    // Build corpus from all event text
    const allText = events.map(e =>
      `${e.title || ''} ${e.description || ''} ${(e.tags || []).join(' ')}`
    ).join(' ');

    const tokens = tokenize(allText);
    const bigrams = extractBigrams(allText);

    // Count frequency of floor key themes
    const themeScores = {};

    for (const theme of voiceSeed.keyThemes) {
      const themeLower = theme.toLowerCase();
      let count = 0;

      // Single word match
      if (!themeLower.includes(' ')) {
        count = tokens.filter(t => t === themeLower || t.includes(themeLower)).length;
      } else {
        // Multi-word / bigram match
        count = bigrams.filter(b => b.includes(themeLower)).length;
        // Also check if the full phrase appears in the corpus
        const phraseCount = (allText.toLowerCase().match(new RegExp(themeLower, 'g')) || []).length;
        count = Math.max(count, phraseCount);
      }

      if (count > 0) {
        // Track which events contain this theme
        const matchingEvents = events.filter(e => {
          const eText = `${e.title || ''} ${e.description || ''} ${(e.tags || []).join(' ')}`.toLowerCase();
          return eText.includes(themeLower);
        }).map(e => e.id || e.title);

        themeScores[theme] = { theme, score: count, matchingEvents };
      }
    }

    // Sort by score descending
    return Object.values(themeScores).sort((a, b) => b.score - a.score);
  }

  /**
   * Get top N themes.
   */
  function getTopThemes(events, voiceSeed, n = 5) {
    return scoreThemes(events, voiceSeed).slice(0, n);
  }

  return { scoreThemes, getTopThemes, tokenize };
})();
