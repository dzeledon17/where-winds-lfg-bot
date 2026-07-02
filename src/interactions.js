// =====================================================================
//  interactions.js  —  Botones y menús (Join / Fill / Leave / Cancel + roles)
// =====================================================================

const {
  ActionRowBuilder, StringSelectMenuBuilder, StringSelectMenuOptionBuilder,
  MessageFlags, PermissionFlagsBits,
} = require('discord.js');
const { ROLES, DPS_SUBTYPES } = require('./config');
const db = require('./db');
const { refreshPublicMessage } = require('./ui');
const { checkInstantClose, pingMembers } = require('./scheduler');

// Flag para respuestas privadas (solo las ve quien tocó el botón).
const EPHEMERAL = MessageFlags.Ephemeral;

// ---------------------------------------------------------------------
//  BOTONES
// ---------------------------------------------------------------------
async function handleButton(interaction) {
  // customId con forma  accion:messageId
  const [action, messageId] = interaction.customId.split(':');
  const post = db.getPost(messageId);

  if (!post) {
    return interaction.reply({ content: 'Este grupo ya no existe.', flags: EPHEMERAL });
  }

  switch (action) {
    case 'join': return showRoleSelect(interaction, messageId, 'core');
    case 'fill': return showRoleSelect(interaction, messageId, 'fill');
    case 'leave': return handleLeave(interaction, post);
    case 'cancel': return handleCancel(interaction, post);
    default: return;
  }
}

// Muestra (en privado) el menú de roles.
async function showRoleSelect(interaction, messageId, list) {
  const post = db.getPost(messageId);
  if (post.status !== 'open') {
    return interaction.reply({ content: 'Este grupo ya está cerrado.', flags: EPHEMERAL });
  }

  const menu = new StringSelectMenuBuilder()
    .setCustomId(`role:${messageId}:${list}`)
    .setPlaceholder('Elige tu rol')
    .addOptions(ROLES.map(r =>
      new StringSelectMenuOptionBuilder()
        .setLabel(r.label).setValue(r.value).setEmoji(r.emoji)));

  const texto = list === 'core'
    ? 'Vas a entrar al **core**. ¿Cuál es tu rol?'
    : 'Vas a entrar como **suplente (fill)**. ¿Cuál es tu rol?';

  return interaction.reply({
    content: texto,
    components: [new ActionRowBuilder().addComponents(menu)],
    flags: EPHEMERAL,
  });
}

async function handleLeave(interaction, post) {
  await interaction.deferReply({ flags: EPHEMERAL });
  const wasIn = db.leavePost(post, interaction.user.id);
  if (!wasIn) {
    return interaction.editReply('No estabas en este grupo.');
  }
  const fresh = db.getPost(post.message_id);
  await refreshPublicMessage(interaction.client, fresh);
  return interaction.editReply('Saliste del grupo. 👋');
}

async function handleCancel(interaction, post) {
  const esCreador = post.creator_id === interaction.user.id;
  const esAdmin = interaction.memberPermissions?.has(PermissionFlagsBits.ManageMessages);
  if (!esCreador && !esAdmin) {
    return interaction.reply({
      content: 'Solo quien creó el grupo (o un moderador) puede cancelarlo.',
      flags: EPHEMERAL,
    });
  }

  await interaction.deferReply({ flags: EPHEMERAL });
  db.setPostStatus(post.message_id, 'cancelled');
  const fresh = db.getPost(post.message_id);
  await refreshPublicMessage(interaction.client, fresh);
  await pingMembers(interaction.client, fresh, '❌ **El grupo fue cancelado por el creador.**');
  return interaction.editReply('Grupo cancelado. Se avisó a todos.');
}

// ---------------------------------------------------------------------
//  MENÚS DE SELECCIÓN (roles y subtipos de DPS)
// ---------------------------------------------------------------------
async function handleSelect(interaction) {
  // customId con forma  tipo:messageId:list
  const [kind, messageId, list] = interaction.customId.split(':');
  const post = db.getPost(messageId);

  if (!post || post.status !== 'open') {
    return interaction.update({ content: 'Este grupo ya está cerrado.', components: [] });
  }

  if (kind === 'role') {
    const role = interaction.values[0];
    // Si eligió DPS, pedimos el subtipo antes de finalizar.
    if (role === 'dps') {
      const menu = new StringSelectMenuBuilder()
        .setCustomId(`dps:${messageId}:${list}`)
        .setPlaceholder('¿Qué tipo de DPS?')
        .addOptions(DPS_SUBTYPES.map(d =>
          new StringSelectMenuOptionBuilder()
            .setLabel(d.label).setValue(d.value).setEmoji(d.emoji)));
      return interaction.update({
        content: 'Elegiste **DPS**. ¿De qué tipo?',
        components: [new ActionRowBuilder().addComponents(menu)],
      });
    }
    // Tank o Healer → finalizamos directo.
    return finalizeJoin(interaction, post, list, role, null);
  }

  if (kind === 'dps') {
    const subRole = interaction.values[0];
    return finalizeJoin(interaction, post, list, 'dps', subRole);
  }
}

// Registra al usuario y refresca el mensaje público.
async function finalizeJoin(interaction, post, list, role, subRole) {
  await interaction.deferUpdate();

  const finalList = db.joinPost(post, interaction.user.id, role, subRole, list);
  const fresh = db.getPost(post.message_id);
  await refreshPublicMessage(interaction.client, fresh);

  // Si un grupo "now" se llenó, se cierra al instante.
  await checkInstantClose(interaction.client, fresh);

  const dónde = finalList === 'core' ? 'el **core**' : 'la lista de **suplentes**';
  await interaction.editReply({
    content: `✅ Te uniste a ${dónde}.`,
    components: [],
  });
}

module.exports = { handleButton, handleSelect };
