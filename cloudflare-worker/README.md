# Proxy de Video en Cloudflare Workers

Este Worker reemplaza `/api/video-stream` de Vercel para que todo el tráfico de video (`.mp4`, `.m3u8`, `.ts`) pase por Cloudflare en lugar de consumir el límite de **Fast Origin Transfer (10 GB)** en Vercel.

## Pasos para desplegarlo (gratis)

1. Abre una terminal dentro de esta carpeta:
   ```bash
   cd cloudflare-worker
   ```
2. Inicia sesión en Cloudflare:
   ```bash
   npx wrangler login
   ```
3. Despliega el Worker:
   ```bash
   npx wrangler deploy
   ```
4. Copia la URL que te devuelva Wrangler (por ejemplo: `https://zyttro-video-proxy.tu-usuario.workers.dev`).
5. En tu proyecto de Vercel (`Settings -> Environment Variables`), agrega:
   - **Name:** `VIDEO_PROXY_URL`
   - **Value:** `https://zyttro-video-proxy.tu-usuario.workers.dev`
   *(sin barra `/` al final)*

Con esa variable configurada, `vimeos.js` y `tyanime.js` enviarán los streams al Worker de Cloudflare automáticamente; si no está configurada (por ejemplo en local con `npm start`), seguirán usando `/api/video-stream`.
