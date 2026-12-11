CREATE TABLE admin_users (
  username TEXT PRIMARY KEY NOT NULL,
  pw_salt TEXT NOT NULL,
  pw_hash TEXT NOT NULL,
  pw_iter INTEGER NOT NULL,
  must_change INTEGER NOT NULL DEFAULT 1,
  session_key TEXT NOT NULL,
  failed_count INTEGER NOT NULL DEFAULT 0,
  locked_until INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL DEFAULT 0
) WITHOUT ROWID;

-- Default login admin / root (PBKDF2-SHA256, 50000 iterations). Must be changed at first login.
INSERT INTO admin_users(username, pw_salt, pw_hash, pw_iter, must_change, session_key)
VALUES (
  'admin',
  '6661bc1e5d3a4b7c9e0f1a2b3c4d5e6f',
  '41bb8f4eafc0bb94c66e19d2c4fbbc4006fb030be5b44f2916f8512207faccdb',
  50000,
  1,
  lower(hex(randomblob(32)))
);
