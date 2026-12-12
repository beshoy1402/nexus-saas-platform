# NEXUS — Enterprise Project & Execution OS

A production-quality SaaS project management and execution platform built with React, TypeScript, Tailwind CSS, Framer Motion, Recharts, and `@dnd-kit`.

## Core Capabilities

- **9 Full Workspace Views**: Overview Dashboard, Projects, Tasks & Kanban Board, Team Management, Analytics, Calendar, Notifications, Settings, and User Profile.
- **Interactive 5-Column Kanban Board**: Drag-and-drop tasks across `Backlog`, `To Do`, `In Progress`, `Review`, and `Completed`, plus a Linear-style List View with inline status and priority controls.
- **Data-Driven Analytics**: Live-computed completion trends, priority distribution, project performance, team productivity, and stage matrices with CSV export.
- **Command Palette (`⌘K` / `Ctrl+K`)**: Instant search across pages, projects, tasks, and quick actions.
- **Adaptive Dark & Light Modes**: Deep charcoal default interface with accent presets (`Indigo`, `Emerald`, `Sky`, `Amber`), compact density, and reduced-motion accessibility.
- **Local Persistence**: Full client-side persistence via `localStorage` with JSON workspace export and one-click baseline demo reset.

## Local Development

```bash
npm install
npm run dev
npm run build
```

## Deployment

Configured for Vercel SPA hosting via `vercel.json` fallback rewrites so direct navigation and browser refreshes across all routes resolve cleanly.
