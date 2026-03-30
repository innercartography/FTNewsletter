/**
 * Key Moments — Curated highlights for the newsletter
 * Manually maintained. Max 6 items.
 * 
 * Each item:
 *   id:          unique identifier
 *   title:       headline
 *   description: 1–2 sentences
 *   url:         CTA link (Luma or external)
 *   media:       { type: 'youtube'|'image'|null, src: string|null }
 *   floor_code:  optional floor tag (e.g. 'F9', 'General')
 */

window.KEY_MOMENTS = [
  {
    id: 'km_1',
    title: 'Vitalik vs Beff Jezos',
    description: 'Acceleration isn\u2019t a theory anymore\u2014it\u2019s the environment. A standing-room debate on whether exponential systems should be slowed, steered, or fully embraced. Both sides agreed on one thing: it\u2019s not stopping. The real question is who shapes it\u2014and how much control is even possible.',
    url: 'https://luma.com/5hc594pi?tk=4D2A5I',
    media: { type: 'image', src: 'images/vitalik-beff-jezos.jpg' },
    floor_code: 'General'
  },
  {
    id: 'km_2',
    title: 'Intelligence at the Frontier',
    description: 'A full-floor convergence of builders, researchers, and operators exploring AI, autonomy, and what comes next. From robotics and policy to BCI, agentic systems, and collective intelligence\u2014the Tower became a live interface for the future. 1,000+ people. Dozens of speakers. One of the most activated days in Frontier Tower\u2019s history.',
    url: 'https://luma.com/ftc-sf-2026?tk=PAKQiT',
    media: { type: 'image', src: 'images/intelligence-at-the-frontier.jpg' },
    floor_code: 'F9'
  },
  {
    id: 'km_3',
    title: 'Superhero Residency Launch',
    description: 'A 2-month residency for founders to go all-in\u2014living, training, and building alongside Frontier Tower. 10 founders. ~$20K invested per builder. 2% equity. Less programming. More proximity. Less noise. More output. A shift from attending the ecosystem\u2026 to becoming part of it.',
    url: null,
    media: { type: 'video', src: 'https://player.vimeo.com/video/1152063572?h=474d80b6ff' },
    floor_code: 'General'
  },
  {
    id: 'km_4',
    title: 'GDC / GTC Highlights',
    description: 'Two conferences. One convergence. Real-world capture \u2192 simulation is now seamless. Agentic AI is becoming infrastructure. Mixed reality is adapting to physical space\u2014not escaping it. The stack is ready. What used to require labs now fits in small teams.',
    url: null,
    media: { type: null, src: null },
    floor_code: 'F9'
  }
];
