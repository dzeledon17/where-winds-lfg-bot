<<<<<<< HEAD
# Where Winds Meet — Bot LFG

Bot de Discord para crear listas de "Looking For Group" (LFG) en Where Winds Meet cooperativo.

- Comando `/lfg` para crear una lista de grupo.
- Botones **Join / Fill / Leave / Cancel**.
- Elección de rol (**Tank / Healer / DPS**) y, si es DPS, el subtipo.
- Dos listas: **Core** (titulares) y **Fill** (suplentes).
- Horas **dinámicas**: cada persona ve la hora en su propia zona horaria.
- Opción de empezar **ahora** o **en X minutos** (programado).
- Reglas automáticas de cierre y expiración (20 y 30 minutos).

> ⚠️ Este bot **solo publica y edita mensajes**. Nunca crea canales de voz,
> roles ni ninguna otra estructura del servidor.

---

## 1. Requisitos

- [Node.js](https://nodejs.org) versión 18 o superior (usa la LTS).
- Una cuenta de Discord con permisos de administrador en tu servidor.
- (Para desplegar) una cuenta de [Railway](https://railway.com) y una de [GitHub](https://github.com).

Comprueba que tienes Node:

```bash
node --version
```

---

## 2. Crear la aplicación y el bot en Discord

1. Entra al [Discord Developer Portal](https://discord.com/developers/applications) → **New Application**.
2. En **General Information** copia el **Application ID** → será tu `CLIENT_ID`.
3. Ve a **Bot** → **Reset Token** → copia el token → será tu `DISCORD_TOKEN`.
   (Guárdalo bien, no se vuelve a mostrar.)
4. Invita el bot a tu servidor con esta URL (reemplaza `TU_CLIENT_ID`):

   ```
   https://discord.com/oauth2/authorize?client_id=TU_CLIENT_ID&scope=bot%20applications.commands&permissions=84992
   ```

   Ese número de permisos da **solo**: ver canales, enviar mensajes, insertar
   embeds y leer historial. No incluye gestión de canales ni de roles.

---

## 3. Configurar el proyecto (en tu compu, con VSCode)

```bash
# 1. Instala las dependencias
npm install

# 2. Crea tu archivo de secretos a partir del ejemplo
cp .env.example .env      # en Windows: copy .env.example .env
```

Abre `.env` y rellena `DISCORD_TOKEN`, `CLIENT_ID` y `GUILD_ID`.
Para el `GUILD_ID`: en Discord activa **Ajustes → Avanzado → Modo desarrollador**,
luego clic derecho a tu servidor → **Copiar ID del servidor**.

```bash
# 3. Registra el comando /lfg
npm run deploy

# 4. Enciende el bot
npm start
```

Si todo va bien verás `🤖 Conectado como ...` en la consola. Prueba `/lfg`
en tu servidor.

---

## 4. Subir a GitHub

```bash
git init
git add .
git commit -m "Primer commit del bot LFG"
# crea un repo vacío en github.com y luego:
git remote add origin https://github.com/TU_USUARIO/where-winds-lfg-bot.git
git branch -M main
git push -u origin main
```

El `.env` **no** se sube (está en `.gitignore`). Eso es correcto y seguro.

---

## 5. Desplegar en Railway

1. Entra a [railway.com](https://railway.com) → **New Project** → **Deploy from GitHub repo** → elige este repo.
2. Railway detecta Node y despliega solo. En **Variables**, añade:
   - `DISCORD_TOKEN`
   - `CLIENT_ID`
   - `GUILD_ID` (opcional)
   - `DB_PATH` = `/data/lfg.db`
3. **Volumen persistente (importante):** en el servicio → **Volumes** →
   crea uno montado en `/data`. Así la base de datos NO se borra cuando
   Railway hace redeploy.
4. Registra el comando una vez desde tu compu (`npm run deploy`) **o** ejecuta
   el deploy con el mismo token/CLIENT_ID; solo hace falta una vez.

El bot quedará encendido 24/7.

---

## 6. Traspasar el bot a otra persona

Dos cosas viajan por separado:

**El código** → ya está en GitHub. La otra persona lo clona:
```bash
git clone https://github.com/TU_USUARIO/where-winds-lfg-bot.git
```

**El hosting (Railway)** → en el proyecto de Railway, menú del proyecto →
**Transfer Ownership**. La otra persona recibe un correo y tiene 24 h para
aceptar; a partir de ahí ella paga los recursos. También conviene pasarle el
token del bot (o que ella genere uno nuevo con *Reset Token* y sea añadida
como desarrolladora de la aplicación de Discord).

---

## 7. Personalizar

Casi todo lo ajustable está en **`src/config.js`**:
- Roles y sus emojis.
- Subtipos de DPS (cámbialos a los arquetipos reales de Where Winds Meet).
- Tamaños por defecto y máximos.
- Minutos para las reglas de expiración (20 y 30 por defecto).

Después de cambiar cosas, si tocaste la definición del comando corre de nuevo
`npm run deploy`.

---

## Estructura del proyecto

```
where-winds-lfg-bot/
├─ src/
│  ├─ index.js         # enciende el bot y conecta los eventos
│  ├─ config.js        # ⭐ personalización (roles, DPS, tiempos)
│  ├─ db.js            # base de datos SQLite
│  ├─ ui.js            # construye el embed y los botones
│  ├─ lfg.js           # el comando /lfg
│  ├─ interactions.js  # botones y menús (join/fill/leave/cancel + roles)
│  └─ scheduler.js     # reglas de expiración y avisos
├─ deploy-commands.js  # registra /lfg en Discord
├─ .env.example        # plantilla de secretos
├─ Dockerfile          # opcional, para portabilidad
└─ package.json
```
=======
# where-winds-lfg-bot
>>>>>>> 584ea5de81337c8d3c8777b079f4142f559b0b72
