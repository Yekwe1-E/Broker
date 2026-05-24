const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
require('dotenv').config();

const app = express();

// DB pool (used for health checks)
const db = require('./config/db');

// Security headers
app.use(helmet());

// Basic CORS (restrict in production via FRONTEND_URL env)
const allowedOrigin = process.env.FRONTEND_URL || '*';
app.use(cors({ origin: allowedOrigin === '*' ? undefined : allowedOrigin }));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Optional static serving of frontend when SERVE_STATIC=true
if (process.env.SERVE_STATIC === 'true') {
    app.use(express.static(path.join(__dirname, '..', 'frontend')));
}

// Global rate limiter (lightweight)
const globalLimiter = rateLimit({ windowMs: 60 * 1000, max: 300 }); // 300 requests per minute
app.use(globalLimiter);

// Basic route
app.get('/', (req, res) => {
    res.json({ message: "Welcome to Investment Platform API." });
});

// Health check endpoint (useful for deployment probes) - placed early to ensure it's always reachable
app.get('/api/health', async (req, res) => {
    try {
        // simple lightweight DB ping
        await db.execute('SELECT 1');
        res.json({ status: 'ok' });
    } catch (err) {
        console.error('Health check failed:', err.message || err);
        res.status(500).json({ status: 'error', error: err.message || String(err) });
    }
});

// Using Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/user', require('./routes/userRoutes'));
app.use('/api/investment', require('./routes/investmentRoutes'));
app.use('/api/transaction', require('./routes/transactionRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/ai-chat', require('./routes/aiRoutes'));

// Health check endpoint (useful for deployment probes)
app.get('/api/health', async (req, res) => {
    try {
        // simple lightweight DB ping
        await db.execute('SELECT 1');
        res.json({ status: 'ok' });
    } catch (err) {
        console.error('Health check failed:', err.message || err);
        res.status(500).json({ status: 'error', error: err.message || String(err) });
    }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}.`);
});

// Process-level handlers to surface uncaught errors in logs for orchestrators
process.on('unhandledRejection', (reason, p) => {
    console.error('Unhandled Rejection at:', p, 'reason:', reason);
});

process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception thrown:', err);
    // It's safer to crash on uncaught exceptions in production so the process manager can restart the app
    process.exit(1);
});
