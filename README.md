# TaskFlow Pro

A professional task manager and productivity dashboard built with **HTML5, CSS3 and vanilla JavaScript (ES modules)**. Charts use **Chart.js** (the only library allowed by the handbook). No frameworks.

## Features
- **Team mode (1-5 members):** add teammates, assign tasks, switch “Viewing as”, Team page with per-member score, progress, next task, workload chart and team activity; dashboard and analytics can show My tasks or Team
- First-run onboarding (name, role, daily goal) and personalised greeting
- Dashboard: total / completed / pending / overdue, progress bar, weekly productivity chart, today's priority tasks, upcoming deadlines, recent activity, Quick Add Task
- Tasks: create, edit, delete, mark complete/incomplete, priority (High/Medium/Low), categories, due dates, search, status filter, sort by priority or deadline
- Analytics: productivity score, completion %, weekly completion, completed vs pending, daily activity, category breakdown
- Settings: edit profile, light / dark / auto theme, reset data
- Data saved in LocalStorage, responsive on mobile, tablet and desktop, accessible labels and keyboard support

> Note: data is stored in the browser's LocalStorage, so team mode works on one device (members take turns). Cross-device sync would need a backend.

## Run locally
Just double-click `index.html` (needs internet once for the Chart.js CDN), or use VS Code Live Server.

## Folder structure
```
taskflow-pro/
├── index.html
├── css/        style.css, responsive.css
├── js/         app.js (events/state), ui.js (rendering/charts), storage.js (LocalStorage)
├── assets/     images, icons, fonts
├── docs/
├── README.md
├── netlify.toml
└── .gitignore
```

## Deploy
1. Push to GitHub: `git init && git add . && git commit -m "TaskFlow Pro" && git remote add origin <repo-url> && git push -u origin main`
2. Netlify or GitHub Pages: connect the repo, publish directory is the project root (no build step).

## Tech
HTML5 · CSS3 (variables, grid, flexbox, dark mode) · modular vanilla JavaScript · Chart.js 4 · LocalStorage
