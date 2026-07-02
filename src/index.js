// =====================================================================
//  index.js  —  Punto de entrada. Enciende el bot y conecta todo.
// =====================================================================

require('dotenv').config();
const { Client, GatewayIntentBits, Events } = require('discord.js');

const lfg = require('./lfg');
const { handleButton, handleSelect } = require('./interactions');
const { startScheduler } = require('./scheduler');

// El bot solo necesita el intent 'Guilds': recibe interacciones y manda
// mensajes. NO pide permisos para crear canales, roles ni mover gente.
const client = new Client({ intents: [GatewayIntentBits.Guilds] });

// ---- Cuando el bot ya está conectado --------------------------------
client.once(Events.ClientReady, (c) => {
  console.log(`🤖 Conectado como ${c.user.tag}`);
  startScheduler(client); // arranca el revisor de expiraciones
});

// ---- Toda interacción entra por aquí --------------------------------
client.on(Events.InteractionCreate, async (interaction) => {
  try {
    if (interaction.isChatInputCommand() && interaction.commandName === 'lfg') {
      return await lfg.execute(interaction);
    }
    if (interaction.isButton()) {
      return await handleButton(interaction);
    }
    if (interaction.isStringSelectMenu()) {
      return await handleSelect(interaction);
    }
  } catch (err) {
    console.error('Error en interacción:', err);
    // Intentamos avisar al usuario sin romper nada.
    if (interaction.isRepliable() && !interaction.replied && !interaction.deferred) {
      interaction.reply({ content: 'Ups, algo salió mal. Intenta de nuevo.', ephemeral: true })
        .catch(() => {});
    }
  }
});

// ---- Encender ------------------------------------------------------
const token = process.env.DISCORD_TOKEN;
if (!token) {
  console.error('❌ Falta DISCORD_TOKEN. Revisa tu archivo .env o las variables de Railway.');
  process.exit(1);
}
client.login(token);
