# HanziFlow 1000

High-frequency Mandarin Chinese learning studio built around the Wiktionary Mandarin Frequency List (1–1000), featuring adaptive spaced repetition, a 4-Tier Mastery Roadmap with Endless Marathon Grind mode, tone contour visualization, Web Audio tactile sound effects, Sentence Lab, Harmonic Blitz arcade, Firebase Authentication, Cloud Firestore Enterprise sync, and word-level Analytics.

## Live Site

- **App URL**: https://hanziflow-studio-ds26.web.app

## Features

- **Mastery Roadmap & Endless Grind**: 4 Tiers, 9 Phases, 83 frequency-ordered Units, and 9 Boss Checkpoints covering all 846 entries, paired with an infinite **Adaptive Marathon** loop (Consolidation Guard, Leech Rescue, Auto-Advance, and inline sentence assembly).
- **3-Minute Flow Sessions**: Interleaved Spark Discovery cards, Context Cloze, Ear Listen, and Snap Recall challenges.
- **Corpus Atlas**: Search and filter 846 high-frequency entries by rank, chapter, topic, or mastery status, with Simplified / Traditional toggle and 3D Flip Deck mode.
- **Sentence Lab & Blitz Arcade**: Interactive Mandarin word-order assembly and timed 45-second recall/tone drills.
- **Cloud Accounts & Analytics**: Email/Password and Google Sign-In backed by Cloud Firestore Enterprise (`hanziflow`), with retention accuracy, 14-day review rhythm, topic coverage, Tone 1–5 accuracy breakdown, weakest words, and session history.

## Running Locally

Static zero-build app. Serve the project root with any local HTTP server:

```bash
npx serve .
```

## Deploying to Firebase

Deploy Hosting (`hanziflow-studio-ds26`), Firestore rules/indexes (`hanziflow`), and Auth config directly from this folder:

```bash
npx -y firebase-tools@latest deploy --only hosting,firestore,auth
```
