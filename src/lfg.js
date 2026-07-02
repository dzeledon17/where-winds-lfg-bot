// =====================================================================
//  lfg.js  —  El comando /lfg (definición + qué hace al ejecutarse)
// =====================================================================

const { SlashCommandBuilder } = require('discord.js');
const { DEFAULT_SIZE, MIN_SIZE, MAX_SIZE } = require('./config');
const db = require('./db');
const { buildEmbed, buildButtons } = require('./ui');

// ---- Definición del comando (esto es lo que se registra en Discord) --
const data = new SlashCommandBuilder()
  .setName('lfg')
  .setDescription('Crea una lista para buscar grupo en Where Winds Meet')
  .addStringOption(o =>
    o.setName('actividad')
      .setDescription('Modo de juego / actividad (ej: Mazmorra, Jefe, Evento)')
      .setRequired(true))
  .addIntegerOption(o =>
    o.setName('tamano')
      .setDescription(`Cuántos jugadores en el core (por defecto ${DEFAULT_SIZE})`)
      .setMinValue(MIN_SIZE)
      .setMaxValue(MAX_SIZE))
  .addIntegerOption(o =>
    o.setName('en')
      .setDescription('Empieza en cuántos minutos (0 = ahora mismo)')
      .setMinValue(0)
      .setMaxValue(1440))
  .addStringOption(o =>
    o.setName('nota')
      .setDescription('Nota opcional (ej: "reset EU, habrá otro a las 7pm")'));

// ---- Qué pasa cuando alguien escribe /lfg ---------------------------
async function execute(interaction) {
  const activity = interaction.options.getString('actividad');
  const size = interaction.options.getInteger('tamano') ?? DEFAULT_SIZE;
  const inMinutes = interaction.options.getInteger('en') ?? 0;
  const note = interaction.options.getString('nota');

  const now = Math.floor(Date.now() / 1000);
  const startAt = now + inMinutes * 60;
  const mode = inMinutes === 0 ? 'now' : 'scheduled';

  // Objeto temporal para dibujar el embed antes de tener el message_id.
  const draft = {
    message_id: 'draft', activity, size, mode,
    start_at: startAt, created_at: now, status: 'open', note,
  };

  // 1) Publicamos el mensaje...
  await interaction.reply({
    embeds: [buildEmbed(draft)],
    components: buildButtons(draft),
  });
  // 2) ...y recuperamos el mensaje ya publicado para conocer su ID.
  const message = await interaction.fetchReply();

  // 3) Guardamos el grupo en la base de datos con el ID real.
  db.createPost({
    message_id: message.id,
    channel_id: message.channelId,
    guild_id: interaction.guildId,
    creator_id: interaction.user.id,
    activity, size, mode,
    start_at: startAt,
    created_at: now,
    note: note || null,
  });

  // 4) Reescribimos el mensaje con los botones que ya llevan el ID real.
  const post = db.getPost(message.id);
  await message.edit({ embeds: [buildEmbed(post)], components: buildButtons(post) });
}

module.exports = { data, execute };
