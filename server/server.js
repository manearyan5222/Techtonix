const express = require('express');
const cors = require('cors');
require('dotenv').config();

const postsRouter = require('./routes/posts');
const aiRouter = require('./routes/ai');
const interactionsRouter = require('./routes/interactions');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Routes
app.use('/api/posts', postsRouter);
app.use('/api/posts', interactionsRouter);
app.use('/api/ai', aiRouter);

// Health Check Endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'Techtonix Express Backend',
    timestamp: new Date().toISOString()
  });
});

// Root fallback
app.get('/', (req, res) => {
  res.send('Techtonix Express Backend Server Running');
});

// Start Server
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`🚀 Techtonix Express server running on port ${PORT}`);
  });
}

module.exports = app;
