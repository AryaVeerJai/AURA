# ⚡ Aura — AI-Powered Collaborative Life OS

A full-stack MERN application with real-time collaboration, AI memory, habit tracking, goal management, and analytics.

## 🚀 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite + TailwindCSS |
| State | Zustand + TanStack Query v5 |
| Backend | Node.js + Express |
| Database | MongoDB Atlas |
| Real-time | Socket.io |
| AI | OpenAI GPT-3.5-turbo |
| Media | Cloudinary |
| Auth | JWT + bcrypt |
| Charts | Recharts |
| Deploy (FE) | Netlify (free) |
| Deploy (BE) | Render (free) |

---

## 📁 Project Structure

```
aura/
├── client/                  # React + Vite frontend
│   ├── src/
│   │   ├── components/
│   │   │   └── shared/
│   │   │       └── AppLayout.jsx
│   │   ├── pages/
│   │   │   ├── LoginPage.jsx
│   │   │   ├── RegisterPage.jsx
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── TasksPage.jsx
│   │   │   ├── HabitsPage.jsx
│   │   │   ├── GoalsPage.jsx
│   │   │   ├── AIChatPage.jsx
│   │   │   ├── AnalyticsPage.jsx
│   │   │   └── SettingsPage.jsx
│   │   ├── services/
│   │   │   ├── api.js          # Axios + all API calls
│   │   │   └── socket.js       # Socket.io client
│   │   ├── store/
│   │   │   └── authStore.js    # Zustand auth store
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── public/
│   │   └── _redirects          # Netlify SPA routing
│   ├── netlify.toml
│   └── package.json
│
├── server/                  # Express backend
│   ├── config/
│   │   ├── db.js            # MongoDB connection
│   │   ├── socket.js        # Socket.io handlers
│   │   └── cloudinary.js    # Cloudinary + Multer
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── taskController.js
│   │   ├── habitController.js
│   │   ├── goalController.js
│   │   ├── aiController.js
│   │   └── analyticsController.js
│   ├── middleware/
│   │   └── auth.js          # JWT + RBAC middleware
│   ├── models/
│   │   ├── User.js
│   │   ├── Task.js
│   │   ├── Habit.js
│   │   ├── Goal.js
│   │   └── Workspace.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── tasks.js
│   │   ├── habits.js
│   │   ├── goals.js
│   │   ├── ai.js
│   │   ├── analytics.js
│   │   └── upload.js
│   ├── index.js             # Main entry point
│   └── package.json
│
├── render.yaml              # Render deployment config
└── package.json             # Root (monorepo scripts)
```

---

## ⚙️ Local Setup

### 1. Clone & install dependencies

```bash
git clone https://github.com/yourusername/aura.git
cd aura
npm run install:all
```

### 2. Configure server environment

```bash
cd server
cp .env.example .env
```

Edit `server/.env` with your values:

```env
MONGODB_URI=mongodb+srv://...       # MongoDB Atlas connection string
JWT_SECRET=your_random_secret_here
OPENAI_API_KEY=sk-...               # platform.openai.com
CLOUDINARY_CLOUD_NAME=...           # cloudinary.com (free)
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
CLIENT_URL=http://localhost:5173
PORT=5000
NODE_ENV=development
```

### 3. Configure client environment

```bash
cd client
cp .env.example .env
```

Edit `client/.env`:

```env
VITE_API_URL=http://localhost:5000
```

### 4. Run dev server

From root:
```bash
npm run dev
```

This starts both client (port 5173) and server (port 5000) concurrently.

---

## 🌐 Deployment (Free Tier)

### Services needed (all free):

| Service | Purpose | URL |
|---------|---------|-----|
| MongoDB Atlas | Database (M0 free cluster) | mongodb.com/atlas |
| Render | Backend hosting | render.com |
| Netlify | Frontend hosting | netlify.com |
| Cloudinary | File uploads | cloudinary.com |
| OpenAI | AI features | platform.openai.com |

---

### Step 1: MongoDB Atlas

