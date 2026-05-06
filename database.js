const path = require('path');
const fs = require('fs');

const isGlitch = !!process.env.PROJECT_DIR;
const useTurso = !!process.env.TURSO_DATABASE_URL;

const DATA_DIR = isGlitch
    ? path.join(process.env.PROJECT_DIR, '.data')
    : path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'chengdu.db');

let db = null;
let client = null;

if (useTurso) {
    const { createClient } = require('@libsql/client');
    const authToken = process.env.TURSO_AUTH_TOKEN;
    client = createClient({
        url: process.env.TURSO_DATABASE_URL,
        authToken: authToken || undefined
    });
} else {
    if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const Database = require('better-sqlite3');
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
}

function rowsToObjects(columns, rows) {
    return rows.map(row => {
        const obj = {};
        columns.forEach((col, i) => { obj[col] = row[i]; });
        return obj;
    });
}

function initTable() {
    const sql = `
        CREATE TABLE IF NOT EXISTS attractions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            description TEXT,
            image_url TEXT,
            category TEXT NOT NULL,
            rating REAL DEFAULT 0,
            location TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `;
    if (useTurso) {
        client.execute(sql);
    } else {
        db.exec(sql);
    }
}

function getAllAttractions(category = null) {
    if (category && category !== 'all') {
        if (useTurso) {
            const res = client.execute({
                sql: 'SELECT * FROM attractions WHERE category = ? ORDER BY rating DESC',
                args: [category]
            });
            return rowsToObjects(res.columns, res.rows);
        }
        const stmt = db.prepare('SELECT * FROM attractions WHERE category = ? ORDER BY rating DESC');
        return stmt.all(category);
    }
    if (useTurso) {
        const res = client.execute('SELECT * FROM attractions ORDER BY rating DESC');
        return rowsToObjects(res.columns, res.rows);
    }
    const stmt = db.prepare('SELECT * FROM attractions ORDER BY rating DESC');
    return stmt.all();
}

function getAttractionById(id) {
    if (useTurso) {
        const res = client.execute({
            sql: 'SELECT * FROM attractions WHERE id = ?',
            args: [id]
        });
        const rows = rowsToObjects(res.columns, res.rows);
        return rows[0] || null;
    }
    const stmt = db.prepare('SELECT * FROM attractions WHERE id = ?');
    return stmt.get(id);
}

function createAttraction(data) {
    const sql = `
        INSERT INTO attractions (name, description, image_url, category, rating, location)
        VALUES (?, ?, ?, ?, ?, ?)
    `;
    const args = [
        data.name,
        data.description || '',
        data.image_url || '',
        data.category,
        data.rating || 0,
        data.location || ''
    ];
    if (useTurso) {
        const res = client.execute({ sql, args });
        const id = res.lastInsertRowid;
        return { id, ...data };
    }
    const stmt = db.prepare(sql);
    const result = stmt.run(...args);
    return { id: result.lastInsertRowid, ...data };
}

function updateAttraction(id, data) {
    const sql = `
        UPDATE attractions
        SET name = ?, description = ?, image_url = ?, category = ?, rating = ?, location = ?
        WHERE id = ?
    `;
    const args = [
        data.name,
        data.description || '',
        data.image_url || '',
        data.category,
        data.rating || 0,
        data.location || '',
        id
    ];
    if (useTurso) {
        const res = client.execute({ sql, args });
        return res.rowsAffected > 0;
    }
    const stmt = db.prepare(sql);
    const result = stmt.run(...args);
    return result.changes > 0;
}

function deleteAttraction(id) {
    if (useTurso) {
        const res = client.execute({
            sql: 'DELETE FROM attractions WHERE id = ?',
            args: [id]
        });
        return res.rowsAffected > 0;
    }
    const stmt = db.prepare('DELETE FROM attractions WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
}

function tableExists() {
    if (useTurso) {
        const res = client.execute(
            "SELECT name FROM sqlite_master WHERE type='table' AND name='attractions'"
        );
        return res.rows.length > 0;
    }
    const result = db.prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='attractions'"
    ).get();
    return !!result;
}

function isTableEmpty() {
    if (useTurso) {
        const res = client.execute('SELECT COUNT(*) as count FROM attractions');
        return res.rows[0][0] === 0;
    }
    const result = db.prepare('SELECT COUNT(*) as count FROM attractions').get();
    return result.count === 0;
}

function checkDatabase() {
    if (!tableExists()) {
        return { ok: false, message: '数据库表不存在，请先运行 npm run init' };
    }
    if (isTableEmpty()) {
        return { ok: false, message: '数据库为空，请先运行 npm run init' };
    }
    return { ok: true };
}

module.exports = {
    db,
    client,
    useTurso,
    isGlitch,
    initTable,
    getAllAttractions,
    getAttractionById,
    createAttraction,
    updateAttraction,
    deleteAttraction,
    tableExists,
    isTableEmpty,
    checkDatabase
};
