# Hammer Hub — AI-Powered Drone Inspection Platform

A full-stack MVP demo of Hammer Hub, a professional SaaS platform for drone-based facade and roof inspection with AI-assisted defect detection.

## Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

## Tech Stack

- **React 18** + **TypeScript**
- **Vite** — build tool
- **Tailwind CSS v4** — styling
- **React Router v6** — routing
- **Recharts** — statistics charts
- **Lucide React** — icons

## Routes

| Route | Description |
|-------|-------------|
| `/` | Projects Dashboard — grid of all inspection projects |
| `/missions` | Mission Planner — flight path configuration |
| `/project/:id` | Main Inspection Viewer — image viewer with annotation overlays |
| `/project/:id/annotations` | Annotations List — filterable table of all defects |
| `/project/:id/statistics` | Statistics Dashboard — charts and metrics |
| `/project/:id/report` | Report View — PDF-style inspection report |
| `/project/:id/share` | Share View — public links & team invites |

## Key Features

- **Annotation Viewer** — SVG bounding boxes overlaid on drone images, click to inspect
- **AI Processing Modal** — simulated AI defect detection with progress bar
- **3D Processing Modal** — simulated photogrammetry pipeline
- **Thumbnail Strip** — scrollable grid with annotation badges and bulk selection
- **Filter Bar** — filter by annotated, image type, AI confidence, altitude, tag
- **Statistics Charts** — bar, pie, and line charts via Recharts
- **PDF Report** — formatted inspection report with findings
- **Share & Collaborate** — public link toggle, team member management
- **Mission Planner** — 6 mission types with configurable flight parameters

## Mock Data

All data lives in `src/data/mockData.ts`:
- 5 projects with varied statuses
- 28 drone images per project (picsum.photos)
- 20+ annotations per project with defect type, severity, confidence, bbox
- Defect types: Water Staining, Spall, Crack, Efflorescence, Corrosion, Vegetation Growth

## Color Scheme

| Token | Value | Usage |
|-------|-------|-------|
| Primary | `#1a3a4a` | Navbar, sidebar, headers |
| Accent | `#2aa8a0` | CTAs, active states, highlights |
| Viewer BG | `#111920` | Image viewer dark background |
