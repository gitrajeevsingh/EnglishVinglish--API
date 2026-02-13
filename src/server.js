require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const connectDB = require('./config/database');
const authRoutes = require('./routes/authRoutes');
const vocabularyRoutes = require('./routes/vocabularyRoutes');
const idiomsRoutes = require('./routes/idiomsRoutes');
const userRoutes = require('./routes/userRoutes');
const errorHandler = require('./middleware/errorMiddleware');
const helmet = require('helmet');
const { generalLimiter, authLimiter } = require('./middleware/rateLimiter');
const listEndpoints = require('express-list-endpoints'); // Import module
const dictionaryRoutes = require('./routes/dictionaryRoutes');
const socialAuthRoutes = require('./routes/socialAuthRoutes');
const passport = require('./config/passportConfig');
const notificationRoutes = require('./routes/notificationRoutes'); // Added missing import

const app = express();
const PORT = process.env.PORT || 5000;

// CORS Middleware (MOVED ABOVE helmet)
const corsOptions = {
    origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
    credentials: true,
    optionSuccessStatus:200,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'], // Explicitly list allowed headers
};

app.use(cors(corsOptions));

// Explicitly Handle Preflight Requests
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', req.headers.origin || '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', req.headers['access-control-request-headers'] || '*');
    res.header('Access-Control-Allow-Credentials', 'true');
    if (req.method === 'OPTIONS') {
        return res.sendStatus(200);
    }
    next();
});

// Security Middleware (Moved After CORS)
app.use(helmet());
app.use(generalLimiter); // Apply general rate limiting to all routes

// Middleware
app.use(express.json());

// Connect to Database
connectDB();

// Verify route imports
// console.log('Route Imports:', {
//   authRoutes: !!authRoutes,
//   vocabularyRoutes: !!vocabularyRoutes,
//   idiomsRoutes: !!idiomsRoutes,
//   userRoutes: !!userRoutes,
//   notificationRoutes: !!notificationRoutes
// });

// Enhanced route debugging middleware
app.use((req, res, next) => {
  console.log('Detailed Request Logging:', {
    method: req.method,
    path: req.path,
    baseUrl: req.baseUrl,
    originalUrl: req.originalUrl,
    headers: {
      authorization: req.headers.authorization ? 'Present' : 'Missing',
      contentType: req.headers['content-type']
    },
    query: req.query,
    body: req.body
  });
  next();
});

// Detailed route registration logging
app.use((req, res, next) => {
  console.log('Incoming Request:', {
    method: req.method,
    path: req.path,
    headers: req.headers,
    query: req.query
  });
  next();
});

// Routes with specific rate limiting
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/auth', socialAuthRoutes);

app.use('/api/vocabulary', vocabularyRoutes);
app.use('/api/idioms', idiomsRoutes);
app.use('/api/dictionary', dictionaryRoutes);
app.use('/api/user', userRoutes);

// CRITICAL: Verify notification routes registration
console.log('Notification Routes Registration:', {
  routesObject: !!notificationRoutes,
  routePath: '/api/notifications'
});
app.use('/api/notifications', notificationRoutes);

// Explicit route logging
console.log('Registered Express Routes:', {
  authRoutes: `/api/auth (${!!authRoutes})`,
  vocabularyRoutes: `/api/vocabulary (${!!vocabularyRoutes})`,
  idiomsRoutes: `/api/idioms (${!!idiomsRoutes})`,
  dictionaryRoutes: `/api/dictionary (${!!dictionaryRoutes})`,
  userRoutes: `/api/user (${!!userRoutes})`,
  notificationRoutes: `/api/notifications (${!!notificationRoutes})`
});

// Global Error Handler (after all routes)
app.use(errorHandler);

// Not Found Handler
app.use((req, res, next) => {
    res.status(404).json({ message: 'Route not found!!!' });
});

// Log all registered routes
console.log('Registered Routes:');
listEndpoints(app).forEach(endpoint => {
  console.log(`${endpoint.methods.join(', ')} ${endpoint.path}`);
});

// Start Server
const server = app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});

// Graceful Shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM signal received: closing HTTP server');
    server.close(() => {
        console.log('HTTP server closed');
        mongoose.connection.close(false, () => {
            console.log('MongoDB connection closed');
            process.exit(0);
        });
    });
});
