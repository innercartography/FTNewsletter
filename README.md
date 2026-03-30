# Frontier Signal

**The sensing layer behind the Frontier Tower newsletter.**

Frontier Signal transforms a dense stream of events into a structured, reviewable map of:

- **what matters next**
- **what just mattered**
- **and what patterns are emerging across the building**

Instead of automating email alone, Frontier Signal automates **editorial discovery**.

It ingests event and ecosystem data across a rolling 60-day window, extracts signal, detects convergences and tensions, generates candidate cards, and presents them to leadership through a review interface before publishing to the hyperblog and newsletter.

This makes Frontier Tower legible not as a calendar, but as a **living system**.

> The newsletter is downstream.
> The real product is the upstream intelligence pipeline.

---

## What is Frontier Tower

Frontier Tower is a dense ecosystem of builders, researchers, founders, artists, operators, and experimental communities whose events often matter more **in relation to one another** than in isolation.

Frontier Signal exists to take a pulse on Frontier Tower as a living system. It does not summarize activity. It detects what changes attention, interpretation, or action across the building.

---

## Product Structure

### 🔺 Forward Signal

What deserves attention next.

Future-facing cards that orient the reader toward emerging moments — answering *why should someone pay attention to this before it happens?*

### ⚡ Key Moments

What already proved meaningful.

Curated hero cards with media capturing the events and inflection points that shaped the building's recent trajectory.

### 🧭 Confluence

What becomes visible when multiple events are interpreted together instead of separately.

Pattern-recognition cards that reveal shared themes, tensions, and cross-floor interference — the hidden structure beneath the surface.

---

## Internal Intelligence Model

The engine classifies raw inputs into:

| Category | What it captures |
|---|---|
| **Builds** | What shipped or became usable |
| **Shifts** | What changed the ground beneath builders |
| **Forks** | Where meaningful choices or tensions are emerging |
| **Convergences** | Where separate threads begin to touch |
| **Calendar** | Upcoming moments with urgency or opportunity |

These categories help the system reason before translating signal into editorial output.

---

## Architecture

```
Raw Inputs → Signal Engine → Candidate Queue → Review Interface → Publish Everywhere
```

```mermaid
graph LR
    A[Raw Inputs] --> B[Signal Engine]
    B --> C[Candidate Queue]
    C --> D[Review Interface]
    D --> E[Publish Everywhere]

    subgraph Signal Engine
        B1[normalize] --> B2[score]
        B2 --> B3[cluster]
        B3 --> B4[extract themes]
        B4 --> B5[generate candidates]
    end
```

### Inputs

Events API, event descriptions, RSVP counts, floor/location data, linked ecosystem signals.

### Processing

Normalization → deduplication → scoring → theme extraction → confluence detection → candidate generation.

### Governance

Committee/leadership review interface to approve, edit, reject, and reorder.

### Outputs

Hyperblog first, email second, social and spatial layers later.

---

## Data Sources

| Mode | Description |
|---|---|
| **Fetch Live Events** | Pulls from Luma ICS feed + FT API via `/api/luma`. Real-time event data with floor assignments. |
| **Load Sample Data** | Built-in sample dataset of 16 events for development and demo purposes. |
| **Upload JSON File** | Import a custom `.json` file of structured events for offline generation, archival newsletters, or data correction workflows. |
| **Luma Import** | Paste raw Luma event text for quick manual ingestion. |

### JSON upload — when to use it

- **Private or internal events** not listed publicly on Luma
- **Archived event data** for regenerating past newsletters
- **Cleaned data** — pull live data, fix floor assignments or remove canceled events in your editor, upload the corrected file

### Event schema

```json
{
  "id": "evt_01",
  "title": "Event Name",
  "start_at": "2026-04-07T10:00:00",
  "end_at": "2026-04-07T18:00:00",
  "description": "One-line description.",
  "url": "https://lu.ma/example",
  "floor_code": "F9",
  "floor_name": "AI & Autonomous Systems",
  "tags": ["ai", "workshop"],
  "visibility": "public"
}
```

---

## Review UI (Target)

```
┌─────────────────┬──────────────────────────┬─────────────────────┐
│  Candidate Queue │     Card Preview         │  Why This Surfaced  │
│                  │                          │                     │
│  Forward Signal  │  ┌────────────────────┐  │  Source events      │
│    ▸ Card A      │  │  image / video     │  │  Counts             │
│    ▸ Card B      │  │                    │  │  Themes             │
│                  │  │  Title             │  │  Tension pairs      │
│  Confluence      │  │  Paragraph         │  │  Confidence         │
│    ▸ Card C      │  │                    │  │  Score breakdown    │
│                  │  │  Alternate variants│  │                     │
│  Ranked options  │  └────────────────────┘  │                     │
│                  │                          │                     │
├─────────────────┴──────────────────────────┴─────────────────────┤
│  Approve  ·  Edit  ·  Reject  ·  Reorder  ·  Move Section       │
└──────────────────────────────────────────────────────────────────┘
```

---

## Floor Map

| Code | Name |
|---|---|
| F2 | The Arena |
| F4 | Robotics & Hard Tech |
| F5 | Movement & Restoration |
| F6 | Art & Music |
| F7 | Makerspace |
| F8 | Neuro / Biotech |
| F9 | AI & Autonomous Systems |
| F10 | Accelerate |
| F11 | Health & Longevity |
| F12 | Ethereum & Web3 |
| F14 | Human Flourishing |
| F15 | The Archive |
| F16 | The Commons |
| F17 | Rooftop |

---

## Running Locally

```bash
npm install
node server.js
# → http://localhost:3456
```

---

## Why This Matters

Most event tools answer: *What is happening?*

Frontier Signal answers: **What matters here now — and why?**

That's the layer people actually need.

---

<sub>995 Market St · San Francisco</sub>
