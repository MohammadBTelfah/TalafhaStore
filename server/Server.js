require('dotenv').config();

// Fail fast on missing required config
for (const k of ['MONGO_URI', 'JWT_SECRET', 'SESSION_SECRET']) {
  if (!process.env[k]) { console.error(`❌ Missing required env var: ${k}`); process.exit(1); }
}
const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const passport = require('passport');
require('./middleware/googleAuth'); // ✅ Google OAuth

const userRoutes = require('./Routes/userRoutes');
const productRoutes = require('./Routes/productRoutes');
const categoryRoutes = require('./Routes/categoryRoutes');
const CartRoutes = require('./Routes/CartRoutes');
const OrderRoutes = require('./Routes/orderRoutes');
const contactRoutes = require('./Routes/ContactRoutes');
const adminStatsRoutes = require('./Routes/adminStatsRoutes');

const path = require('path');
const fs = require('fs');
const cors = require('cors');
const helmet = require('helmet');
const { apiLimiter, mongoSanitize } = require('./middleware/security');

const app = express();
const PORT = process.env.PORT || 5002;
const isProd = process.env.NODE_ENV === 'production';

// ✅ لو عندك بروكسي (Nginx/Render) خلّي الإكسبريس يثق بالهيدر
app.set('trust proxy', 1);
app.disable('x-powered-by');

// ✅ Security headers (CSP, HSTS, X-Frame-Options, X-Content-Type-Options, ...)
app.use(helmet({
  // API serves JSON + images consumed cross-origin by the SPA; allow that.
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  // HSTS only makes sense over HTTPS (prod).
  hsts: isProd ? undefined : false,
}));

// ✅ CORS — exact allowlist only. The old /\.vercel\.app$/ wildcard let ANY
// attacker-controlled *.vercel.app site make credentialed requests.
const allowedOrigins = [
  'http://localhost:3000',
  'https://talafha-store.vercel.app',
  process.env.FRONTEND_URL,
].filter(Boolean);
// This project's own Vercel deployment URLs only (scoped to the team slug)
const vercelProjectOrigin = /^https:\/\/qandeel-[a-z0-9]+-mohammedtelfahs-projects\.vercel\.app$/;

app.use(cors({
  origin(origin, cb) {
    // allow same-origin / server-to-server / curl (no Origin header)
    if (!origin || allowedOrigins.includes(origin) || vercelProjectOrigin.test(origin)) return cb(null, true);
    return cb(new Error('Not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization']
}));

// ✅ Session (لـ passport) — hardened cookie
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge: 24 * 60 * 60 * 1000,
  },
}));

app.use(passport.initialize());
app.use(passport.session());

// ✅ Middleware — body parsers with size limits (DoS guard) + NoSQL sanitizer
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(mongoSanitize);

// Lightweight wake-up / uptime check (no DB, not rate limited)
app.get('/api/health', (req, res) => res.json({ ok: true }));

// ✅ Global rate limiter for the whole API
app.use('/api', apiLimiter);

// ✅ تجهيز مجلد الرفع بمسار مطلق + إنشاؤه إن لم يكن موجود
const UPLOADS_DIR = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// ✅ خدمة ملفات الصور الستاتيكية من /uploads عبر المسار المطلق
app.use('/uploads', express.static(UPLOADS_DIR, {
  index: false,
  etag: true,
  maxAge: '1d', // غيّر المدة حسب حاجتك
}));

// ✅ Routes
app.use('/api/users', userRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/cart', CartRoutes);
app.use('/api/orders', OrderRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/admin/stats', adminStatsRoutes);

// ✅ 404 for unknown routes
app.use((req, res) => res.status(404).json({ message: 'Not found' }));

// ✅ Central error handler — never leak stack traces / internals to clients
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err && err.message === 'Not allowed by CORS') {
    return res.status(403).json({ message: 'Origin not allowed' });
  }
  console.error('Unhandled error:', err);
  res.status(err.status || 500).json({ message: 'Internal server error' });
});

// ✅ MongoDB
mongoose.connect(process.env.MONGO_URI).then(() => {
  console.log('✅ Connected to MongoDB');
}).catch(err => {
  console.error('❌ MongoDB connection error:', err.message);
});

// ✅ Server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
