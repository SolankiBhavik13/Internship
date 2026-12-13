
# TicketDesk – AI-Powered Support Ticket System

TicketDesk is a full-stack customer support ticket management application built using React, TypeScript, Supabase and Google Gemini AI.

Customers can submit support tickets, while support agents can manage tickets, track priorities, communicate through comments and resolve customer issues using an AI-powered dashboard.

---

## Features

- Customer ticket submission with validation and duplicate-submission protection.
- AI-powered ticket categorization and priority detection using Google Gemini.
- Agent authentication and protected dashboard using Supabase Auth.
- Ticket dashboard with search, filters, status management and priority badges.
- Ticket detail page with AI reasoning, comments, assignment and resolution.

---

## Tech Stack

| Technology | Purpose |
|---|---|
| React | Frontend development |
| TypeScript | Type safety |
| Vite | Development and build tool |
| Tailwind CSS | Styling |
| React Router | Application routing |
| Supabase | Backend services |
| PostgreSQL | Database |
| Supabase Auth | Agent authentication |
| Supabase Edge Functions | Server-side AI processing |
| Google Gemini API | AI ticket triage |
| Vercel | Frontend deployment |

---

## Project Structure

```text
support-tickets/
├── public/
├── src/
│   ├── components/
│   ├── context/
│   ├── lib/
│   ├── pages/
│   └── types/
├── supabase/
│   └── functions/
│       └── triage-ticket/
├── screenshots/
├── .env
├── .gitignore
├── package.json
├── README.md
├── seed.sql
└── schema.sql
```

---

# Screen 1 – Submit Ticket

The Submit Ticket page allows customers to create support requests without signing in.

### Features

- Form validation for name, email, subject and description.
- Name must contain at least 2 characters.
- Email validation with trimming and lowercase normalization.
- Subject must contain at least 5 characters.
- Description must contain at least 30 characters.
- Description character counter.
- Soft warning for descriptions longer than 5,000 characters.
- Loading indicator during submission.
- Protection against duplicate submissions.
- Success and error messages.
- Responsive layout for mobile screens.
- Keyboard accessibility.

### Screenshots

The following screenshots demonstrate the Submit Ticket page.

1. Submit Ticket page.
2. Form validation errors.
3. Successful ticket submission.
4. Dashboard showing the submitted ticket.
5. Mobile responsive layout.

![Submit Ticket](screenshots/submit-ticket.png)

---

# Screen 2 – Agent Authentication

TicketDesk provides authentication for support agents using Supabase Auth.

## Sign In

Agents can sign in using their registered email address and password.

![Agent Sign In](screenshots/login-signin.png)

## Sign Up

New agents can create an account by entering their name, email address and a password containing at least 8 characters.

![Agent Sign Up](screenshots/login-signup.png)

## Signed-in Navbar

When an agent is signed in, the navbar displays the agent's name, Dashboard link and Sign Out button.

![Signed-in Navbar](screenshots/navbar-signed-in.png)

## How Authentication Works

1. When an agent signs up, Supabase Auth creates their authentication account.
2. The application inserts a matching row into the `agents` table using the authentication user's ID, name, email and role.
3. `AuthContext` stores the current session and agent profile so components can access authentication state through `useAuth()`.
4. `AuthedRoute` protects the dashboard and ticket detail pages by redirecting signed-out users to `/login`.
5. The requested page is saved during that redirect, and after successful sign-in the agent is returned to that page.
6. Email confirmation is disabled in the development Supabase project so new agents can sign in immediately while testing. Production should use an appropriate email-verification setup.

---

# Screen 3 – Agent Dashboard

The Agent Dashboard provides a central place for support agents to manage customer tickets.

### Features

- Displays tickets stored in Supabase.
- Tickets are ordered by creation date.
- Search tickets using the search bar.
- Filter tickets by status.
- Filter tickets by category.
- Combine multiple filters.
- Priority badges for identifying urgent tickets.
- Status badges for tracking ticket progress.
- Start action for moving tickets into progress.
- URL-driven filters.
- Clear filters functionality.
- Responsive dashboard layout.

