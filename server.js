const express = require('express');
const notesRouter = require('./routes/notes');

// Initialize Express app
const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());

// Root endpoint
app.get('/', (req, res) => {
    res.json({
        message: 'Welcome to Notes API',
        version: '1.0.0',
        endpoints: {
            'GET /': 'API information',
            'POST /notes': 'Create a new note (rate limited: 5/min)',
            'GET /notes': 'Get all notes',
            'PUT /notes/:id': 'Update a note',
            'GET /notes/search?q=query': 'Search notes'
        }
    });
});

// Mount notes routes
app.use('/notes', notesRouter);

// 404 handler for unknown routes
app.use((req, res) => {
    res.status(404).json({
        error: 'Route not found'
    });
});

// Global error handler
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);
    res.status(500).json({
        error: 'Internal server error'
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`✅ Server is running on http://localhost:${PORT}`);
    console.log(`📝 Notes API ready to use`);
});

module.exports = app;