1. Go to [mongodb.com/atlas](https://mongodb.com/atlas) → Create free account
2. Create a **free M0 cluster**
3. Create database user (username + password)
4. Add IP `0.0.0.0/0` to Network Access (allows Render access)
5. Click **Connect** → **Drivers** → Copy connection string
6. Replace `<password>` with your DB user password

---

### Step 2: Cloudinary

1. Go to [cloudinary.com](https://cloudinary.com) → Sign up free
2. From Dashboard, copy: **Cloud name**, **API Key**, **API Secret**

---

### Step 3: OpenAI API Key

1. Go to [platform.openai.com](https://platform.openai.com)
2. Create account → API Keys → Create new key
3. Copy the `sk-...` key
   > ⚠️ OpenAI requires a small credit balance (~$5) for API access

---

### Step 4: Deploy Backend to Render

1. Push your code to GitHub
2. Go to [render.com](https://render.com) → New → **Web Service**
3. Connect your GitHub repo
4. Configure:
   - **Root directory**: `server`
   - **Build command**: `npm install`
   - **Start command**: `npm start`
   - **Plan**: Free
5. Add **Environment Variables** in Render dashboard:
   ```
   NODE_ENV=production
   PORT=10000
   MONGODB_URI=<your atlas uri>
   JWT_SECRET=<random long string>
   JWT_EXPIRES_IN=7d
   OPENAI_API_KEY=<your key>
   CLOUDINARY_CLOUD_NAME=<your cloud name>
   CLOUDINARY_API_KEY=<your api key>
   CLOUDINARY_API_SECRET=<your api secret>
   CLIENT_URL=https://your-app.netlify.app
   ```
6. Deploy → Copy your Render URL (e.g. `https://aura-server.onrender.com`)

---

### Step 5: Deploy Frontend to Netlify

1. Go to [netlify.com](https://netlify.com) → New site from Git
2. Connect your GitHub repo
3. Configure:
   - **Base directory**: `client`
   - **Build command**: `npm run build`
   - **Publish directory**: `client/dist`
4. Add **Environment Variables**:
   ```
   VITE_API_URL=https://aura-server.onrender.com
   ```
5. Deploy → Your app is live!

---

### Step 6: Update CORS on Render

Once Netlify gives you a URL (e.g. `https://aura-xyz.netlify.app`):

Go to Render → Environment → Update:
```
CLIENT_URL=https://aura-xyz.netlify.app
```

Then redeploy.

---

## 🔑 API Endpoints

### Auth
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/auth/register` | Register |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get profile |
| PATCH | `/api/auth/me` | Update profile |

### Tasks
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/tasks` | Get all tasks |
| GET | `/api/tasks/today` | Today's tasks |
| POST | `/api/tasks` | Create task |
| PATCH | `/api/tasks/:id` | Update task |
| DELETE | `/api/tasks/:id` | Delete task |

### Habits
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/habits` | Get all habits |
| POST | `/api/habits` | Create habit |
| POST | `/api/habits/:id/complete` | Log completion |
| DELETE | `/api/habits/:id/complete` | Undo completion |

### Goals
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/goals` | Get all goals |
| POST | `/api/goals` | Create goal |
| PATCH | `/api/goals/:id/milestones/:milestoneId` | Update milestone |

### AI
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/ai/chat` | Chat with AI |
| GET | `/api/ai/briefing` | Daily briefing |
| GET | `/api/ai/suggest-tasks` | AI task suggestions |
| DELETE | `/api/ai/memory` | Clear AI memory |

### Analytics
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/analytics/dashboard` | Dashboard stats |
| GET | `/api/analytics/heatmap` | Productivity heatmap |
| GET | `/api/analytics/weekly` | Weekly report |

---

## ⚠️ Free Tier Limitations

| Service | Limitation |
|---------|-----------|
| Render | Server sleeps after 15 min inactivity (cold start ~30s) |
| MongoDB Atlas M0 | 512MB storage, shared cluster |
| Cloudinary | 25GB storage / 25GB bandwidth/month |
| OpenAI | Pay-per-use (~$0.002 per 1K tokens with GPT-3.5) |

**Tip**: Add a health check ping (e.g. UptimeRobot free tier) to keep your Render server awake.

---

## 📜 License

MIT — free to use and modify.
