// =====================================================================
//  ui.js  —  Construye el embed y los botones a partir del estado
// =====================================================================

const {
  EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle,
} = require('discord.js');
const { ROLES, DPS_SUBTYPES, EMBED_COLOR } = require('./config');
const db = require('./db');

// Busca el emoji de un rol / subtipo para mostrarlo bonito.
function roleEmoji(role) {
  return (ROLES.find(r => r.value === role) || {}).emoji || '•';
}
function roleLabel(role) {
  return (ROLES.find(r => r.value === role) || {}).label || role;
}
function subLabel(sub) {
  const s = DPS_SUBTYPES.find(d => d.value === sub);
  return s ? s.label : sub;
}

// Convierte un miembro en una línea de texto para el embed.
function memberLine(m) {
  let text = `${roleEmoji(m.role)} ${roleLabel(m.role)}`;
  if (m.role === 'dps' && m.sub_role) text += ` (${subLabel(m.sub_role)})`;
  return `${text} — <@${m.user_id}>`;
}

// Etiqueta de estado para el título.
function statusTag(status) {
  switch (status) {
    case 'closed':    return '✅ Grupo completo';
    case 'expired':   return '⌛ Expiró';
    case 'cancelled': return '❌ Cancelado';
    default:          return null;
  }
}

// ---- EMBED ----------------------------------------------------------
function buildEmbed(post) {
  const core = db.getCore(post.message_id);
  const fill = db.getFill(post.message_id);

  const tag = statusTag(post.status);
  const title = `🗡️ LFG — ${post.activity}${tag ? `  ·  ${tag}` : ''}`;

  // <t:UNIX:F> = fecha/hora completa (en la zona horaria de cada quien)
  // <t:UNIX:R> = cuenta regresiva que se actualiza sola ("en 31 minutos")
  const when = post.mode === 'now'
    ? `**Empieza:** ahora  ·  creado <t:${post.created_at}:R>`
    : `**Empieza:** <t:${post.start_at}:F>  (<t:${post.start_at}:R>)`;

  const coreText = core.length
    ? core.map(memberLine).join('\n')
    : '_Nadie todavía_';
  const fillText = fill.length
    ? fill.map(memberLine).join('\n')
    : '_Nadie todavía_';

  const embed = new EmbedBuilder()
    .setColor(EMBED_COLOR)
    .setTitle(title)
    .setDescription(when)
    .addFields(
      { name: `Core (${core.length}/${post.size})`, value: coreText },
      { name: `Fill / Suplentes (${fill.length})`, value: fillText },
    )
    .setFooter({ text: 'Join = entrar · Fill = suplente · Leave = salir · Cancel = cerrar (creador)' });

  if (post.note) embed.addFields({ name: '📝 Nota', value: post.note });

  return embed;
}

// ---- BOTONES --------------------------------------------------------
// El id del mensaje se guarda dentro del customId para que un solo
// handler sirva a infinitos grupos a la vez.
function buildButtons(post, disabled = false) {
  const id = post.message_id;
  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`join:${id}`).setLabel('Join').setStyle(ButtonStyle.Success).setDisabled(disabled),
    new ButtonBuilder().setCustomId(`fill:${id}`).setLabel('Fill').setStyle(ButtonStyle.Secondary).setDisabled(disabled),
    new ButtonBuilder().setCustomId(`leave:${id}`).setLabel('Leave').setStyle(ButtonStyle.Danger).setDisabled(disabled),
    new ButtonBuilder().setCustomId(`cancel:${id}`).setLabel('Cancel').setStyle(ButtonStyle.Secondary).setDisabled(disabled),
  );
  return [row];
}

// Vuelve a dibujar el mensaje público con el estado actual de la BD.
async function refreshPublicMessage(client, post) {
  try {
    const channel = await client.channels.fetch(post.channel_id);
    const message = await channel.messages.fetch(post.message_id);
    const closed = post.status !== 'open';
    await message.edit({
      embeds: [buildEmbed(post)],
      components: buildButtons(post, closed),
    });
    return message;
  } catch (err) {
    // Si el mensaje fue borrado, no pasa nada grave.
    console.warn(`No se pudo refrescar el mensaje ${post.message_id}:`, err.message);
    return null;
  }
}

module.exports = { buildEmbed, buildButtons, refreshPublicMessage };
