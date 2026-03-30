// api/interpret.js
// Vercel Serverless Function to parse events and generate intelligence using an LLM.

const OPENAI_API_KEY = process.env.OPENAI_API_KEY || ''; // Provide your key in env for production

function generateMockIntelligence(pastWindow, futureWindow, notes) {
  // A structural fallback if no API key is provided
  return {
    towerPulse: ["(Mock LLM) Activity in the Tower remains consistent with previous weeks.", "Technical events continue to outpace purely social gatherings."],
    emergingThreads: ["**(Mock) Autonomous Systems:** Several events indicate an ongoing focus on agentic workflows.", "**(Mock) Sustained Rituals:** Community dinners are serving as crucial social glue."],
    floorSignals: ["**Floor 16 — The Sky Agora**\n*The place where threads meet.*\n\n(Mock LLM) Floor 16 continues to serve as a mixing chamber for the tower, blending distinct technical groups into casual conversation."],
    attentionAhead: ["Watch Floor 7's upcoming design workshops as a key cultural anchor."],
    editorialNotes: notes.map(n => n.content),
    deeperLinks: pastWindow.slice(0, 2).map(e => ({ title: e.title, url: e.url }))
  };
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }

  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'OPTIONS,POST');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const { pastWindow = [], futureWindow = [], notes = [], voiceSettings = {}, archetypes = {} } = body;

    if (!OPENAI_API_KEY) {
      console.log('[Interpreter] No OPENAI_API_KEY found, returning structural mock data.');
      return res.status(200).json({
        success: true,
        mode: 'fallback-mock',
        data: generateMockIntelligence(pastWindow, futureWindow, notes)
      });
    }

    // Construct the LLM System Prompt Based on Voice Settings
    const toneMap = {
      'editorial': 'Intelligent, highly synthesized, and cleanly written.',
      'neutral': 'Direct, factual, without subjective emphasis.',
      'frontier': 'Kinetic, ambitious, highlighting momentum and hard technical reality.',
      'poetic-light': 'Subtly atmospheric, focusing on the human and cultural resonance of the activity.'
    };

    const densityMap = {
      'standard': 'Standard paragraph lengths with clear formatting.',
      'concise': 'Extremely brief, bullet-driven, zero fluff.',
      'rich': 'Narrative-driven, expansive, highly descriptive.'
    };

    const toneDesc = toneMap[voiceSettings.tone] || toneMap['editorial'];
    const densityDesc = densityMap[voiceSettings.density] || densityMap['standard'];
    const literalInstruction = voiceSettings.interpretation === 'literal' 
      ? 'Stick exactly to the provided descriptions. Do not infer abstract themes.' 
      : 'Infer the deeper "why" and abstract patterns across events, reading between the lines of the descriptions.';
    
    const archetypeInstruction = voiceSettings.archetype === 'off'
      ? 'Do not use floor archetypes. Describe activity purely based on the events.'
      : 'Use the provided floor archetypes as hidden interpretive scaffolding. Write from the stance or sensibility of the floor. DO NOT explicitly state "the archetype is X" or name the archetype out loud. Let the floor\'s nature shape the editorial insight.';

    const systemPrompt = `You are the Frontier Tower Event Intelligence System.
Your job is to synthesize raw event data into a compelling, multi-surface editorial layer.

Voice & Rules:
- Tone: ${toneDesc}
- Density: ${densityDesc}
- Interpretation: ${literalInstruction}
- Archetypes: ${archetypeInstruction}
- Target Audience Focus: ${voiceSettings.audience || 'tower-wide'}

Core Directives:
1. NEVER use self-conscious or corny mythic language.
2. Emerging Threads MUST be evidence-based and cite the events/descriptions.
3. Floor Signals should be 1 concise paragraph per active floor. Base it on real event content. Use the archetype subtly to shape the *angle* of interpretation.

You must reply with a raw JSON object exactly matching this TS interface (no markdown code blocks, just raw JSON text):
{
  "towerPulse": string[],       // 1-2 sentences summarizing the 30-day past trend
  "emergingThreads": string[],  // Array of markdown-formatted strings, e.g. "**Thread Name:** description..."
  "floorSignals": string[],     // Array of paragraphs, one per active floor. Format with markdown bold for floor name.
  "attentionAhead": string[],   // Forward-looking curation items (next 30 days)
  "editorialNotes": string[],   // Any human notes passed in
  "deeperLinks": { "title": string, "url": string }[]  // Important URLs extracted from events
}`;

    const userPrompt = `
Here is the data:
[PAST WINDOW (Last 30 Days)]
${JSON.stringify(pastWindow, null, 2)}

[FUTURE WINDOW (Next 30 Days)]
${JSON.stringify(futureWindow, null, 2)}

[FLOOR ARCHETYPES SCENARIO]
${JSON.stringify(archetypes, null, 2)}

[EDITORIAL NOTES]
${JSON.stringify(notes, null, 2)}

Produce the JSON object.`;

    const lumaRes = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.7,
        response_format: { type: "json_object" }
      })
    });

    if (!lumaRes.ok) {
      const errText = await lumaRes.text();
      console.error('[Interpreter] LLM API Error:', errText);
      throw new Error('LLM API returned an error');
    }

    const payload = await lumaRes.json();
    const contentStr = payload.choices[0].message.content;
    const parsedData = JSON.parse(contentStr);

    return res.status(200).json({
      success: true,
      mode: 'live-llm',
      data: parsedData
    });

  } catch (error) {
    console.error('Error generating Intelligence:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to generate interpretation'
    });
  }
}
