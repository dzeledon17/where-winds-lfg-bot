// =====================================================================
//  db.js  —  Capa de base de datos (SQLite vía better-sqlite3)
// ---------------------------------------------------------------------
//  Toda la información de los grupos vive en un solo archivo: lfg.db
//  Si algún día cambias de base de datos, solo tocas este archivo.
// =====================================================================

const Database = require('better-sqlite3');
const path = require('path');

// La ruta del archivo se puede sobrescribir con la variable de entorno
// DB_PATH. En Railway apuntaremos esto a un volumen persistente para que
// los datos NO se borren al hacer redeploy.
const DB_FILE = process.env.DB_PATH || path.join(__dirname, '..', 'lfg.db');

const db = new Database(DB_FILE);
db.pragma('journal_mode = WAL'); // mejor para escrituras concurrentes

// ---- Esquema --------------------------------------------------------
db.exec(`
  CREATE TABLE IF NOT EXISTS posts (
    message_id  TEXT PRIMARY KEY,
    channel_id  TEXT NOT NULL,
    guild_id    TEXT NOT NULL,
    creator_id  TEXT NOT NULL,
    activity    TEXT NOT NULL,
    size        INTEGER NOT NULL,
    mode        TEXT NOT NULL,          -- 'now' | 'scheduled'
    start_at    INTEGER NOT NULL,       -- unix (segundos)
    created_at  INTEGER NOT NULL,       -- unix (segundos)
    status      TEXT NOT NULL DEFAULT 'open',   -- open | closed | expired | cancelled
    note        TEXT
  );

  CREATE TABLE IF NOT EXISTS members (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    message_id  TEXT NOT NULL,
    user_id     TEXT NOT NULL,
    role        TEXT NOT NULL,          -- tank | healer | dps
    sub_role    TEXT,                   -- solo para dps
    list        TEXT NOT NULL,          -- 'core' | 'fill'
    joined_at   INTEGER NOT NULL,
    UNIQUE(message_id, user_id)
  );
`);

// ---- Consultas sobre posts -----------------------------------------
const stmts = {
  insertPost: db.prepare(`
    INSERT INTO posts (message_id, channel_id, guild_id, creator_id,
                       activity, size, mode, start_at, created_at, status, note)
    VALUES (@message_id, @channel_id, @guild_id, @creator_id,
            @activity, @size, @mode, @start_at, @created_at, 'open', @note)
  `),
  getPost: db.prepare(`SELECT * FROM posts WHERE message_id = ?`),
  getOpenPosts: db.prepare(`SELECT * FROM posts WHERE status = 'open'`),
  setStatus: db.prepare(`UPDATE posts SET status = ? WHERE message_id = ?`),

  // ---- Consultas sobre miembros -------------------------------------
  getMembers: db.prepare(`SELECT * FROM members WHERE message_id = ? ORDER BY joined_at ASC`),
  getMember: db.prepare(`SELECT * FROM members WHERE message_id = ? AND user_id = ?`),
  addMember: db.prepare(`
    INSERT INTO members (message_id, user_id, role, sub_role, list, joined_at)
    VALUES (@message_id, @user_id, @role, @sub_role, @list, @joined_at)
  `),
  removeMember: db.prepare(`DELETE FROM members WHERE message_id = ? AND user_id = ?`),
  setMemberList: db.prepare(`UPDATE members SET list = ? WHERE message_id = ? AND user_id = ?`),
  deleteMembers: db.prepare(`DELETE FROM members WHERE message_id = ?`),
};

// ---- Funciones de ayuda (lo que usa el resto del bot) ---------------

function createPost(post) {
  stmts.insertPost.run(post);
}

function getPost(messageId) {
  return stmts.getPost.get(messageId);
}

function getOpenPosts() {
  return stmts.getOpenPosts.all();
}

function setPostStatus(messageId, status) {
  stmts.setStatus.run(status, messageId);
}

function getMembers(messageId) {
  return stmts.getMembers.all(messageId);
}

function getCore(messageId) {
  return getMembers(messageId).filter(m => m.list === 'core');
}

function getFill(messageId) {
  return getMembers(messageId).filter(m => m.list === 'fill');
}

// Une (o re-une) a un usuario. Devuelve la lista final ('core' o 'fill').
// Si el core ya está lleno y pidió core, cae automáticamente a fill.
function joinPost(post, userId, role, subRole, requestedList) {
  // Si ya estaba, lo quitamos para permitir cambiar de rol/lista.
  stmts.removeMember.run(post.message_id, userId);

  const coreCount = getCore(post.message_id).length;
  let list = requestedList;
  if (requestedList === 'core' && coreCount >= post.size) {
    list = 'fill'; // core lleno → va a fills
  }

  stmts.addMember.run({
    message_id: post.message_id,
    user_id: userId,
    role,
    sub_role: subRole || null,
    list,
    joined_at: Math.floor(Date.now() / 1000),
  });
  return list;
}

// Saca a un usuario y, si se liberó un cupo de core, sube al fill más
// antiguo. Devuelve true si el usuario estaba en el grupo.
function leavePost(post, userId) {
  const existing = stmts.getMember.get(post.message_id, userId);
  if (!existing) return false;
  stmts.removeMember.run(post.message_id, userId);
  promoteFillsIfNeeded(post);
  return true;
}

// Sube fills a core mientras haya cupo libre y fills esperando.
function promoteFillsIfNeeded(post) {
  let core = getCore(post.message_id);
  let fills = getFill(post.message_id);
  while (core.length < post.size && fills.length > 0) {
    const next = fills.shift();
    stmts.setMemberList.run('core', post.message_id, next.user_id);
    core.push(next);
  }
}

function clearMembers(messageId) {
  stmts.deleteMembers.run(messageId);
}

module.exports = {
  db,
  createPost,
  getPost,
  getOpenPosts,
  setPostStatus,
  getMembers,
  getCore,
  getFill,
  joinPost,
  leavePost,
  promoteFillsIfNeeded,
  clearMembers,
};
