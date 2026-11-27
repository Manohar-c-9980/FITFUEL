# FitFuel 🥗💪
### Eat Clean. Train Hard. Build Your Strength.

A complete, production-ready **gym diet and healthy food ordering platform** built with the PERN stack (PostgreSQL, Express.js, React, Node.js).

---

## 🏗️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 18, Vite, Tailwind CSS, React Router v6, Axios, Recharts |
| **Backend** | Node.js, Express.js, Socket.IO |
| **Database** | PostgreSQL via Prisma ORM |
| **Auth** | JWT + bcrypt |
| **Payments** | Razorpay (India) |
| **Storage** | Cloudinary |
| **Email** | Nodemailer |
| **Deployment** | Vercel (frontend) + Render (backend) + Neon (DB) |

---

## 📁 Project Structure

```
fitgym/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma     # Database schema
│   │   └── seed.js           # Sample data seeder
│   ├── src/
│   │   ├── middleware/        # auth, validation, errorHandler
│   │   ├── routes/            # auth, foods, categories, orders, payments, feedback, admin, upload
│   │   ├── utils/             # prisma client, email helpers
│   │   └── server.js          # Express + Socket.IO server
│   ├── .env.example
│   └── package.json
│
└── frontend/
    ├── src/
    │   ├── components/ui/     # Navbar, Footer, FoodCard, ProtectedRoute...
    │   ├── context/           # AuthContext, CartContext, SocketContext
    │   ├── pages/             # HomePage, MenuPage, CartPage, CheckoutPage...
    │   │   └── admin/         # AdminDashboard, AdminOrders, AdminFoods...
    │   ├── utils/api.js        # Axios instance with auth interceptors
    │   └── App.jsx             # Router + provider tree
    ├── vercel.json
    └── package.json
```

---

## ⚡ Prerequisites

- Node.js 18+ and npm 9+
- PostgreSQL database (local or Neon cloud)
- Git

---

## 🚀 Local Development Setup

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/fitfuel.git
cd fitfuel
```

### 2. Backend Setup

```bash
cd backend
cp .env.example .env
# Edit .env with your credentials (see Environment Variables section below)
npm install
```

### 3. Database Setup

```bash
# Generate Prisma client
npm run db:generate

# Run migrations (creates all tables)
npm run db:migrate

# Seed database with sample data + admin user
npm run db:seed
```

### 4. Start Backend

```bash
npm run dev
# Server starts on http://localhost:5000
# Health check: http://localhost:5000/health
```

### 5. Frontend Setup

```bash
cd ../frontend
cp .env.example .env
# Edit VITE_API_URL and VITE_RAZORPAY_KEY_ID
npm install
npm run dev
# App starts on http://localhost:5173
```

---

## 🔑 Environment Variables

### Backend (`backend/.env`)

```env
PORT=5000
NODE_ENV=development
JWT_SECRET=your_super_secret_key_min_32_chars
JWT_EXPIRES_IN=7d
DATABASE_URL=postgresql://user:password@host/fitfuel?sslmode=require

# Cloudinary (image uploads)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Razorpay (payments)
RAZORPAY_KEY_ID=rzp_test_xxxxxxxx
RAZORPAY_KEY_SECRET=your_secret
RAZORPAY_WEBHOOK_SECRET=your_webhook_secret

# Email notifications
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your@gmail.com
SMTP_PASS=your_app_password      # Google App Password (not regular password)
OWNER_EMAIL=owner@example.com
FROM_NAME=FitFuel Orders

# CORS
FRONTEND_URL=http://localhost:5173

# Admin seed credentials
ADMIN_EMAIL=admin@gmail.com
ADMIN_PASSWORD=Admin@1234
```

### Frontend (`frontend/.env`)

```env
VITE_API_URL=http://localhost:5000
VITE_RAZORPAY_KEY_ID=rzp_test_xxxxxxxx
```

---

## 👨‍💼 Admin Account

The seed script creates an admin account using the credentials in `.env`.

**Default (after seeding):**
- Email: `admin@gmail.com`
- Password: `Admin@1234`

**Change this before production!**

Admin Dashboard URL: `http://localhost:5173/admin`

