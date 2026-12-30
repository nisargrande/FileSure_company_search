<p align="left">
  <img src="./assets/filesure-logo.svg" alt="FILESURE Logo" width="210" />
</p>

# FileSure — MCA Company & Master Data Search

A fast, typo-tolerant corporate registry search interface built for Chartered Accountants (CAs), corporate lawyers, and business owners across a dataset of **600 Indian company records**.

Designed as a production-ready search page for **filesure.in**: instant client-side search with zero login required, clear near-twin disambiguation, state & status filtering, and resilient empty/error/long-input handling on both mobile and desktop.

---

## Key Features

- **Fuzzy & Phonetic Name Search**: Finds companies despite spelling mistakes, dropped letters, transposed characters, split/merged words, or legal abbreviations (`Pvt Ltd` ↔ `Private Limited`, `Vasundhara` → `Vasundhra`, `Chnadika` → `Chandika`, `Zefirus` → `Zephyrus`, `Blue Peak` → `Bluepeak`).
- **Former (Old) Name Lookup**: Searches across all 90 companies that have historical former names and clearly highlights when a result matched via its previous name (e.g., searching `Everline Foods Pvt Ltd` finds `Quillon Agro India Private Limited`).
- **CIN / Company Number Search**: Supports exact 21-digit CINs, case-insensitive/spaced CINs, partial fragments (`UP2023`, `100137`), and 1–2 digit CIN typos (`100173` → `100137`).
- **Near-Twin Disambiguation**: Across the 600 companies, 132 company names appear multiple times across different states and statuses. Every card highlights near-twins and shows CIN (with 1-click copy), ROC State, Incorporation Date, Status badge, Entity Type, and Paid-up Capital (in Crores/Lakhs + exact INR).
- **Side-by-Side Comparison & Master Data Drawer**: Click any company to inspect its decoded 21-digit CIN anatomy, due-diligence status advisory, and linked near-twins — or select up to 3 companies to compare side-by-side.
- **Dynamic State & Status Filters**: Cross-filtered counts update live as you type or filter by any of the 10 ROC states or 4 statuses (`Active`, `Amalgamated`, `Strike Off`, `Under Liquidation`).
- **Clear Edge-Case Handling**:
  - **Empty input**: Shows a browsable, paginated directory of all 600 companies with quick-try sample chips.
  - **Filtered out**: Tells you when matches exist outside your current State/Status filters and offers a 1-click reset.
  - **No match / Wrong input**: Explains what to try next and computes dynamic *"Did you mean..."* suggestions.
  - **Very long input (>120 chars)**: Safely bounds processing to keep search sub-15ms and displays a clear notice.

---

## Project Folder Structure

