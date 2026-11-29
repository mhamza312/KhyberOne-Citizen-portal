'use strict';
const bcrypt = require('bcryptjs');
const { query, runMigrations } = require('./db');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  full_name     VARCHAR(100) NOT NULL,
  role          VARCHAR(20)  NOT NULL DEFAULT 'citizen' CHECK (role IN ('citizen','admin')),
  is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
`;

async function migrate() {
  await runMigrations(SCHEMA);
  console.log('[auth] schema ready');
}

async function seedAdmin() {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  if (!email || !password) {
    console.log('[auth] ADMIN_EMAIL / ADMIN_PASSWORD not set, skipping admin seed');
    return;
  }
  const hash = await bcrypt.hash(password, 10);
  const r = await query(
    `INSERT INTO users (email, password_hash, full_name, role)
     VALUES ($1, $2, 'System Administrator', 'admin')
     ON CONFLICT (email) DO NOTHING RETURNING id`,
    [email, hash]
  );
  if (r.rows.length) console.log(`[auth] seeded admin account ${email}`);
}

module.exports = { migrate, seedAdmin };
