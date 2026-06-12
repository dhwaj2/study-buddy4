# AetherPlan | Premium Study & Calendar Assistant

AetherPlan is a beautifully designed, glassmorphism-styled Single Page Application (SPA) built using pure HTML, CSS, and vanilla JavaScript. It helps students and professionals plan their schedules, organize task checklists, time their focus sessions, and plan dynamically with a helper chatbot.

## Features

- **Glassmorphism Aesthetic:** Translucent elements, frosted glass gradients, subtle micro-interactions, and visual states.
- **Dynamic Dark/Light Modes:** Fluid dark/light styling using CSS custom properties with automatic system preference detection.
- **Study Planner:**
  - Dynamic objective checklists categorized by Exam, Homework, Project, or generic Study items.
  - Pomodoro Timer with an SVG radial countdown clock, play/pause controls, break mode selectors, completed session counts, and custom synthesized audio alerts.
- **Calendar Planner:**
  - Auto-generated monthly date grids.
  - Quick action to select dates and schedule events with custom title, date, start/end time, and tags.
  - Upcoming events list sorted chronologically.
- **AI Plan Assistant (Aethera):**
  - Integrated floating chatbot with suggestion chips and natural typing simulators.
  - **Command Parser:** Type `/todo [Title]` to append study items, `/event [Title] at [Date] [Time]` to schedule calendar events, and `/pomodoro [Minutes]` to configure work timers.
  - Type `generate schedule` to automatically inject study blocks directly into your calendar.
- **LocalStorage Sync:** Auto-saves your theme, checklist progress, calendar schedules, and chat history.

## How to Run Locally

Since this app is built purely on client-side technologies, you do not need Node.js or any bundle compiler!

Simply run a lightweight local server from this directory.

### Using Python (Recommended)
Open your terminal in this project directory and run:
```bash
python3 -m http.server 8000
```
Then visit **`http://localhost:8000`** in your browser.

### Using VS Code Live Server
If you use VS Code, right-click `index.html` and click "Open with Live Server".
