# AutoCare AI 🚗⚡

### AI-Powered Vehicle Health & Maintenance Assistant

A production-ready SaaS web application to track vehicle health, log service history and fuel stops, schedule maintenance reminders, analyze expenses, and leverage Groq AI for vision-based diagnostics and predictive maintenance.

---

## 🖥️ Live Demo

> Deploy on Vercel after configuring environment variables.

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18 + TypeScript + Vite |
| **Styling** | Tailwind CSS v4 + Custom CSS Variables |
| **UI Components** | shadcn/ui-inspired components, Lucide React icons |
| **Charts** | Recharts (Bar, Line, Pie, Radial) |
| **Backend** | Supabase (Auth, PostgreSQL, Storage, Edge Functions) |
| **AI Text/Chat** | Groq AI – Llama 3.3 70B SpaceDec |
| **AI Vision** | Groq Vision – LLaMA 3.2 11B Vision Preview |
| **Email** | Resend API (via Supabase Edge Functions) |
| **Deployment** | Vercel |

---

## ✨ Features

### 🌐 Premium Landing Page
- High-converting hero with animated gradient glows
- Interactive savings calculator
- Features grid with micro-animations on hover
- 3-step onboarding section
- Pricing tiers (Free/Cloud)
- FAQ accordion
- Newsletter signup footer

### 🔐 Authentication
- Email/password sign-up and login
- JWT session management via Supabase Auth
- Protected routes with redirect guards
- Offline **Mock Mode** (localStorage-based) when Supabase is not configured

### 📊 Analytics Dashboard
- **Monthly Maintenance Expenses** – Bar chart
- **Fuel Expenses Trend** – Line chart  
- **Fuel Efficiency (km/L)** – Line chart calculated from consecutive fill-ups
- **Expense Category Allocation** – Donut pie chart
- **Vehicle Monthly Mileage Usage** – Bar chart
- **AI Vehicle Health Score** – SVG circular gauge (0–100)
- **AI Service Predictions** – Groq-generated upcoming maintenance timeline
- **Active Reminders** – Filterable widget with one-click resolve

### 🚗 Vehicle Management (CRUD)
- Add multiple vehicles with Make, Model, Year, VIN, License Plate, Odometer, Color
- Edit and delete with confirmation
- Card grid layout with hover-reveal actions

### 🔧 Service History (CRUD)
- Log Maintenance / Repair / Inspection / Tuning entries
- Track service provider, date, odometer, cost
- Set next-due milestones (date or odometer)
- Searchable, filterable table
- Auto-creates linked Expense record

### ⛽ Fuel Logs (CRUD)
- Log refill date, liters, cost, odometer, location
- Full-tank toggle for efficiency calculations
- Auto-calculates km/L between consecutive full fills
- Searchable by gas station name

### 🔔 Reminders & Alerts (CRUD)
- Create Service / Insurance / Pollution / Repair / Other reminders
- Set due date and/or odometer threshold
- Status tabs: Pending / Overdue / Completed
- One-click toggle to mark resolved
- Auto-evaluates overdue status on load

### 💰 Expenses Ledger (CRUD)
- Categorized: Fuel / Maintenance / Insurance / Tax / Accessories / Other
- CSV export with date, vehicle, category, amount
- Searchable and filterable by vehicle and category

### 🤖 Groq AI & Vision
- **Warning Lights Scanner** – Upload dashboard photo → AI explains light name, severity, and action steps
- **Invoice Scanner** – Upload repair invoice → AI extracts date, odometer, costs, service types → pre-fills form
- **Odometer Scanner** – Upload dashboard photo → AI reads current mileage
- **AI Chat Assistant** – Conversational advisor for mechanical questions
- **AI Predictions** – Next service predictions based on vehicle data

### 📧 Resend Email Notifications
- Welcome onboard email
- Service due reminder
- Insurance renewal alert
- Monthly cost summary
- Triggered via Supabase Edge Function (`/functions/send-email`)

### 🎨 UI/UX
- Dark / Light mode toggle (persisted to localStorage)
- Responsive mobile-first layout with collapsable sidebar
- Glassmorphism card effects
- Smooth fade-in animations
- Custom premium scrollbar
- Loading states and skeleton feedback
- Toast-style success/error alerts
- Offline Mock Mode banner

---

## 📁 Project Folder Structure

```
auto-care-ai/
├── supabase/
│   ├── migrations/
│   │   └── 20260708000000_init.sql      # DB schema, RLS policies, triggers
│   └── functions/
│       └── send-email/
│           └── index.ts                  # Deno Edge Function for Resend emails
├── src/
│   ├── assets/
│   ├── components/
│   │   ├── common/
│   │   │   └── ThemeToggler.tsx
│   │   └── layouts/
│   │       └── DashboardLayout.tsx
│   ├── context/
│   │   └── AuthContext.tsx
│   ├── hooks/
│   │   ├── useVehicles.ts
│   │   ├── useServices.ts
│   │   ├── useFuelLogs.ts
│   │   ├── useExpenses.ts
│   │   ├── useReminders.ts
│   │   └── useDashboardStats.ts
│   ├── lib/
│   │   ├── supabase.ts
│   │   └── groq.ts
│   ├── pages/
│   │   ├── Landing.tsx
│   │   ├── Auth.tsx
│   │   ├── Dashboard.tsx
│   │   ├── Vehicles.tsx
│   │   ├── ServiceHistory.tsx
│   │   ├── FuelLogs.tsx
│   │   ├── Reminders.tsx
│   │   ├── Expenses.tsx
│   │   └── Profile.tsx
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── .env.example
├── .env
├── tailwind.config.js
├── postcss.config.js
├── vercel.json
├── index.html
└── README.md
```

