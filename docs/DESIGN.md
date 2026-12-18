# ENVEL site design

## The brief
A sealed-bid allocation auction for token sales on BNB Chain, powered by Zama FHE. Audience: Zama/BNB judges, launchpad operators, funds and market makers, plus a curious degen on a phone. The site has one job: make "only one number leaves the envelope" feel true and trustworthy in 20 seconds, then let people bid or verify.

## Concept: the sealed ledger
An auction catalogue from a private house that happens to be a cryptographic instrument. Wax seal, lot numbers, hairline rules, a printed receipt. Not a SaaS card kit.

## Tokens
| Token | Value | Use |
|---|---|---|
| ink | `#05070D` | page |
| ink-2 | `#0A0F18` | panels |
| panel | `#0D131D` | cards |
| rule | `#232C39` | hairlines |
| paper | `#F2EAD9` | the one light section (the receipt) |
| paper-ink | `#1A140C` | text on paper |
| gold | `#D9A441` | primary accent |
| gold-light | `#F3CB7E` | highlights |
| gold-deep | `#8A5A12` | embossed shadow |
| cyan | `#6FE3FF` | cryptographic data, used rarely |
| green | `#79E2B0` | verified / success |
| red | `#FF7A6B` | failure / never |

## Type
- **Fraunces** (display serif, optical sizes) for headlines, lot titles, big numerals. It carries the auction-house personality.
- **Space Grotesk** for UI and body.
- **JetBrains Mono** for handles, hashes, amounts, phase labels.

Scale: 12 · 13 · 15 · 17 · 20 · 24 · 30 · 38 · 48 · 64 · 88 · 120. Body line length < 72ch.

## Layout
```
┌────────────────────────────────────────────────────────────┐
│ ENVEL          Auction  Mechanism  Confidentiality  Proof  │
│                                                GitHub   X  │
├────────────────────────────────────────────────────────────┤
│ Sealed-bid allocation auctions on BNB Chain      ┌────────┐│
│                                                 │ key art││
│ Only one number                                 │ + seal ││
│ ever leaves the                                 └────────┘│
│ envelope.                                                 │
│ lead paragraph …                                          │
│ [Enter the auction] [Read the proof]                       │
│ ─────────────────────────────────────────────────────     │
│  1            0             2                             │
│  number     winner names    losing bids                    │
│  revealed                   sealed forever                 │
├────────────────────────────────────────────────────────────┤
│ The room · live Judge Auction + settled demo  (dark panel)│
├────────────────────────────────────────────────────────────┤
│ 01 seal  →  02 reveal  →  03 claim   (real sequence)       │
├────────────────────────────────────────────────────────────┤
│ ██ PAPER SECTION: the receipt ██                          │
│   Settlement receipt · clearing 7.10 · seller 21.30       │
│   two losing bids sealed · winner names: none             │
│   [see every transaction]                                 │
├────────────────────────────────────────────────────────────┤
│ Who can decrypt what (table)                              │
├────────────────────────────────────────────────────────────┤
│ footer: legal                                             │
└────────────────────────────────────────────────────────────┘
```

## Principles
1. The envelope is the hero: one framed image, no competing ornament.
2. Structure over decoration: rules, lot labels and numerals encode real information.
3. One bold move: the cream receipt section; everything else stays dark and quiet.
4. Motion once: the wax seal presses in on load; nothing else moves uninvited.
5. Words do work: sentence case, no middle-dot strings, no arrows on buttons, no claim we cannot show on chain.
