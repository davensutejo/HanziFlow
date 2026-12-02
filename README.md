# HanziFlow 1000

High-frequency Mandarin Chinese learning studio built around the Wiktionary Mandarin Frequency List (1–1000), featuring adaptive spaced repetition, tone contour visualization, Web Audio tactile sound effects, Sentence Lab, Harmonic Blitz arcade, Firebase Authentication, Cloud Firestore Enterprise sync, and word-level Analytics.

## Live Deployments

- **Standalone App**: https://hanziflow-1000.web.app
- **Alternate Path**: https://boya-chinese-tones-ds26.web.app/mandarin-1000/

## Features

- **3-Minute Flow Sessions**: Interleaved Spark Discovery cards, Context Cloze, Ear Listen, and Snap Recall challenges.
- **Corpus Atlas**: Search and filter 846 high-frequency entries by rank, chapter, topic, or mastery status, with Simplified / Traditional toggle and 3D Flip Deck mode.
- **Sentence Lab & Blitz Arcade**: Interactive Mandarin word-order assembly and timed 45-second recall/tone drills.
- **Cloud Accounts & Analytics**: Email/Password and Google Sign-In backed by Cloud Firestore Enterprise (`hanziflow`), with retention accuracy, 14-day review rhythm, topic coverage, Tone 1–5 accuracy breakdown, weakest words, and session history.

## Running Locally

Static zero-build app—serve the repository root with any local HTTP server:

```bash
npx serve .
```