---

## 🚀 Installation & Local Development

### Prerequisites
- Node.js 18+
- npm 9+
- A Supabase account (optional, app works in Mock Mode without it)
- A Groq Cloud account (optional, uses mock intelligence without API key)
- A Resend account (optional, for email notifications)

### Steps

```bash
# 1. Clone the repository
git clone https://github.com/your-username/autocare-ai.git
cd autocare-ai

# 2. Install dependencies
npm install

# 3. Copy the environment template
cp .env.example .env

# 4. Fill in your environment variables (see section below)
#    Or leave as-is to run in offline Mock Mode

# 5. Start development server
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## 🔑 Environment Variables

Copy `.env.example` to `.env` and fill in your credentials:

```env
# Supabase configuration
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anon_public_key

# Groq AI API key (get from https://console.groq.com)
VITE_GROQ_API_KEY=gsk_your_groq_api_key

# Supabase Edge Functions base URL (for Resend emails)
VITE_SUPABASE_FUNCTIONS_URL=https://your-project-id.supabase.co/functions/v1
```

> **Note:** If you skip Supabase credentials, the app automatically runs in **Offline Mock Mode** — all data is stored in your browser's `localStorage`. This is perfect for local testing and demos.

---

## 🗄️ Database Setup (Supabase)

### 1. Create a new Supabase Project
Visit [supabase.com](https://supabase.com) → New Project.

### 2. Run the Migration SQL
In your Supabase dashboard → **SQL Editor**, paste and run the entire contents of:
```
supabase/migrations/20260708000000_init.sql
```

This creates:
- `profiles` – User profiles linked to `auth.users`
- `vehicles` – Vehicle registry
- `service_history` – Maintenance logs
- `fuel_logs` – Refill tracking
- `maintenance_reminders` – Alerts and due dates
- `expenses` – Cost ledger
- `warning_lights_log` – AI-scanned dashboard indicators

All tables include **Row-Level Security (RLS)** — users can only access their own data.

### 3. Create Storage Buckets (Optional)
In Supabase Storage, create two public buckets:
- `invoices` – For uploaded repair receipts
- `warning-lights` – For uploaded dashboard photos

### 4. Deploy Edge Function (For Resend Emails)
```bash
# Install Supabase CLI
npm install -g supabase

# Login
supabase login

# Link project
supabase link --project-ref your-project-id

# Set Resend secret
supabase secrets set RESEND_API_KEY=re_your_resend_api_key

# Deploy function
supabase functions deploy send-email
```

---

## 📤 Deployment on Vercel

### 1. Push to GitHub
```bash
git init
git add .
git commit -m "Initial commit: AutoCare AI"
git remote add origin https://github.com/your-username/autocare-ai.git
git push -u origin main
```

### 2. Import to Vercel
- Go to [vercel.com](https://vercel.com) → New Project → Import from GitHub
- Select your repository
- Framework preset: **Vite**

### 3. Add Environment Variables
In Vercel Project Settings → Environment Variables, add:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_GROQ_API_KEY`
- `VITE_SUPABASE_FUNCTIONS_URL`

### 4. Deploy
Click **Deploy** — Vercel auto-detects Vite and builds the app.

The `vercel.json` file handles SPA client-side routing redirects.

---

## 📸 Screenshots

| Section | Preview |
|---|---|
| Landing Page Hero | *(screenshot placeholder)* |
| Auth Page | *(screenshot placeholder)* |
| Analytics Dashboard | *(screenshot placeholder)* |
| Vehicle Management | *(screenshot placeholder)* |
| Service Logs Table | *(screenshot placeholder)* |
| AI Vision Scanner | *(screenshot placeholder)* |
| AI Chat Assistant | *(screenshot placeholder)* |
| Reminders Grid | *(screenshot placeholder)* |
| Profile & Notifications | *(screenshot placeholder)* |

---

## 🔮 Future Enhancements

- [ ] **OBD-II Integration** – Real-time vehicle diagnostics via Bluetooth OBD scanner
- [ ] **Multi-user / Fleet Management** – Team workspaces for car fleet owners
- [ ] **Push Notifications** – Browser and mobile push for upcoming reminders
- [ ] **Fuel Price API** – Real-time local gas price integration
- [ ] **AI Maintenance Reports** – Auto-generated monthly PDF reports
- [ ] **Vehicle Marketplace** – Sell vehicles with verified service history
- [ ] **Mobile App** – React Native companion app
- [ ] **Stripe Billing** – Subscription management for Cloud tier
- [ ] **OCR Enhancement** – Dedicated Tesseract.js fallback for invoice OCR
- [ ] **Google Maps Integration** – Log nearest gas stations to fuel stops

---

## 🧑‍💻 Contributing

Pull requests are welcome! Please open an issue first to discuss proposed changes.

---

## 📄 License

MIT License © 2026 AutoCare AI Inc.
