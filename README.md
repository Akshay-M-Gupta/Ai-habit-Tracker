# AI Habit Tracker

React, Express and MongoDB habit tracker with streaks, check-ins, a 90-day heatmap and optional Gemini coaching.

## Run locally

1. Install Node.js 22.12+ with npm and start MongoDB locally on port 27017. You can use a hosted MongoDB URI instead.
2. From the extracted project root run `node setup.mjs`. This installs both dependency sets and creates a local backend/.env with a random JWT secret unless the file already exists. For hosted MongoDB edit MONGO_URI in backend/.env.
3. In one terminal run `npm start --prefix backend`. In another run `npm run dev --prefix frontend`.
4. Open http://localhost:5173 and register. Vite proxies /api to port 8000. Check http://localhost:8000/api/health if login fails.

## Deploy from GitHub to Netlify

1. Commit the extracted contents with netlify.toml at the repository root. Keep backend/.env private. Import the GitHub repository in Netlify. Use the repository root as the base. The build command, functions directory and publish directory are in netlify.toml. A static folder upload alone cannot run this API.
2. Use a hosted MongoDB database such as Atlas. Create a database user limited to this app database. Allow database connections from the deployment environment under your provider's network policy. A local MongoDB address will not work on Netlify.
3. Set these Netlify environment variables for Functions before deployment. Never prefix private values with VITE_.

| Name | Value |
| --- | --- |
| MONGO_URI | Hosted connection URI including the database name |
| JWT_SECRET | Generate a private value with node -e "console.log(require('crypto').randomBytes(48).toString('hex'))" |
| CLIENT_URL | Your exact HTTPS site origin, without trailing slash |
| GEMINI_API_KEY | Optional Google AI Studio key for coaching |
| GEMINI_MODEL | Optional model available to your key, default gemini-2.5-flash |
| APP_TIMEZONE | Optional server timezone, default Asia/Kolkata |

4. Leave VITE_API_URL unset for same-site hosting. Deploy and open /api/health. A degraded response indicates a database or JWT configuration issue. The Gemini flag checks key presence only. Redeploy after changing environment settings.
5. For a separate Express host, set VITE_API_URL to its public API URL before building the frontend. The backend still supports npm start.

## Behavior

The weekly percentage counts elapsed days from Monday or habit creation, capped at each habit's target. Streaks count consecutive calendar days. The coaching report covers the last seven days. When Gemini is unavailable, basic summaries and starter suggestions are labeled separately. Free hosting, database and model quotas are independent. In-memory rate limits apply per server instance.

## Developer

Developed by **Akshay**.

## Technology stack

| Layer | Languages, frameworks and tools |
| --- | --- |
| Frontend | JavaScript (ES modules), JSX, HTML5, CSS3, React, Tailwind CSS, Vite, React Router |
| Backend | JavaScript, Node.js, Express.js, REST API |
| Database | MongoDB, Mongoose |
| AI | Google Gemini API (optional server-side integration) |
| Authentication | JWT, bcryptjs |
| Charts and icons | Recharts, Lucide React |
| Deployment | Netlify Functions, serverless-http |

## User experience

The responsive interface includes a daily progress dashboard, pending/completed habit filters, habit starter templates, daily or flexible weekly scheduling, keyboard-accessible dialogs, mobile account settings, password visibility controls, global AI coaching, and an About page showing the technology stack.