![Agent Dashboard](screenshots/dashboard.png)

## Ticket Search and Filtering

The dashboard supports searching and filtering tickets.

### Search

- Search tickets using relevant text.
- Clear the search using the clear button.
- Search works together with structured filters.

### URL-Driven Dashboard Filters

The dashboard uses URL query parameters to manage status and category filters.

Example URL:

`/dashboard?status=open&category=technical`

### Features

- Selecting a status updates the URL.
- Selecting a category updates the URL.
- Both filters can be combined.
- Filters are restored when opening a shared URL.
- Browser Back and Forward restore previous filter selections.
- Default filters are removed from the URL.
- Invalid filter values fall back to "all".
- Unknown query parameters are ignored during filtering.
- Clear Filters removes all query parameters and clears the search.

### Example URLs

- `/dashboard` – Show all tickets.
- `/dashboard?status=open` – Show open tickets.
- `/dashboard?category=technical` – Show technical tickets.
- `/dashboard?status=open&category=technical` – Show open technical tickets.

---

# Screen 4 – AI Ticket Triage

TicketDesk uses Google Gemini AI to automatically analyze customer support tickets.

The AI analyzes the ticket description and generates:

- Ticket category.
- Ticket priority.
- Reasoning behind the decision.

### Supported Categories

- Billing
- Technical
- Account
- Other

### Supported Priorities

- Low
- Medium
- High
- Urgent

## Supabase Edge Function

The `triage-ticket` Edge Function accepts a ticket ID, validates the request, retrieves the ticket and processes it using the Google Gemini API.

### Processing Flow

1. A customer submits a ticket.
2. The ticket is saved in the Supabase database.
3. The frontend invokes the `triage-ticket` Edge Function.
4. The function retrieves the ticket using its ID.
5. The function sends the ticket information to Gemini.
6. Gemini generates the category, priority and reasoning.
7. The function validates the AI response.
8. The ticket record is updated with the AI decision.
9. Processing information is stored in `ai_logs`.

### Required Secret

`GEMINI_API_KEY`

The Gemini API key is stored securely in Supabase Secrets and is never exposed to the frontend.

### Deploy the Function

```bash
npx supabase functions deploy triage-ticket
```

### Set the Gemini Secret

```bash
npx supabase secrets set GEMINI_API_KEY=YOUR_GEMINI_API_KEY
```

### Error Handling

The AI triage pipeline handles:

- Invalid ticket IDs.
- Tickets that do not exist.
- Missing Gemini API configuration.
- Gemini API errors.
- Invalid AI responses.
- Failed AI processing.

If AI processing fails, the original ticket remains saved and the application displays an appropriate pending or error message instead of losing the customer's submission.

---

# Screen 5 – Ticket Detail Page

The Ticket Detail page displays the complete information about an individual support ticket.

### Features

- Customer information.
- Ticket subject and description.
- Ticket category and priority.
- Current ticket status.
- AI-generated reasoning panel.
- Ticket comments and conversation history.
- Add comment functionality.
- Assign-to-me action.
- Resolve ticket functionality.
- Navigation back to the dashboard.

![Ticket Detail](screenshots/ticket-detail.png)

## Comments

Agents can communicate through comments attached to individual tickets.

- View existing comments.
- Add new comments.
- Store comments in the `ticket_comments` table.
- Display conversation history on the ticket detail page.

## Assignment and Resolution

Agents can assign tickets to themselves and resolve tickets when the issue is completed.

Ticket status changes are saved in Supabase and reflected in the dashboard.

---

# Database Structure

TicketDesk uses Supabase PostgreSQL with four main tables.

| Table | Purpose |
|---|---|
| `agents` | Stores agent profiles and roles. |
| `tickets` | Stores customer support tickets and AI decisions. |
| `ticket_comments` | Stores comments and ticket conversations. |
| `ai_logs` | Stores AI processing information and results. |

