# Chronicles Frontend Architecture (Vanilla JS SPA)

## Core Philosophy
- **No Build Tools:** Pure HTML, CSS, JS. No Webpack, no Babel, no React.
- **Modular Design:** Separation of concerns (API, UI, Auth, Media).
- **Glassmorphism & Dark Mode:** Premium, immersive aesthetic matching the high-quality lore generation.
- **Supabase Integration:** Secure user authentication and persistent story library.

## Directory Structure

```text
Chronicles-Frontend/
│
├── index.html              # The single-page app shell (contains all tab sections)
├── styles.css              # Legacy wrapper (will be replaced by modular CSS)
│
├── css/                    # Modular CSS
│   ├── main.css            # CSS Variables, resets, typography (Inter, Cinzel)
│   ├── layout.css          # Navigation, tab visibility, standard containers
│   ├── landing.css         # Hero section, massive CTA, immersive background
│   ├── forge.css           # The generator form, dropdowns, and results UI
│   ├── library.css         # Masonry grid for saved stories
│   └── components.css      # Reusable buttons, modals, toasts, glass panels
│
├── js/                     # Modular JavaScript
│   ├── app.js              # Entry point: initializes router, auth listener
│   ├── api.js              # Handles fetch() requests to the FastAPI backend
│   ├── auth.js             # Supabase Auth wrap: login, logout, session check
│   ├── ui.js               # Tab switching (router), toast notifications, loaders
│   ├── forge.js            # Handles form submission, populating dropdowns
│   ├── library.js          # Fetches saved stories from Supabase, builds grid
│   ├── media.js            # Lightbox gallery, custom audio player, download logic
│   └── supabase-config.js  # Holds Supabase initialization (Keys go here)
│
└── assets/
    └── hero-bg.jpg         # The immersive background for the landing page
```

## Step 1: Frontend Restructuring & UI Makeover (The Landing Page + Tabs)
**Goal:** Transform the vertical scrolling page into a modern, 3-tab Single Page Application without touching the backend.

1.  **Restructure `index.html`** into `<nav>`, `<section id="landing">`, `<section id="forge">`, and `<section id="library">`.
2.  **Modularize CSS:** Create the `css/` directory and build the dark-mode, glassmorphic aesthetic.
3.  **Modularize JS:** Break the current 600-line `app.js` into the `js/` directory structure. Build a simple Vanilla JS router to switch between the 3 sections instantly.
4.  **The Hook:** Build the landing page with the headline: *"27,000+ Realities. 1 Prompt. Weave History and Speculation into Lore."*

## Step 2: Media Refinement & Downloads
**Goal:** Enhance the UX of the generated results.

1.  **Lightbox:** Clicking a generated portrait dims the background and overlays the high-resolution image.
2.  **Download System:** Add "Download Image", "Download Audio (MP3)", and "Export Story (TXT)" buttons utilizing native browser `Blob` rendering.

## Step 3: Supabase Authentication
**Goal:** Lock the "Library" tab behind a secure login, allowing users to safely store their generated lore.

1.  **Client-Side Setup:** Import the Supabase CDN script into `index.html`.
2.  **Auth UI:** Build a clean, glassmorphic Login/Signup Modal (Email/Password or Provider).
3.  **Session state:** Configure `auth.js` to change the Navbar (e.g., Hide "Login", Show "Logout" and "My Library") based on the JWT token.

## Step 4: Supabase Database Integration (The Library)
**Goal:** Seamlessly save generated stories and render them in a Pinterest-style masonry grid.

1.  **The Save:** When `forge.js` receives a successful story from FastAPI, if the user is logged in, it silently fires a `supabase.from('stories').insert(...)` command.
2.  **The Load:** When the user clicks the "My Library" tab, `library.js` queries Supabase, downloads their saved stories, and injects HTML cards into the masonry grid.

## Required Supabase Configuration (For the Developer)
To prepare for Step 3, you will need to:
1. Go to Supabase.com and create a project.
2. Go to **Project Settings -> API** to get your `Project URL` and `anon public` key.
3. Open the **SQL Editor** in Supabase and run this exact command to create the table safely:

```sql
create table public.stories (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  title text not null,
  setting text not null,
  content text not null,
  culture text,
  timeline text,
  theme text,
  image_urls jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Turn on Row Level Security (RLS) so users can only see their own stories
alter table public.stories enable row level security;
create policy "Users can insert their own stories." on public.stories for insert with check (auth.uid() = user_id);
create policy "Users can view their own stories." on public.stories for select using (auth.uid() = user_id);
```