---

## 🧪 Testing the Application

### Core Workflows to Verify

| Workflow | URL | Notes |
|----------|-----|-------|
| Browse menu | `/menu` | Should list 12 seeded foods |
| Search & filter | `/menu?search=chicken` | Category filters in sidebar |
| Food detail | `/food/grilled-chicken-bowl` | Nutrition, reviews |
| Register | `/register` | Creates customer account |
| Login | `/login` | Returns JWT |
| Add to cart | `/menu` → Add to Cart | Persists in localStorage |
| Checkout (COD) | `/checkout` | Requires login |
| Checkout (Razorpay) | `/checkout` | Opens Razorpay test modal |
| Order history | `/orders` | Lists past orders |
| Admin dashboard | `/admin` | Stats and charts |
| Admin orders | `/admin/orders` | Update order status |
| Admin foods | `/admin/foods` | CRUD food items |

### Razorpay Test Mode

Use these test card details in the Razorpay checkout:
- **Card:** 4111 1111 1111 1111
- **CVV:** Any 3 digits
- **Expiry:** Any future date
- **OTP:** 1234 (Razorpay test OTP)

---

## 🌐 Production Deployment

### Database: Neon PostgreSQL

1. Create account at [neon.tech](https://neon.tech)
2. Create a new project → database
3. Copy the connection string (use the `?sslmode=require` variant)
4. Set as `DATABASE_URL` in Render environment variables

### Backend: Render

1. Connect your GitHub repo at [render.com](https://render.com)
2. Create **Web Service** → select `backend/` folder
3. Set environment variables from `.env.example`
4. Build command: `npm install && npx prisma generate && npx prisma migrate deploy && node prisma/seed.js`
5. Start command: `npm start`
6. The `render.yaml` in `backend/` can automate this

### Frontend: Vercel

1. Import repo at [vercel.com](https://vercel.com)
2. Set **Root Directory** to `frontend`
3. Add environment variables:
   - `VITE_API_URL` = your Render backend URL (e.g. `https://fitfuel-api.onrender.com`)
   - `VITE_RAZORPAY_KEY_ID` = your Razorpay key
4. Deploy — Vercel handles the SPA routing via `vercel.json`

### CORS Update

After deploying frontend, update `FRONTEND_URL` in Render to your Vercel URL:
```
FRONTEND_URL=https://fitfuel.vercel.app
```

---

## 📦 Database Backup

```bash
# Using pg_dump (requires PostgreSQL client tools)
pg_dump "your_database_url" --format=custom --file=fitfuel_backup_$(date +%Y%m%d).dump

# Restore
pg_restore --dbname="your_database_url" fitfuel_backup.dump
```

Neon also provides automatic backups in the dashboard.

---

## 🔐 Security Checklist

- [x] Passwords hashed with bcrypt (cost factor 12)
- [x] JWT authentication with expiry
- [x] Role-based access control (CUSTOMER / ADMIN)
- [x] Rate limiting on all routes (200 req/15min), stricter on auth (20/15min)
- [x] Helmet security headers
- [x] CORS restricted to configured frontend URL
- [x] SQL injection protection via Prisma
- [x] Input validation via express-validator
- [x] Razorpay signature verification on backend
- [x] Raw webhook body parsing to prevent signature bypass
- [x] Server-side price recalculation (never trusting frontend prices)
- [x] Admin-only API routes protected with requireAdmin middleware
- [x] `.env` excluded from git

---

## 📡 API Reference

### Auth
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | ❌ | Register new customer |
| POST | `/api/auth/login` | ❌ | Login and get JWT |
| GET | `/api/auth/me` | ✅ | Get current user |
| PUT | `/api/auth/profile` | ✅ | Update profile |
| PUT | `/api/auth/change-password` | ✅ | Change password |
| POST | `/api/auth/logout` | ✅ | Logout |

### Foods
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/foods` | ❌ | List foods (with filters) |
| GET | `/api/foods/:id` | ❌ | Get food detail |
| POST | `/api/foods` | 👑 Admin | Create food |
| PUT | `/api/foods/:id` | 👑 Admin | Update food |
| DELETE | `/api/foods/:id` | 👑 Admin | Archive food |

### Orders
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/orders` | ✅ | Place order |
| GET | `/api/orders/my-orders` | ✅ | Customer order history |
| GET | `/api/orders/:id` | ✅ | Order detail |
| GET | `/api/orders/addresses` | ✅ | Saved addresses |
| POST | `/api/orders/addresses` | ✅ | Save address |

### Payments
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/payments/create-order` | ✅ | Create Razorpay order |
| POST | `/api/payments/verify` | ✅ | Verify payment signature |
| POST | `/api/payments/webhook` | ❌ | Razorpay webhook handler |

### Admin
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/admin/dashboard` | 👑 | Dashboard stats |
| GET | `/api/admin/orders` | 👑 | All orders |
| PATCH | `/api/admin/orders/:id/status` | 👑 | Update order status |
| GET | `/api/admin/customers` | 👑 | All customers |
| GET | `/api/admin/reports` | 👑 | Sales reports |
| GET | `/api/admin/settings` | 👑 | App settings |
| PUT | `/api/admin/settings` | 👑 | Update settings |

---

## 🛠️ Development Commands

```bash
# Backend
cd backend
npm run dev            # Start dev server with nodemon
npm run db:studio      # Open Prisma Studio (visual DB editor)
npm run db:seed        # Re-seed sample data
npm run db:reset       # Reset DB and re-migrate (DESTRUCTIVE!)

# Frontend
cd frontend
npm run dev            # Start dev server on :5173
npm run build          # Production build to dist/
npm run preview        # Preview production build
```

---

## 🌱 Pre-loaded Sample Foods

| Food | Category | Veg | Price | Protein |
|------|----------|-----|-------|---------|
| Grilled Chicken Bowl | Non-Veg | ❌ | ₹299 | 45g |
| Paneer Protein Bowl | Vegetarian | ✅ | ₹269 | 28g |
| Egg White Omelette | High Protein | ✅ | ₹199 | 32g |
| Oats Banana Bowl | Healthy Snacks | ✅ | ₹179 | 12g |
| Peanut Butter Smoothie | Protein Drinks | ✅ | ₹229 | 35g |
| Sprouts Salad | Weight Loss | ✅ | ₹149 | 10g |
| Boiled Egg Meal Pack | High Protein | ❌ | ₹219 | 36g |
| Tofu Protein Bowl | Vegetarian | ✅ | ₹249 | 26g |
| Greek Yogurt Bowl | Healthy Snacks | ✅ | ₹189 | 18g |
| Brown Rice Chicken Meal | Muscle Gain | ❌ | ₹329 | 48g |
| Protein Sandwich | High Protein | ❌ | ₹189 | 28g |
| Fruit and Nut Bowl | Healthy Snacks | ✅ | ₹199 | 8g |

> ⚠️ Nutrition values are **estimates** based on stated serving sizes. Verify against actual recipes before publishing.

---

## 🤝 External Service Setup

### Cloudinary (Image Uploads)
1. Sign up at [cloudinary.com](https://cloudinary.com)
2. Go to Dashboard → copy Cloud name, API Key, API Secret
3. Add to `.env`

### Razorpay (Payments)
1. Sign up at [razorpay.com](https://razorpay.com)
2. Settings → API Keys → Generate Test Key
3. For webhooks: Razorpay Dashboard → Webhooks → Add endpoint: `https://your-backend.onrender.com/api/payments/webhook`
4. Enable: `payment.captured`, `payment.failed`
5. Copy webhook secret

### Nodemailer / Gmail
1. Enable 2FA on your Google account
2. Go to myaccount.google.com → Security → App Passwords
3. Create app password for "Mail"
4. Use it as `SMTP_PASS` (not your regular password)

---

## 📄 License

MIT — Feel free to use this for your fitness business!

---

**Built with 💚 for the fitness community. FitFuel — Eat Clean. Train Hard. Build Your Strength.**
