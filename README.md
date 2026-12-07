# ODE Final 40

A personal ordinary differential equations study workspace for the December 17, 2026 final. The default plan runs from December 7 through exam day. The required result is 30+/40 and the practice target is 35/40.

## Run locally

Install Node.js 22.12 or newer, then run these commands from the project directory.

```sh
npm ci
npm run dev
```

Visit `http://localhost:3000`. For a production build and local preview, run:

```sh
npm run build
npm run preview
```

The production files are in `dist/`. React, TypeScript, Vite, Tailwind CSS, KaTeX and Lucide are bundled locally. Study features work without an account, model API or backend. The site uses the Asia/Qyzylorda calendar for study and revision dates.

## Study workflow

- Use **Curriculum** to edit the active scope, exclude individual methods, and move topics between midterms.
- Use **Problem Bank** to filter the 180 original exercises, select a custom queue, and self-grade your work. The optional expression checker compares supported exact rational expressions on their common domain. Review intervals separately. Uploaded photos are compressed locally and remain available for viewing.
- Use **Mock Exams** for the initial diagnostic and four further 40-point practice papers. Timed and untimed modes use the same problems and manual partial-credit rubrics. A custom mock assembles questions from the active scope. The papers are generated practice materials.
- Use **Error Notebook** to track repeated mistakes, keep a corrected step, and find related practice. The sign drill consists of 32 short, separately tracked exercises.
- Use **Formula Sheet** to search, bookmark, print or recall methods. Settings can show brief Kazakh vocabulary.
- Use **Settings** to export a JSON backup or restore a validated one. Data is scoped to the browser origin. Browser storage has a quota, especially relevant to photos. Backups contain your handwritten images and notes.

## Testing and mathematical validation

```sh
npm test
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
npm run validate:math
```

The validation command uses no network after SymPy is installed. It verifies the checked-in outputs and the bank inventory. Use the platform-specific activation command if your shell differs.

The practice bank contains 125 scalar and 55 matrix/system originals. Each exercise includes a method reference and a verification classification. SymPy verifies 172 problems using substitution, coefficient identities, rank and eigenvalue checks, Wronskians, matrix differential identities or initial data, as applicable. Eight scalar theory and classification problems were reviewed manually for reasoning and hypotheses. The scripts also verify 32 sign drills and 31 worked examples across 29 formula cards. Vitest checks exam allocations, scope, filters, timing logic, scoring, backups and revision scheduling.

## References

- William E. Boyce, Richard C. DiPrima and Douglas B. Meade, *Elementary Differential Equations and Boundary Value Problems*, 11th edition.
- Dennis G. Zill, *A First Course in Differential Equations with Modeling Applications*, 10th edition.

The uploaded editions informed the curriculum mapping and exercise formats. The bank uses original Zill-style (126) and Boyce-style (54) problems. Section references identify the relevant textbook material.

Core domain logic and persistence live in `src/core/`. Practice, examinations and study tools are grouped in `src/features/`. Structured content is in `src/data/` and its offline validation is in `scripts/`.
