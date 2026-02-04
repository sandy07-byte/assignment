# Notes API

A minimal REST API for managing notes built with Node.js, Express.js, and SQLite.

## Features

- ✅ Create notes with title and content
- ✅ Get all notes (sorted by most recently updated)
- ✅ Update notes (partial updates supported)
- ✅ Search notes by title or content
- ✅ Rate limiting on note creation (5 requests/minute)
- ✅ Input validation and trimming
- ✅ Proper error handling

## Installation

1. Install dependencies:
```bash
npm install
```

2. Start the server:
```bash
npm start
```

The server will run on `http://localhost:3000`

## API Endpoints

### 1. Get API Info
```
GET /
```

### 2. Create Note (Rate Limited: 5/minute)
```
POST /notes
Content-Type: application/json

{
  "title": "Meeting Notes",
  "content": "Discussed hiring plan and deadlines"
}
```

### 3. Get All Notes
```
GET /notes
```
Returns notes sorted by `updated_at DESC`

### 4. Update Note
```
PUT /notes/:id
Content-Type: application/json

{
  "title": "Updated Title",
  "content": "Updated Content"
}
```
Partial updates allowed (can update only title or only content)

### 5. Search Notes
```
GET /notes/search?q=meeting
```
Case-insensitive search in both title and content

## Project Structure

```
├── server.js                   # Main entry point
├── database.js                 # SQLite database setup
├── routes/
│   └── notes.js               # Notes routes
├── middleware/
│   └── rateLimiter.js         # Rate limiting middleware
├── package.json
└── .gitignore
```

## Validation Rules

- Title and content are required
- Empty strings or strings with only spaces are rejected
- Search query cannot be empty
- Proper HTTP status codes (201, 400, 404, 429, 500)

## Technologies

- **Node.js**: Runtime environment
- **Express.js**: Web framework
- **better-sqlite3**: SQLite database driver
- **express-rate-limit**: Rate limiting middleware
