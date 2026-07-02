// =====================================================================
//  deploy-commands.js  —  Registra el comando /lfg en Discord
// ---------------------------------------------------------------------
//  Se corre UNA vez (o cada vez que cambies la definición del comando):
//      npm run deploy
//
//  - Si defines GUILD_ID en el .env  → el comando aparece al instante
//    en ese servidor (ideal para desarrollo/pruebas).
//  - Si NO defines GUILD_ID          → se registra global (puede tardar
//    hasta ~1 hora en aparecer en todos lados).
// =====================================================================

require('dotenv').config();
const { REST, Routes } = require('discord.js');
const lfg = require('./src/lfg');

const token = process.env.DISCORD_TOKEN;
const clientId = process.env.CLIENT_ID;
const guildId = process.env.GUILD_ID; // opcional

if (!token || !clientId) {
  console.error('❌ Faltan DISCORD_TOKEN o CLIENT_ID en el .env');
  process.exit(1);
}

const commands = [lfg.data.toJSON()];
const rest = new REST({ version: '10' }).setToken(token);

(async () => {
  try {
    if (guildId) {
      await rest.put(Routes.applicationGuildCommands(clientId, guildId), { body: commands });
      console.log(`✅ Comando /lfg registrado en el servidor ${guildId} (aparece al instante).`);
    } else {
      await rest.put(Routes.applicationCommands(clientId), { body: commands });
      console.log('✅ Comando /lfg registrado globalmente (puede tardar hasta 1 hora).');
    }
  } catch (err) {
    console.error('Error registrando comandos:', err);
  }
})();
