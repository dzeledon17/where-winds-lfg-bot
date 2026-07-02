// =====================================================================
//  config.js  —  EDITA AQUÍ para personalizar el bot
// ---------------------------------------------------------------------
//  Este es el único archivo que necesitas tocar para cambiar los roles,
//  los tipos de DPS, los emojis o los tiempos de expiración.
// =====================================================================

module.exports = {
  // ---- ROLES PRINCIPALES ----------------------------------------------
  // El "value" es lo que se guarda en la base de datos (no lo cambies sin
  // razón). El "label" y el "emoji" son lo que ve la gente.
  ROLES: [
    { value: 'tank',   label: 'Tank',   emoji: '🛡️' },
    { value: 'healer', label: 'Healer', emoji: '💚' },
    { value: 'dps',    label: 'DPS',    emoji: '⚔️' },
  ],

  // ---- SUBTIPOS DE DPS ------------------------------------------------
  // Cuando alguien elige DPS, se le pide además uno de estos.
  // 👉 AJUSTA esta lista a los arquetipos reales de Where Winds Meet.
  //    (Estos son genéricos para que arranques; cámbialos cuando quieras.)
  DPS_SUBTYPES: [
    { value: 'melee',  label: 'Melee / Cuerpo a cuerpo', emoji: '🗡️' },
    { value: 'ranged', label: 'Ranged / A distancia',    emoji: '🏹' },
    { value: 'magic',  label: 'Elemental / Mágico',      emoji: '✨' },
    { value: 'burst',  label: 'Burst / AoE',             emoji: '💥' },
  ],

  // ---- TAMAÑOS DE GRUPO POR DEFECTO -----------------------------------
  // El comando /lfg deja elegir cualquier número, pero estos son los
  // valores por defecto y mínimo/máximo permitidos.
  DEFAULT_SIZE: 5,
  MIN_SIZE: 2,
  MAX_SIZE: 25,

  // ---- TIEMPOS DE EXPIRACIÓN (en minutos) -----------------------------
  FILL_DEADLINE_MIN: 20,   // a los 20 min: completar con fills si se puede
  HARD_DEADLINE_MIN: 30,   // a los 30 min: avisar a todos y expirar

  // ---- SWEEPER --------------------------------------------------------
  // Cada cuántos segundos el bot revisa los grupos abiertos.
  SWEEP_INTERVAL_SEC: 30,

  // Color de los embeds (en decimal). Este es un morado tipo "Vengeance".
  EMBED_COLOR: 0x8b5cf6,
};