```text
FileSure_company_search/
├── ai-chats/                 # Place your unedited .md AI chat exports here
├── assets/
│   └── filesure-logo.svg     # Purple FILESURE brand logo for documentation
├── data/
│   └── companies.csv         # Raw 600-company MCA dataset
├── scripts/
│   └── prepare-data.mjs      # Validates CSV and generates typed JSON
├── src/
│   ├── components/
│   │   ├── CompanyCard.tsx         # Mobile result card with near-twin & metadata view
│   │   ├── CompanyDetailModal.tsx  # Master Data drawer + CIN decoder
│   │   ├── CompanyTable.tsx        # Desktop registry table matching filesure.in layout
│   │   ├── CompareModal.tsx        # Side-by-side comparison modal
│   │   ├── FileSureLogo.tsx        # Purple FILESURE brand logo & wordmark
│   │   ├── HighlightText.tsx       # Safe matched-term text highlighter
│   │   └── StatusBadge.tsx         # Semantic MCA status pills
│   ├── data/
│   │   └── companies.json          # Pre-processed 600-company dataset
│   ├── lib/
│   │   ├── format.ts               # Indian numbering (Cr/L), dates, CIN parser
│   │   ├── search.ts               # Normalization, Damerau-Levenshtein, phonetic & ranking engine
│   │   ├── search.test.ts          # 16 automated Vitest unit & edge-case tests
│   │   └── types.ts                # TypeScript interfaces
│   ├── App.tsx                     # Main search page, filters, pagination & empty states
│   ├── index.css                   # Tailwind CSS v4 configuration
│   └── main.tsx                    # React entry point
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

---

## How the Search Works (Input → Result)

1. **Input Guard & Normalization (`src/lib/search.ts`)**: Trims whitespace, caps active matching at 120 characters / 10 tokens (flagging `isTruncatedLongQuery` if longer), strips punctuation, and expands abbreviations (`pvt` → `private`, `ltd` → `limited`).
2. **Pre-Built Index (`buildSearchIndex`)**: Normalizes each company's `name`, `oldName`, `companyNumber`, and `state`, and precomputes phonetic keys (`ph` → `f`, `ch` → `k`, etc.) once on load.
3. **Multi-Field Scoring**:
   - **CIN Check**: Exact match (`1000`), substring/suffix match (`890+`), or 1–2 edit fuzzy CIN match (`770–810`).
   - **Current Name & Old Name Check**: Scores exact, prefix, contiguous substring, split/merged words, and token-level Damerau-Levenshtein + phonetic matches. Generic legal tokens (`Private`, `Limited`, `India`) act as soft tie-breakers so core brand words drive relevance. State names embedded in the query (e.g. `"Chandika Textiles Karnataka"`) boost matching state records.
4. **Cross-Filtered Facets & Ranking**: Computes live counts per State and Status before applying active filters, enabling the UI to tell users if filters are hiding valid matches.

---

## Local Setup & Commands

### Prerequisites
- **Node.js** v20+ (tested on Node v22)
- **npm** v10+
- **Git**

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Locally (Development Server)
```bash
npm run dev
```
Open the URL shown in your terminal (usually `http://localhost:5173`).

### 3. Run Automated Tests
```bash
npm test
```
Runs all 15 tests in `src/lib/search.test.ts` (dataset integrity, CIN exact/partial/typo, old name, misspelled names, near-twins, filters, empty/wrong/long inputs, INR formatting, CIN parsing).

### 4. Re-generate JSON from CSV (if CSV is updated)
```bash
npm run prepare-data
```

### 5. Build for Production
```bash
npm run build
```
Outputs static assets into `dist/`. Preview the production build locally with:
```bash
npm run preview
```

---

## Deploying Online (Free Hosting)

Because this app is 100% static client-side (`base: './'` in `vite.config.ts`), you can deploy it in under 2 minutes on any free host without a backend or login wall:

### Option A: Vercel (Recommended — Fastest)
1. Push this folder to a **public** GitHub repository.
2. Go to [vercel.com](https://vercel.com), click **Add New → Project**, and import your GitHub repository.
3. Framework Preset: **Vite** | Build Command: `npm run build` | Output Directory: `dist`.
4. Click **Deploy** — you get a public `https://<your-project>.vercel.app` link immediately.

### Option B: Netlify
1. Run `npm run build` locally (creates `dist/`), OR connect your GitHub repo on [app.netlify.com](https://app.netlify.com).
2. Build Command: `npm run build` | Publish Directory: `dist`.

### Option C: GitHub Pages
1. Push to a public GitHub repo.
2. Build locally (`npm run build`) or add a GitHub Actions workflow to publish `dist/` to the `gh-pages` branch.

---

## Submission Checklist

Before sending your submission:
- [ ] **Live Public Link**: Opens without sign-in on desktop and mobile.
- [ ] **Public GitHub Repo**: All code pushed cleanly.
- [ ] **`ai-chats/` Folder**: Contains unedited `.md` export(s) of every AI conversation used for this project (verify your own prompts are visible in full).
- [ ] **5–10 Minute Video**: Screen share + camera on, unscripted walkthrough covering what you built, input-to-result trace, architectural decisions, how you steered AI, and a real example of something AI got wrong and how you fixed it.
