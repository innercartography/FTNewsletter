/**
 * Forward Signal — Curated forward-looking intelligence cards
 * PRIMARY section. Appears at the top of the newsletter.
 *
 * Each item:
 *   id:          unique identifier
 *   title:       headline
 *   date:        display date string
 *   location:    floor or venue context (optional)
 *   description: 1 paragraph, max 4 sentences — future-facing, editorial
 *   url:         optional CTA link
 *   media:       { type: 'image', src: string }
 */

window.FORWARD_SIGNAL = [
  {
    id: 'fs_1',
    title: 'Frontier Day — Year One',
    date: 'April 7',
    location: 'All Floors',
    description: 'One year since the Tower opened its doors and the building has already developed its own gravitational field. This isn\u2019t a celebration\u2014it\u2019s a checkpoint. The question on April 7 isn\u2019t what happened, it\u2019s what the density of the last twelve months made possible that couldn\u2019t have existed otherwise. Pay attention to who shows up\u2014and what they\u2019re building now that they weren\u2019t building a year ago.',
    url: null,
    media: { type: 'image', src: 'https://images.unsplash.com/photo-1486325212027-8081e485255e?w=800&q=80' }
  },
  {
    id: 'fs_2',
    title: 'Ethereum House \u00D7 Vibe Coding Nights',
    date: 'April 11',
    location: 'F12 — Ethereum & Web3',
    description: 'The x402 micropayment protocol moves from spec to live build in a single session. Vibe coding isn\u2019t a genre\u2014it\u2019s an operating mode where protocol-level work happens at the speed of improvisation. Ethereum House turns Floor 12 into a production environment where shipping and socializing collapse into the same act. The real product here is the convergence itself.',
    url: null,
    media: { type: 'image', src: 'https://images.unsplash.com/photo-1639322537228-f710d846310a?w=800&q=80' }
  },
  {
    id: 'fs_3',
    title: 'Urban Resilience / DIY Resilience',
    date: 'April 18\u201319',
    location: '995 Market St \u2192 City Walk',
    description: 'A 3:30 AM memorial walk retracing the 1906 earthquake route is the kind of event that only makes sense inside a building obsessed with the future. One hundred twenty years of seismic memory meets the Tower\u2019s own experiment in structural density. The walk is the thesis: resilience isn\u2019t engineered from above, it\u2019s practiced in the dark, on foot, by people who chose to show up before dawn.',
    url: null,
    media: { type: 'image', src: 'https://images.unsplash.com/photo-1514569338764-29f12b2f1640?w=800&q=80' }
  }
];
