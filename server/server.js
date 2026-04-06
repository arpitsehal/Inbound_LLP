const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;
const dbFile = path.resolve(__dirname, 'database.sqlite');

app.use(cors());
app.use(express.json());

// Init SQLite DB
const db = new sqlite3.Database(dbFile, (err) => {
  if (err) {
    console.error('Error opening database', err.message);
  } else {
    console.log('Connected to the SQLite database.');
    
    db.run(`CREATE TABLE IF NOT EXISTS Sessions (
        id TEXT PRIMARY KEY,
        status TEXT NOT NULL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS Answers (
        answerId TEXT PRIMARY KEY,
        sessionId TEXT NOT NULL,
        questionId TEXT NOT NULL,
        value TEXT NOT NULL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (sessionId) REFERENCES Sessions (id)
    )`);
  }
});

// Endpoint: Start new session
app.post('/api/sessions', (req, res) => {
  const { sessionId } = req.body;
  
  if (!sessionId) {
    return res.status(400).json({ error: 'Session ID is required.' });
  }

  const query = `INSERT INTO Sessions (id, status) VALUES (?, ?)`;
  db.run(query, [sessionId, 'IN_PROGRESS'], function (err) {
    if (err) {
      if (err.message.includes('UNIQUE constraint failed')) {
         // Session already exists, ignore
         return res.status(200).json({ message: 'Session already exists.', sessionId });
      }
      return res.status(500).json({ error: err.message });
    }
    res.status(201).json({ message: 'Session created successfully.', sessionId });
  });
});

// Endpoint: Save an answer
app.post('/api/answers', (req, res) => {
  const { answerId, sessionId, questionId, value } = req.body;

  if (!answerId || !sessionId || !questionId || value === undefined) {
    return res.status(400).json({ error: 'Missing required fields.' });
  }

  // Insert or Update in case of navigating back and changing answer
  // We can just simple UPSERT
  const query = `
    INSERT INTO Answers (answerId, sessionId, questionId, value)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(answerId) DO UPDATE SET value=excluded.value;
  `;

  db.run(query, [answerId, sessionId, questionId, value.toString()], function(err) {
    if (err) {
       console.error(err);
       return res.status(500).json({ error: err.message });
    }
    res.status(200).json({ message: 'Answer saved.', answerId });
  });
});

// Endpoint: Mark session as COMPLETED
app.put('/api/sessions/:id', (req, res) => {
  const { id } = req.params;
  
  const query = `UPDATE Sessions SET status = 'COMPLETED' WHERE id = ?`;
  db.run(query, [id], function(err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Session not found.' });
    }
    res.status(200).json({ message: 'Session marked as COMPLETED.' });
  });
});

// Start server
app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
});