The database uses the project's configured Supabase access policies.

## Database Setup Files

Two SQL files are included in the project:

### schema.sql

Contains the database table definitions required by TicketDesk.

### seed.sql

Contains reusable demonstration data, including:

- 2 agent profiles.
- 6 sample tickets.
- Different ticket categories, priorities and statuses.
- Sample ticket comments.
- Sample AI processing logs.

The seed data is designed to demonstrate the application without making additional Gemini API calls.

---

# Technical Decisions and Limitations

| Decision | Why |
|---|---|
| Supabase for backend | It provides database, authentication and Edge Functions in one platform. |
| React with TypeScript | It makes the frontend modular and helps catch errors during development. |
| Gemini AI for ticket triage | It automates ticket categorization and priority detection. |
| Server-side AI processing | It protects the Gemini API key from frontend exposure. |
| Server-side `ai_logs` writes | It keeps AI processing records under backend control. |
| Agent IDs mirror Auth IDs | It connects authenticated users with their agent profiles. |
| Development database policies | They simplify learning and testing; production requires stricter access control. |
| Confirm-email disabled in development | It allows new agents to sign in immediately during local testing. |
| URL-driven filters | They allow filtered dashboard views to be shared and restored. |

## Current Limitations

- AI classification depends on Gemini API availability.
- AI processing can fail, but the original ticket remains saved.
- The application requires a working Supabase connection.
- Development authentication settings should be reviewed before production.
- Database security policies should be reviewed and hardened before public production use.

---

# Installation and Setup

## Prerequisites

- Node.js and npm.
- Git.
- Supabase account.
- Google Gemini API key.

## 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd support-tickets
```

## 2. Install Dependencies

```bash
npm install
```

## 3. Configure Supabase

Create a Supabase project.

Configure the following tables:

- `agents`
- `tickets`
- `ticket_comments`
- `ai_logs`

Apply the project's database SQL and required access policies.

Enable Email authentication in Supabase Auth.

## 4. Configure Environment Variables

Create a `.env` file in the project root.

```env
VITE_SUPABASE_URL=YOUR_SUPABASE_PROJECT_URL
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

Never commit `.env` or expose secret API keys in frontend code.

## 5. Configure Supabase Edge Function

Set the Gemini API key:

```bash
npx supabase secrets set GEMINI_API_KEY=YOUR_GEMINI_API_KEY
```

Deploy the Edge Function:

```bash
npx supabase functions deploy triage-ticket
```

## 6. Start the Application

```bash
npm run dev
```

Open the local URL displayed by Vite, normally:

`http://localhost:5173`

## 7. Build the Application

```bash
npm run build
```

---

# Demo Script

Follow these steps to demonstrate the complete application:

1. Open the Submit Ticket page.
2. Enter customer information and submit a support ticket.
3. Observe the successful submission and AI-generated decision.
4. Sign in using an agent account.
5. Open the Agent Dashboard and review the tickets and priority badges.
6. Open a ticket and inspect its AI reasoning and comments.
7. Add a comment and use the assignment action.
8. Resolve the ticket and verify its status using dashboard filters.

---

# Deployment

TicketDesk uses Vercel for frontend hosting and Supabase for backend services.

## Vercel Environment Variables

Configure these variables in Vercel Project Settings:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

## Build Configuration

| Setting | Value |
|---|---|
| Framework Preset | Vite |
| Root Directory | support-tickets |
| Build Command | npm run build |
| Output Directory | dist |

## SPA Routing

The project uses `vercel.json` to support React Router navigation and direct page refreshes.

## Live Application

**Live URL:** To be added after deployment.

---

# Author

**Project:** TicketDesk  
**Domain:** Full-Stack Web Development  
**Internship Duration:** 10 Weeks

Developed as an internship project to learn and implement full-stack web development, database integration, authentication, serverless functions and AI-powered application features.
