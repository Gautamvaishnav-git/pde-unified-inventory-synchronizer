import dotenv from 'dotenv';
import { Database, open } from 'sqlite';
import sqlite3 from 'sqlite3';

dotenv.config();

let db: Database | null = null;

const DB_PATH = process.env.DB_PATH || './inventory.sqlite';

// ORM can be used here to prevent sql injection, but we are using raw SQL for simplicity
export const getDb = async (): Promise<Database> => {
  if (db) return db;

  db = await open({
    filename: DB_PATH,
    driver: sqlite3.Database
  });

  await db.exec(`
    CREATE TABLE IF NOT EXISTS inventory (
      product_id TEXT PRIMARY KEY,
      quantity INTEGER NOT NULL,
      updated_at TEXT,
      last_source TEXT
    );
  `);

  console.log('[Database] Connected and initialized.');
  return db;
};
