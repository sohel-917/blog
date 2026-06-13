# IntelliBlog Platform: High-Performance Collaborative Blog Platform

Welcome to the **IntelliBlog Platform**! This repository is a production-ready template for an advanced full-stack blogging application. It leverages a reactive **React.js (Vite)** single-view interface supported by dynamic **Express.js API endpoints**, server-side **Google Gemini AI**, and **Firebase Firestore/Auth** for cloud-scale databases and secure identity management.

This document serves as the core developer guide, outlining directory structures, dependencies, build configurations, and step-by-step installation.

---

## 🚀 1. Complete Project Directory Structure

Here is the professional, modular folder structure designed for the workspace:

```text
├── /                         # Workspace Root
│   ├── .env.example          # Template environment variable schema
│   ├── .gitignore            # Git exclusion guidelines
│   ├── firebase-blueprint.json # Database schema Abstract representation
│   ├── firestore.rules       # Security rules for Firestore gates
│   ├── firebase-applet-config.json # Auto-managed Firebase connection parameters
│   ├── package.json          # Unified Full-Stack Node Orchestrator
│   ├── vite.config.ts        # Client Asset bundler configurations
│   ├── tsconfig.json         # TypeScript compiler arguments
│   └── server.ts             # Express.js API gateway with Vite middleware
│
└── /src                      # React Client-Side Source
    ├── main.tsx              # Front-end bootstrapping entry point
    ├── index.css             # Global Tailwind CSS and typography imports
    ├── App.tsx               # Client core router maps and layout bounds
    ├── types.ts              # System-wide static model specifications
    ├── firebase.ts           # Client-side Firebase initiations & Test wrappers
    │
    ├── /components           # Reusable Modular UI Components
    │   ├── Header.tsx        # Responsive navbar with user profile indicators
    │   ├── PostCard.tsx      # Blog summary feed card with reaction toggles
    │   ├── AISummaryCard.tsx # Gemini summarizer widget for post take-aways
    │   └── AIEssistant.tsx   # AI Content drafting co-pilot sidebar
    │
    ├── /pages                # Views and Screen Routing Controllers
    │   ├── HomePage.tsx      # Searchable & Categorized article feed
    │   ├── EditPostPage.tsx  # Dual-mode post composition & editing form
    │   ├── PostDetailPage.tsx# Full article view, comments stream & atomic reactions
    │   └── ProfilePage.tsx   # User biography form and authoring dashboards
    │
    └── /context              # Global Shared React States
        └── BlogContext.tsx   # Unified OAuth states and cascading CRUD engines
```

---

## 📦 2 & 3. Installation Manifests (`package.json`)

To afford maximum flexibility, we support a unified full-stack architecture (implemented natively in this workspace) or isolated frontend-and-backend folder divisions. If you opt to separate them, use the following specifications:

### Frontend `package.json` (Vite + React)
```json
{
  "name": "intelliblog-frontend",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "axios": "^1.17.0",
    "firebase": "^12.14.0",
    "lucide-react": "^0.546.0",
    "motion": "^12.23.24",
    "react": "^19.0.1",
    "react-dom": "^19.0.1",
    "react-router-dom": "^7.17.0",
    "react-toastify": "^11.1.0"
  },
  "devDependencies": {
    "@types/react": "^19.0.1",
    "@types/react-dom": "^19.0.1",
    "@vitejs/plugin-react": "^5.0.4",
    "tailwindcss": "^4.1.14",
    "typescript": "^5.8.2",
    "vite": "^6.2.3"
  }
}
```

### Backend `package.json` (Express.js)
```json
{
  "name": "intelliblog-backend",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "start": "node dist/server.cjs",
    "dev": "tsx server.ts",
    "build": "esbuild server.ts --bundle --platform=node --format=cjs --packages=external --sourcemap --outfile=dist/server.cjs"
  },
  "dependencies": {
    "@google/genai": "^2.4.0",
    "dotenv": "^17.2.3",
    "express": "^4.21.2"
  },
  "devDependencies": {
    "@types/express": "^4.17.21",
    "@types/node": "^22.14.0",
    "esbuild": "^0.25.0",
    "tsx": "^4.21.0",
    "typescript": "^5.8.2"
  }
}
```

---

## 🛠️ 4 & 5. Installation Commands & Packages

### Unified Workspace Setup
In this sandbox environment, dependencies are pre-installed at the root. If you are starting fresh elsewhere, simply run:

```bash
# Clone and enter directory
cd intelliblog-platform

# Install full-stack dependencies in one command
npm install
```

### Required Packages Overview
- **`firebase`**: Connects directly to Firestore and Auth.
- **`@google/genai`**: Official SDK to interface with Gemini models.
- **`react-router-dom`**: Handles SPA screen transitions.
- **`axios`**: Communicates with local server-side AI routes securely.
- **`react-toastify`**: Renders sleek, interactive sliding notification banners.
- **`lucide-react`**: Consistent vector iconography array.
- **`motion`**: High-performance UI micro-animations and route transitions.

---

## 🎨 6. Tailwind Configuration (v4 Style)

This template leverages **Tailwind CSS v4** which simplifies styling via direct CSS importing instead of heavy legacy configurations. 

In `src/index.css`:
```css
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
@import "tailwindcss";

@theme {
  --font-sans: "Inter", ui-sans-serif, system-ui, sans-serif;
}
```

---

## ⚙️ 7. Vite Configuration (`vite.config.ts`)

Mapped in the workspace to allow seamless paths mappings and proxy routing:

```typescript
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
```

---

## 🖥️ 8. Express Server Setup (`server.ts`)

Our backend features server-side AI handlers to abstract API secret tokens. Here is the architecture of `/server.ts`:

- Initializes Express.js on port `3000`.
- Proxies `/api/ai/*` requests to the Gemini 3.5 Flash Model safely.
- Dynamically hosts the live Vite development middleware in local sandbox environments.
- Automatically falling back to serving robust static assets from compile routes (`/dist`) during containerized production deployments.

---

## 📂 9. Environment Variables (`.env.example`)

Declare your credentials inside `/ .env`:

```env
# Server-side Secret Keys (Do NOT expose to browser)
GEMINI_API_KEY="AIzaSy..."  # Required to process Summarization and Outlines

# Core Application URL Details
APP_URL="http://localhost:3000"
```

---

## 🔍 10. Verification & Local Launch

To build or run this codebase locally:

```bash
# 1. Run development server (Express + Vite hot reloading)
npm run dev

# 2. Compile full production packages (Front-end static bundle + compiled Back-end CJS)
npm run build

# 3. Fire compiled build instantly
npm run start
```
