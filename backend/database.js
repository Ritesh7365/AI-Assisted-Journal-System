const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'journal.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database', err.message);
  } else {
    console.log('Connected to the SQLite database.');
    db.serialize(() => {
      db.run(`CREATE TABLE IF NOT EXISTS journals (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        userId TEXT NOT NULL,
        ambience TEXT,
        text TEXT NOT NULL,
        emotion TEXT,
        summary TEXT,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
      )`);

      db.run(`CREATE TABLE IF NOT EXISTS journal_keywords (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        journalId INTEGER NOT NULL,
        keyword TEXT NOT NULL,
        FOREIGN KEY(journalId) REFERENCES journals(id) ON DELETE CASCADE
      )`);
    });
  }
});

module.exports = db;
