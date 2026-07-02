// =====================================================================
//  scheduler.js  —  Reglas de expiración y avisos
// ---------------------------------------------------------------------
//  Un "sweeper" revisa cada X segundos todos los grupos abiertos y
//  aplica las reglas de tiempo. Como lee la base de datos en cada vuelta,
//  funciona aunque el bot se haya reiniciado en medio.
// =====================================================================

const db = require('./db');
const { refreshPublicMessage } = require('./ui');
const { FILL_DEADLINE_MIN, HARD_DEADLINE_MIN, SWEEP_INTERVAL_SEC } = require('./config');

// Manda un ping a todos los miembros del grupo con un texto.
async function pingMembers(client, post, text) {
  try {
    const members = db.getMembers(post.message_id);
    const channel = await client.channels.fetch(post.channel_id);
    const mentions = [...new Set(members.map(m => m.user_id))]
      .map(id => `<@${id}>`).join(' ');
    await channel.send({
      content: `${text}\n${mentions}`.trim(),
      reply: { messageReference: post.message_id, failIfNotExists: false },
      allowedMentions: { users: [...new Set(members.map(m => m.user_id))] },
    });
  } catch (err) {
    console.warn(`No se pudo pingear en ${post.message_id}:`, err.message);
  }
}

// Cierra un grupo (completo) y avisa.
async function closeGroup(client, post, text) {
  db.setPostStatus(post.message_id, 'closed');
  const fresh = db.getPost(post.message_id);
  await refreshPublicMessage(client, fresh);
  await pingMembers(client, fresh, text);
}

// Completa el grupo subiendo fills a core, luego lo cierra.
async function completeWithFills(client, post) {
  db.promoteFillsIfNeeded(post);
  await closeGroup(client, post,
    '✅ **El core no se llenó, pero se completó con suplentes. ¡A jugar!**');
}

// Expira el grupo (no se completó) y anima a reintentar.
async function expireGroup(client, post) {
  db.setPostStatus(post.message_id, 'expired');
  const fresh = db.getPost(post.message_id);
  await refreshPublicMessage(client, fresh);
  await pingMembers(client, fresh,
    '⌛ **No se completó el grupo a tiempo.** Vuelvan a intentar con `/lfg` cuando quieran.');
}

// Se llama justo después de cada Join: si un grupo "now" se llenó,
// se cierra al instante (sin esperar al sweeper).
async function checkInstantClose(client, post) {
  const fresh = db.getPost(post.message_id);
  if (!fresh || fresh.status !== 'open') return;
  const core = db.getCore(fresh.message_id).length;
  if (fresh.mode === 'now' && core >= fresh.size) {
    await closeGroup(client, fresh, '✅ **¡Grupo completo! Nos vemos adentro.**');
  }
}

// El corazón del sistema: evalúa un grupo según su edad y su modo.
async function evaluatePost(client, post) {
  const now = Math.floor(Date.now() / 1000);
  const core = db.getCore(post.message_id).length;
  const fill = db.getFill(post.message_id).length;
  const size = post.size;
  const ageMin = (now - post.created_at) / 60;

  if (post.mode === 'scheduled') {
    if (now >= post.start_at) {
      if (core >= size) {
        await closeGroup(client, post, '✅ **¡Hora de empezar y el core está lleno!**');
      } else if (core + fill >= size) {
        await completeWithFills(client, post);
      } else {
        await expireGroup(client, post);
      }
    }
    return;
  }

  // modo 'now'
  if (core >= size) {
    await closeGroup(client, post, '✅ **¡Grupo completo! Nos vemos adentro.**');
  } else if (ageMin >= HARD_DEADLINE_MIN && core + fill < size) {
    await expireGroup(client, post);
  } else if (ageMin >= FILL_DEADLINE_MIN && core + fill >= size) {
    await completeWithFills(client, post);
  }
}

// Revisa TODOS los grupos abiertos.
async function sweep(client) {
  const open = db.getOpenPosts();
  for (const post of open) {
    try {
      await evaluatePost(client, post);
    } catch (err) {
      console.error(`Error evaluando ${post.message_id}:`, err.message);
    }
  }
}

// Arranca el sweeper. Se llama una vez cuando el bot está listo.
function startScheduler(client) {
  // Primer barrido de inmediato (por si el bot estuvo caído en un deadline)
  sweep(client).catch(console.error);
  setInterval(() => sweep(client).catch(console.error), SWEEP_INTERVAL_SEC * 1000);
  console.log(`⏱️  Sweeper activo cada ${SWEEP_INTERVAL_SEC}s`);
}

module.exports = { startScheduler, checkInstantClose, pingMembers, closeGroup };
