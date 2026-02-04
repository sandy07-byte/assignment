const express = require('express');
const router = express.Router();
const db = require('../database');
const { createNoteLimiter } = require('../middleware/rateLimiter');

// Helper function to trim input strings
const trimInput = (value) => {
    if (typeof value !== 'string') return value;
    return value.trim();
};

// Helper function to validate if string is empty or only whitespace
const isEmptyString = (value) => {
    return !value || trimInput(value) === '';
};

// Helper function to promisify db operations
const dbRun = (query, params) => {
    return new Promise((resolve, reject) => {
        db.run(query, params, function (err) {
            if (err) reject(err);
            else resolve({ lastID: this.lastID, changes: this.changes });
        });
    });
};

const dbGet = (query, params) => {
    return new Promise((resolve, reject) => {
        db.get(query, params, (err, row) => {
            if (err) reject(err);
            else resolve(row);
        });
    });
};

const dbAll = (query, params) => {
    return new Promise((resolve, reject) => {
        db.all(query, params, (err, rows) => {
            if (err) reject(err);
            else resolve(rows);
        });
    });
};

// 1. CREATE NOTE
// POST /notes
// Rate limited: max 5 requests per minute per IP
router.post('/', createNoteLimiter, async (req, res) => {
    try {
        const { title, content } = req.body;

        // Validate required fields
        if (!title || !content) {
            return res.status(400).json({
                error: 'Both title and content are required'
            });
        }

        // Trim inputs
        const trimmedTitle = trimInput(title);
        const trimmedContent = trimInput(content);

        // Reject empty strings (only spaces)
        if (isEmptyString(trimmedTitle)) {
            return res.status(400).json({
                error: 'Title cannot be empty or contain only spaces'
            });
        }

        if (isEmptyString(trimmedContent)) {
            return res.status(400).json({
                error: 'Content cannot be empty or contain only spaces'
            });
        }

        // Insert note into database
        const result = await dbRun(
            'INSERT INTO notes (title, content) VALUES (?, ?)',
            [trimmedTitle, trimmedContent]
        );

        // Get the created note
        const createdNote = await dbGet('SELECT * FROM notes WHERE id = ?', [result.lastID]);

        res.status(201).json({
            message: 'Note created successfully',
            note: createdNote
        });

    } catch (error) {
        console.error('Error creating note:', error);
        res.status(500).json({
            error: 'Internal server error'
        });
    }
});

// 2. GET ALL NOTES
// GET /notes
// Sort by most recently updated first
router.get('/', async (req, res) => {
    try {
        const notes = await dbAll(
            'SELECT * FROM notes ORDER BY updated_at DESC',
            []
        );

        res.status(200).json({
            count: notes.length,
            notes: notes
        });

    } catch (error) {
        console.error('Error fetching notes:', error);
        res.status(500).json({
            error: 'Internal server error'
        });
    }
});

// 4. SEARCH NOTES
// GET /notes/search?q=meeting
// Must be defined before /:id route to avoid conflict
router.get('/search', async (req, res) => {
    try {
        const query = req.query.q;

        // Validate query parameter
        if (!query || isEmptyString(query)) {
            return res.status(400).json({
                error: 'Search query parameter "q" is required and cannot be empty'
            });
        }

        const trimmedQuery = trimInput(query);
        const searchPattern = `%${trimmedQuery}%`;

        // Case-insensitive search in both title and content
        // Using LIKE with % for partial matching
        const results = await dbAll(
            `SELECT * FROM notes 
       WHERE LOWER(title) LIKE LOWER(?) 
          OR LOWER(content) LIKE LOWER(?)
       ORDER BY updated_at DESC`,
            [searchPattern, searchPattern]
        );

        res.status(200).json({
            query: trimmedQuery,
            count: results.length,
            notes: results
        });

    } catch (error) {
        console.error('Error searching notes:', error);
        res.status(500).json({
            error: 'Internal server error'
        });
    }
});

// 2.5. GET SINGLE NOTE
// GET /notes/:id
// Retrieve a specific note by ID
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        // Validate ID is a number
        if (!Number.isInteger(Number(id))) {
            return res.status(400).json({
                error: 'Invalid note ID. Must be a number'
            });
        }

        // Get the note
        const note = await dbGet('SELECT * FROM notes WHERE id = ?', [id]);

        if (!note) {
            return res.status(404).json({
                error: 'Note not found'
            });
        }

        res.status(200).json({
            message: 'Note retrieved successfully',
            note: note
        });

    } catch (error) {
        console.error('Error retrieving note:', error);
        res.status(500).json({
            error: 'Internal server error'
        });
    }
});

// 3. UPDATE NOTE
// PUT /notes/:id
// Partial updates allowed
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { title, content } = req.body;

        // Check if note exists
        const existingNote = await dbGet('SELECT * FROM notes WHERE id = ?', [id]);

        if (!existingNote) {
            return res.status(404).json({
                error: 'Note not found'
            });
        }

        // Validate that at least one field is provided
        if (title === undefined && content === undefined) {
            return res.status(400).json({
                error: 'At least one field (title or content) must be provided'
            });
        }

        // Prepare update values
        let newTitle = existingNote.title;
        let newContent = existingNote.content;

        // Validate and update title if provided
        if (title !== undefined) {
            const trimmedTitle = trimInput(title);
            if (isEmptyString(trimmedTitle)) {
                return res.status(400).json({
                    error: 'Title cannot be empty or contain only spaces'
                });
            }
            newTitle = trimmedTitle;
        }

        // Validate and update content if provided
        if (content !== undefined) {
            const trimmedContent = trimInput(content);
            if (isEmptyString(trimmedContent)) {
                return res.status(400).json({
                    error: 'Content cannot be empty or contain only spaces'
                });
            }
            newContent = trimmedContent;
        }

        // Check if anything actually changed
        if (newTitle === existingNote.title && newContent === existingNote.content) {
            return res.status(200).json({
                message: 'No changes detected. Note remains unchanged.',
                note: existingNote
            });
        }

        // Update the note with new timestamp
        await dbRun(
            `UPDATE notes 
       SET title = ?, 
           content = ?, 
           updated_at = CURRENT_TIMESTAMP 
       WHERE id = ?`,
            [newTitle, newContent, id]
        );

        // Get the updated note
        const updatedNote = await dbGet('SELECT * FROM notes WHERE id = ?', [id]);

        res.status(200).json({
            message: 'Note updated successfully',
            note: updatedNote
        });

    } catch (error) {
        console.error('Error updating note:', error);
        res.status(500).json({
            error: 'Internal server error'
        });
    }
});

module.exports = router;
