# RedactPulse

**Zero-Trust Local PII Redaction & Sanitization Workbench** — 100% client-side, in-memory PII detection, Luhn Mod-10 false-positive filtering, and deterministic session pseudonymization built with React, TypeScript, Tailwind CSS, Framer Motion, and Lucide icons.

## Key Features

- **100% Client-Side • Zero Server Upload:** All detection, redaction, diffing, and file exports execute strictly in browser memory with zero external API or CDN calls.
- **6 PII Detectors with Live Toggles:**
  - `EMAIL` — RFC-style email addresses
  - `PHONE` — Indian mobile numbers (`+91`, `91`, `0`-prefixed 11-digit, and 10-digit starting `6–9`)
  - `IP_ADDRESS` — IPv4 and validated IPv6 addresses
  - `INDIAN_PAN` — Permanent Account Number (`[A-Z]{5}[0-9]{4}[A-Z]`)
  - `INDIAN_AADHAAR` — 12-digit UIDAI numbers
  - `CREDIT_CARD` — 13–19 digit cards validated via **Luhn Mod-10** (non-Luhn 16-digit strings are tracked as *False Positives Filtered*)
- **Three Redaction Strategies:**
  - **Full Mask:** `[REDACTED_EMAIL]`, `[REDACTED_CARD]`, etc.
  - **Partial Mask:** `a***@domain.com`, `XXXX-XXXX-XXXX-0366`, `ABXXX1234F`, `+91-XXXXXX4321`, `0XXXXXX3210`
  - **Pseudonymize:** Deterministic in-memory session dictionary (`EMAIL_01`, `PAN_01`, `CARD_01`)
- **CSV & Text Ingestion:** Drag-and-drop `.txt`/`.csv` upload with RFC-4180 CSV quoting/delimiter preservation on export, side-by-side verification diff with proportional sync scroll, token inspector, 1-click copy/download, and memory wipe.

## Development

```bash
npm install
npm run dev      # Start local dev server at http://localhost:5173
npm run lint     # Run oxlint
npm test         # Or: npx vitest run
npm run build    # Type-check and build production bundle
```
