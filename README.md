# COSI 21A Sandbox

Interactive data structures & algorithms learning platform for Brandeis University COSI 21A.

**Built by Dat Dinh** — Made with love for CS <3

## Features

- **Sandbox Mode** — 8 interactive labs: AVL Tree, BST, Binary Tree, Array, Stack, Queue, Linked List, Heaps
- **Practice Mode** — 144 pseudocode problems + 150 complexity analysis problems
- **Study Mode** — Formula sheet, pseudocode library (49 algorithms), flashcards (45 questions), complexity cheat sheet

## Quick Start

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or later)
- npm (comes with Node.js)

### Setup & Run

```bash
# 1. Install dependencies
npm install

# 2. Start development server
npm run dev
```

This will open `http://localhost:5173` in your browser automatically.

### Build for Production

```bash
npm run build
```

The built files will be in the `dist/` folder. You can deploy this to any static hosting (Vercel, Netlify, GitHub Pages).

### Deploy to Vercel (free)

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
vercel
```

## Tech Stack

- React 18
- Vite (build tool)
- Pure CSS (no Tailwind/Bootstrap)
- Google Fonts (Patrick Hand)
- Zero external UI libraries
