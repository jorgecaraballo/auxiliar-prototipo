# auxiliar-prototipo

Servidor base en **Node.js puro** (sin frameworks) para Raspberry Pi.

## Características

- Servidor HTTP con router artesanal
- Socket.IO para comunicación en tiempo real (chat incluido)
- Servidor de archivos estáticos (`public/`)
- Sistema de templates HTML (`templates/`)
- Notificaciones de escritorio vía `notify-send`
- Control de GPIO (pines LED/luz)
- Variables de entorno vía `.env`
- Logs de desarrollo con `debug`

## Estructura

```
├── index.js              — punto de entrada
├── lib/
│   ├── server.js         — router principal + Socket.IO
│   ├── handlers.js       — handlers por ruta (estilo REST artesanal)
│   ├── helpers.js        — utilidades (templates, assets)
│   ├── config.js         — configuración (puerto, entorno)
│   ├── logs.js           — utilidades de logging
│   └── servidores.js     — información de servidores
├── public/               — assets estáticos (JS, CSS, imágenes)
├── templates/            — HTML servido desde el servidor
│   ├── _header.html
│   ├── _footer.html
│   └── index.html
└── .env                  — variables de entorno (no versionado)
```

## Convenciones del código

- **Sin frameworks** en backend (Node.js puro)
- **Callbacks** (no Promises ni async/await)
- Módulos al estilo `var modulo = {}; modulo.metodo = function() {}; module.exports = modulo;`
- `debug` en lugar de `console.log` para logs de desarrollo

## Instalación

```bash
git clone https://github.com/TU_USUARIO/auxiliar-prototipo.git
cd auxiliar-prototipo
npm install
cp .env.example .env   # editar con tus valores
node index.js
```

## Variables de entorno (`.env`)

```
NODE_ENV=staging
HTTP_PORT=3000
```

## Rutas disponibles

| Ruta | Descripción |
|------|-------------|
| `GET /` | Página principal |
| `GET /ping` | Health check |
| `GET /notificacion?mensaje=...` | Notificación de escritorio |
| `GET /luz?bombillo=16&comando=encender` | Control GPIO |
| `GET /subir?dbname=...` | Restaurar BD MySQL |
| `GET /bajar?dbname=...` | Volcar BD MySQL |
| `POST /api/chat` | Limpiar chat |
| `GET /api/notificar-websocket?mensaje=...` | Notificación vía WebSocket (solo localhost) |

## Partiendo de este base

1. Clonar este repositorio
2. Añadir templates en `templates/`
3. Añadir rutas en `server.router` (en `lib/server.js`)
4. Añadir handlers en `lib/handlers.js`
5. Añadir assets en `public/`
