# SmartCity Bharat

A modern civic-tech platform for citizens to report city issues, track them, and enable admins to review, update, and analyze complaints in a clean, responsive experience.

## ✨ What this project does
- Public complaint form with image upload, GPS location capture, and AI-assisted categorization
- Admin dashboard for complaint review, updates, filtering, and analytics
- Complaint tracking by ID or email
- Multi-language support with English and Hindi
- Indian-style civic experience with a polished UI for web and mobile

## 🛠️ Tech stack
- Backend: Node.js + Express + MongoDB + Mongoose
- Frontend: Plain HTML, CSS, and JavaScript
- Auth: JWT for admin access
- File uploads: Multer
- Maps: Leaflet + OpenStreetMap
- Charts: Chart.js
- AI: Keyword-based categorization with optional OpenAI integration

## 📁 Project structure
```text
smart-city/
├── backend/         # Express API, MongoDB models, auth, routes
├── frontend/        # Public and admin pages
├── render.yaml       # Render deployment config
├── netlify.toml      # Netlify config
└── README.md         # Project overview
```

## ▶️ Quick start

### 1) Backend setup
```bash
cd backend
npm install
cp .env.example .env
```

Update the values in `.env` for your MongoDB connection, JWT secret, and optional email/OpenAI settings.

### 2) Seed the admin account
```bash
npm run seed-admin
```

### 3) Start the backend
```bash
npm run dev
```

The API will run at http://localhost:5000.

### 4) Serve the frontend
```bash
cd ../frontend
python -m http.server 3000
```

Open http://localhost:3000 for the public complaint form and http://localhost:3000/admin.html for the admin portal.

## 🌐 Key features
- AI-assisted issue categorization
- Admin portal with analytics and complaint management
- Multi-language UI in English and Hindi
- Responsive layout for mobile, tablet, and desktop
- Civil-service style experience suitable for Indian smart city deployments

## 🔧 Environment notes
- If OpenAI credentials are not configured, the app falls back to a keyword-based classifier.
- Uploaded images are stored locally in the backend uploads folder during development.
- For production, use a strong `JWT_SECRET` and secure MongoDB credentials.

## 🚀 Deployment
- Backend: deploy the `backend/` folder to Render or similar
- Frontend: deploy the `frontend/` folder to Netlify or similar
- Update `netlify.toml` and environment variables for your hosted backend URL

## 📄 License
MIT — free to use and modify.
