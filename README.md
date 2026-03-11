# Hangman Multiplayer

Un juego de ahorcado en tiempo real con modo multijugador (turnos alternados) y modo solo. Construido con **Spring Boot + Kotlin** en el backend y **React + TypeScript** en el frontend, comunicación en tiempo real mediante **WebSockets (STOMP)**.

---

## Índice

1. [Características](#características)
2. [Stack tecnológico](#stack-tecnológico)
3. [Arquitectura](#arquitectura)
4. [Modos de juego](#modos-de-juego)
5. [Estructura del proyecto](#estructura-del-proyecto)
6. [Setup y ejecución](#setup-y-ejecución)
7. [Variables de entorno](#variables-de-entorno)
8. [API REST](#api-rest)
9. [Eventos WebSocket](#eventos-websocket)
10. [Esquema de base de datos](#esquema-de-base-de-datos)
11. [Reglas del juego](#reglas-del-juego)
12. [Decisiones de diseño](#decisiones-de-diseño)
13. [Seguridad](#seguridad)
14. [Notas de producción](#notas-de-producción)

---

## Características

- **Multijugador en tiempo real** — dos jugadores se conectan a una sala, adivinan en turnos alternados, y ven el progreso del rival en vivo vía WebSocket
- **Modo solo** — adivinar una palabra asignada por el sistema, sin rival
- **Dos variantes multijugador**:
  - **Banco (BANK)**: el sistema asigna una palabra random a cada jugador
  - **Personalizado (CUSTOM)**: cada jugador elige la palabra que debe adivinar el otro
- **Selector de categoría**: Tecnología, Animales, Países, Deportes, Ciencia (o aleatoria)
- **Recuperación de sesión**: si el jugador refresca la página durante una partida, el estado se restaura desde la base de datos
- **Teclado del rival**: visualización en tiempo real de todas las letras que intentó el oponente (verde = correcta, rojo = incorrecta)
- **Notificaciones toast**: alerta en tiempo real cuando el rival acierta o falla una letra
- **Autenticación JWT**: registro, login y todas las rutas protegidas
- **Estado 100% persistente**: todas las partidas y estados se guardan en PostgreSQL

---

## Stack tecnológico

### Backend
| Tecnología | Versión | Rol |
|---|---|---|
| Kotlin | 1.9.22 | Lenguaje principal |
| Spring Boot | 3.2.3 | Framework web + IoC |
| Spring Security | 6.x | Autenticación + autorización |
| Spring WebSocket + STOMP | — | Comunicación en tiempo real |
| Spring Data JPA + Hibernate | — | ORM y acceso a datos |
| Flyway | — | Migraciones de base de datos |
| PostgreSQL | 15 | Base de datos relacional |
| JJWT | 0.12.3 | Generación y validación de JWT |
| Java | 17 | JVM |

### Frontend
| Tecnología | Versión | Rol |
|---|---|---|
| React | 18.2 | UI declarativa |
| TypeScript | 5.2 | Tipado estático |
| Vite | 5.1 | Build tool + dev server |
| Tailwind CSS | 3.4 | Estilos utilitarios |
| Framer Motion | 11 | Animaciones fluidas |
| Zustand | 4.5 | Estado global sin boilerplate |
| React Router | 6.22 | Navegación SPA |
| Axios | 1.6 | HTTP client con interceptors |
| @stomp/stompjs + SockJS | 7.0 / 1.6 | Cliente WebSocket con fallback |

### Infraestructura
| Tecnología | Rol |
|---|---|
| Docker + Docker Compose | PostgreSQL en contenedor para desarrollo local |

---

## Arquitectura

```
React (Vite :5173)
    │
    ├── REST (HTTP/JSON)  ──►  Spring Boot (:8080)  ──►  PostgreSQL (:5432)
    └── WebSocket (STOMP) ──►  Spring Boot (:8080)
```

### Flujo de comunicación completo

```
Cliente A (bob)           Servidor Spring Boot          Cliente B (alice)
     │                           │                            │
     │── POST /api/rooms ───────►│                            │
     │◄─ RoomResponse ───────────│                            │
     │                           │                            │
     │                           │◄─ POST /api/rooms/join ────│
     │                           │── /topic/room/{code} ─────►│ PLAYER_JOINED
     │◄─ /topic/room/{code} ─────│                            │
     │                           │                            │
     │── WS /app/room.start ────►│                            │
     │◄─ /user/queue/game ───────│                            │ GAME_STARTED (palabras distintas)
     │                           │── /user/queue/game ───────►│
     │                           │                            │
     │── WS /app/game.guess ────►│                            │
     │◄─ /topic/session/N ───────│────────────────────────────►│ LETTER_RESULT (broadcast)
     │             ...           │            ...              │
     │◄─ /topic/session/N ───────│────────────────────────────►│ GAME_OVER (broadcast)
```

**Punto clave de privacidad**: `GAME_STARTED` se envía por canal privado (`/user/queue/game`) con `yourMaskedWord` distinto para cada jugador. Nadie puede ver la palabra del otro hasta que termina la partida.

---

## Modos de juego

### Modo Banco (BANK)
1. El host crea la sala y espera al rival
2. El rival se une con el código de 6 caracteres
3. El host elige categoría y hace click en "Iniciar partida"
4. El sistema asigna una palabra aleatoria a cada jugador
5. Los jugadores se turnan para adivinar letras
6. Gana el primero en completar su palabra (o empate si ambos llegan a 6 errores)

### Modo Personalizado (CUSTOM)
1. El host crea la sala en modo CUSTOM
2. El rival se une
3. Cada jugador elige en secreto la palabra que debe adivinar el otro
4. Cuando ambos enviaron su palabra, el juego arranca automáticamente
5. Misma mecánica de turnos que el modo Banco

### Modo Solo
1. El jugador elige una categoría (o aleatoria)
2. El sistema asigna una palabra
3. El jugador adivina sin rival — máximo 6 errores
4. Al terminar (ganar o perder) puede iniciar otra partida en la misma categoría

---

## Estructura del proyecto

```
hangman-multiplayer/
├── docker-compose.yml
├── .gitignore
├── README.md
│
├── backend/
│   ├── build.gradle.kts
│   └── src/main/
│       ├── kotlin/com/hangman/
│       │   ├── HangmanApplication.kt
│       │   ├── auth/
│       │   │   ├── AuthController.kt        # POST /api/auth/register, /login
│       │   │   ├── AuthService.kt
│       │   │   └── AuthDto.kt
│       │   ├── user/
│       │   │   ├── User.kt                  # Entidad JPA
│       │   │   └── UserRepository.kt
│       │   ├── room/
│       │   │   ├── Room.kt                  # Entidad JPA
│       │   │   ├── RoomController.kt        # GET/POST /api/rooms
│       │   │   ├── RoomService.kt
│       │   │   ├── RoomDto.kt
│       │   │   └── RoomRepository.kt
│       │   ├── game/
│       │   │   ├── GameSession.kt           # Entidad JPA — sesión de partida
│       │   │   ├── PlayerGameState.kt       # Entidad JPA — estado por jugador
│       │   │   ├── SoloGame.kt              # Entidad JPA — partida solo
│       │   │   ├── GameEngine.kt            # Lógica pura: processGuess, nextTurn, isGameOver
│       │   │   ├── GameService.kt           # Orquestador de partidas multijugador
│       │   │   ├── SoloGameService.kt       # Orquestador de partidas solo
│       │   │   ├── GameWebSocketController.kt  # @MessageMapping: guess, submitWord, start
│       │   │   ├── GameRestController.kt    # GET /api/sessions/{id}
│       │   │   ├── SoloGameController.kt    # POST/GET /api/solo
│       │   │   ├── WordService.kt           # Banco de palabras
│       │   │   └── GameDto.kt               # DTOs y payloads WebSocket
│       │   └── security/
│       │       ├── SecurityConfig.kt
│       │       ├── WebSocketConfig.kt
│       │       ├── JwtService.kt
│       │       ├── JwtAuthFilter.kt
│       │       ├── WebSocketAuthInterceptor.kt
│       │       └── GlobalExceptionHandler.kt
│       └── resources/
│           ├── application.yml
│           ├── words.json               # Banco de palabras por categoría
│           └── db/migration/
│               ├── V1__create_users.sql
│               ├── V2__create_rooms.sql
│               ├── V3__create_game_tables.sql
│               └── V4__create_solo_games.sql
│
└── frontend/
    ├── package.json
    ├── vite.config.ts
    ├── tailwind.config.js
    └── src/
        ├── App.tsx                      # Router principal + rutas protegidas
        ├── pages/
        │   ├── LoginPage.tsx
        │   ├── RegisterPage.tsx
        │   ├── LobbyPage.tsx            # Menú principal, 3 modos de juego
        │   ├── RoomPage.tsx             # Sala pre-partida
        │   ├── GamePage.tsx             # Partida multijugador en vivo
        │   └── SoloPage.tsx             # Partida modo solo
        ├── components/
        │   ├── game/
        │   │   ├── HangmanDrawing.tsx   # SVG del ahorcado — 7 estados (0-6 errores)
        │   │   ├── WordDisplay.tsx      # Letras/guiones con modo compacto para paneles estrechos
        │   │   └── Keyboard.tsx         # Teclado QWERTY — estados: disponible, correcto, incorrecto
        │   └── ui/
        │       ├── Button.tsx
        │       └── Input.tsx
        ├── services/
        │   ├── api.ts                   # Axios: authApi, roomApi, sessionApi, soloApi
        │   └── socket.ts                # Singleton STOMP: connect, subscribe, send, reconnect
        ├── store/
        │   ├── authStore.ts             # Zustand: token, user, login, logout (persistido en localStorage)
        │   └── gameStore.ts             # Zustand: estado completo de la partida activa
        └── types/
            └── index.ts                 # Interfaces TypeScript compartidas (frontend + contratos WS)
```

---

## Setup y ejecución

### Requisitos previos
- Java 17+
- Node.js 18+
- Docker + Docker Compose

### 1. Levantar la base de datos

```bash
docker-compose up -d
```

Inicia PostgreSQL en `localhost:5432`. Flyway aplica automáticamente las 4 migraciones SQL al arrancar el backend.

### 2. Iniciar el backend

```bash
cd backend
./gradlew bootRun
```

El servidor arranca en `http://localhost:8080`.

### 3. Iniciar el frontend

```bash
cd frontend
npm install
npm run dev
```

La app queda disponible en `http://localhost:5173`. El proxy de Vite redirige `/api` y `/ws` al backend.

### Probar multijugador en local

Para simular dos jugadores, abrí dos navegadores diferentes (ej. Chrome y Firefox) con cuentas distintas, o usá el modo incógnito para el segundo jugador.

---

## Variables de entorno

El backend acepta las siguientes variables de entorno. Los valores por defecto son válidos para desarrollo local:

| Variable | Default (dev) | Descripción |
|---|---|---|
| `DB_HOST` | `localhost` | Host de PostgreSQL |
| `DB_PORT` | `5432` | Puerto de PostgreSQL |
| `DB_NAME` | `hangman` | Nombre de la base de datos |
| `DB_USERNAME` | `hangman_user` | Usuario de PostgreSQL |
| `DB_PASSWORD` | `hangman_pass` | Contraseña de PostgreSQL |
| `JWT_SECRET` | *(valor dev)* | Clave para firmar JWT — **reemplazar en producción** |
| `JWT_EXPIRATION` | `86400000` | Duración del token en ms (24h) |

---

## API REST

### Autenticación

| Método | Endpoint | Body | Descripción |
|---|---|---|---|
| POST | `/api/auth/register` | `{username, email, password}` | Crear cuenta nueva |
| POST | `/api/auth/login` | `{username, password}` | Login — devuelve token JWT |

### Salas

| Método | Endpoint | Body | Auth | Descripción |
|---|---|---|---|---|
| POST | `/api/rooms` | `{mode: "BANK"\|"CUSTOM"}` | JWT | Crear sala |
| POST | `/api/rooms/join` | `{code: "XXXXXX"}` | JWT | Unirse por código de 6 chars |
| GET | `/api/rooms/{code}` | — | JWT | Estado actual de la sala |

### Sesiones

| Método | Endpoint | Auth | Descripción |
|---|---|---|---|
| GET | `/api/sessions/{sessionId}` | JWT | Restaurar estado completo de partida (tras refresco) |

### Modo Solo

| Método | Endpoint | Body | Auth | Descripción |
|---|---|---|---|---|
| POST | `/api/solo` | `{category?: string}` | JWT | Iniciar partida solo |
| POST | `/api/solo/{id}/guess` | `{letter: string}` | JWT | Adivinar una letra |
| GET | `/api/solo/{id}` | — | JWT | Estado actual de la partida solo |

---

## Eventos WebSocket

### Conexión

```
STOMP CONNECT  →  ws://localhost:8080/ws
Header: Authorization: Bearer <token>
```

### Canales de suscripción

| Canal | Tipo | Cuándo recibirlo |
|---|---|---|
| `/topic/room/{code}` | Broadcast | Jugador se une a la sala, palabra enviada en CUSTOM |
| `/user/queue/game` | Privado | `GAME_STARTED` con la palabra enmascarada propia |
| `/topic/session/{sessionId}` | Broadcast | `LETTER_RESULT`, `GAME_OVER` |

### Mensajes del cliente → servidor

| Destino STOMP | Payload | Descripción |
|---|---|---|
| `/app/room.start` | `{roomCode, category?}` | Host inicia partida en modo BANK |
| `/app/room.submitWord` | `{roomCode, word}` | Jugador envía palabra para el rival (CUSTOM) |
| `/app/game.guess` | `{sessionId, letter}` | Adivinar una letra |

### Payloads de eventos servidor → cliente

**`GAME_STARTED`** — canal privado `/user/queue/game`:
```json
{
  "type": "GAME_STARTED",
  "payload": {
    "sessionId": 1,
    "firstTurnUserId": 42,
    "yourMaskedWord": "_ _ _ _ _ _",
    "opponentMaskedWord": "_ _ _ _ _ _ _ _",
    "category": "DEPORTES"
  }
}
```

**`LETTER_RESULT`** — broadcast `/topic/session/{id}`:
```json
{
  "type": "LETTER_RESULT",
  "payload": {
    "userId": 42,
    "letter": "A",
    "correct": true,
    "maskedWord": "_ A _ _ _ _",
    "wrongGuesses": 0,
    "playerStatus": "PLAYING",
    "nextTurnUserId": 43,
    "result": "CORRECT"
  }
}
```
> `result` puede ser: `CORRECT`, `CORRECT_WIN`, `WRONG`, `WRONG_LOSE`, `ALREADY_GUESSED`

**`GAME_OVER`** — broadcast `/topic/session/{id}`:
```json
{
  "type": "GAME_OVER",
  "payload": {
    "winnerId": 42,
    "players": [
      { "userId": 42, "username": "bob",   "word": "FUTBOL",   "status": "WON",  "wrongGuesses": 1 },
      { "userId": 43, "username": "alice", "word": "NATACION", "status": "LOST", "wrongGuesses": 6 }
    ]
  }
}
```
> `winnerId` es `null` en caso de empate.

---

## Esquema de base de datos

```sql
-- Usuarios
users (
  id            BIGSERIAL PRIMARY KEY,
  username      VARCHAR(50)  UNIQUE NOT NULL,
  email         VARCHAR(100) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at    TIMESTAMP    NOT NULL DEFAULT NOW()
)

-- Salas de juego
rooms (
  id         BIGSERIAL PRIMARY KEY,
  code       VARCHAR(6)  UNIQUE NOT NULL,    -- ej: "K4Y6PU"
  mode       VARCHAR(20) NOT NULL,           -- BANK | CUSTOM
  status     VARCHAR(20) NOT NULL,           -- WAITING | SELECTING_WORDS | IN_PROGRESS | FINISHED
  host_id    BIGINT REFERENCES users(id),
  guest_id   BIGINT REFERENCES users(id),
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
)

-- Sesiones de partida multijugador
game_sessions (
  id                   BIGSERIAL PRIMARY KEY,
  room_id              BIGINT REFERENCES rooms(id),
  current_turn_user_id BIGINT REFERENCES users(id),
  winner_id            BIGINT REFERENCES users(id),
  status               VARCHAR(20) NOT NULL,    -- IN_PROGRESS | FINISHED
  created_at           TIMESTAMP NOT NULL DEFAULT NOW(),
  finished_at          TIMESTAMP
)

-- Estado de cada jugador dentro de una sesión
player_game_states (
  id              BIGSERIAL PRIMARY KEY,
  session_id      BIGINT REFERENCES game_sessions(id),
  user_id         BIGINT REFERENCES users(id),
  word            VARCHAR(50)  NOT NULL,
  guessed_letters VARCHAR(52)  NOT NULL DEFAULT '',
  wrong_guesses   INT          NOT NULL DEFAULT 0,
  status          VARCHAR(20)  NOT NULL DEFAULT 'PLAYING',   -- PLAYING | WON | LOST
  assigned_by_id  BIGINT REFERENCES users(id),   -- solo en modo CUSTOM
  created_at      TIMESTAMP NOT NULL DEFAULT NOW(),
  finished_at     TIMESTAMP
)

-- Partidas modo solo
solo_games (
  id              BIGSERIAL PRIMARY KEY,
  user_id         BIGINT REFERENCES users(id),
  word            VARCHAR(50)  NOT NULL,
  category        VARCHAR(50)  NOT NULL,
  guessed_letters VARCHAR(52)  NOT NULL DEFAULT '',
  wrong_guesses   INT          NOT NULL DEFAULT 0,
  status          VARCHAR(20)  NOT NULL DEFAULT 'IN_PROGRESS',  -- IN_PROGRESS | WON | LOST
  created_at      TIMESTAMP NOT NULL DEFAULT NOW(),
  finished_at     TIMESTAMP
)
```

---

## Reglas del juego

- Cada jugador tiene su **propia palabra** a adivinar — no se comparte con el rival
- Los jugadores se turnan: primero el host, luego el rival, y así sucesivamente
- En cada turno el jugador elige **una letra**
  - Si la letra está en la palabra → se revela, el turno pasa al rival
  - Si no está → suma un error, el turno pasa al rival
  - Si ya fue intentada → no pasa nada (sin penalización, sin cambio de turno)
- Al llegar a **6 errores** el jugador **pierde (`LOST`)** y ya no puede ingresar letras — pero el rival sigue jugando
- Al adivinar todas las letras el jugador **gana (`WON`)** y la partida termina inmediatamente
- Si ambos llegan a 6 errores sin adivinar → **empate**
- El turno permanece en el jugador activo si el rival ya terminó (WON o LOST)

---

## Decisiones de diseño

### Turnos alternados con palabras distintas
Cada jugador tiene su propia instancia `PlayerGameState` en la base de datos. El turno actual se persiste en `game_sessions.current_turn_user_id`, lo que permite recuperar el estado correcto tras un refresco. La lógica de `GameEngine.nextTurn()` salta automáticamente a jugadores que ya terminaron (no PLAYING).

### Privacidad de las palabras
`GAME_STARTED` se envía por canal privado (`/user/queue/game`) con `yourMaskedWord` y `opponentMaskedWord` individualizados para cada jugador. Cada uno recibe su propia palabra enmascarada y la del rival (solo guiones al inicio). El servidor nunca envía la palabra completa del rival — solo la versión enmascarada.

### GameEngine como módulo puro
La lógica central del juego (`processGuess`, `nextTurn`, `isGameOver`) está en `GameEngine`, un componente Spring sin dependencias de red ni base de datos. Es trivialmente testeable de forma unitaria.

### Recuperación de sesión tras refresco
`GET /api/sessions/{id}` devuelve el estado completo: letras intentadas, errores, turno actual. El frontend restaura el estado local en `gameStore` y re-establece la suscripción WebSocket. Esto garantiza que recargar la página no interrumpe la partida.

### JWT stateless
No hay sesiones en el servidor. Cada request HTTP y cada CONNECT de WebSocket incluye el JWT. `WebSocketAuthInterceptor` extrae y valida el token del header STOMP CONNECT, inyectando el usuario autenticado como `Principal`.

### STOMP sobre WebSocket
STOMP agrega pub/sub tipado, canales privados por usuario (`/user/queue/…`) y broadcast (`/topic/…`). SockJS provee fallback automático si WebSocket no está disponible en el entorno del cliente.

---

## Seguridad

| Aspecto | Implementación |
|---|---|
| Contraseñas | BCrypt con factor de costo 10 |
| Tokens | JWT firmado con HMAC-SHA256, expiran en 24h |
| Auth HTTP | `JwtAuthFilter` valida el token en cada request |
| Auth WebSocket | `WebSocketAuthInterceptor` valida el token en CONNECT |
| Autorización de sala | Solo el host puede iniciar la partida |
| Autorización de turno | El backend verifica `session.currentTurnUser.id == userId` antes de procesar una letra |
| Jugador eliminado | Jugadores con status WON/LOST no pueden enviar más letras (backend + frontend) |
| Aislamiento de datos | Un usuario no puede acceder ni modificar la partida solo de otro usuario (403) |
| CORS | Restringido a `http://localhost:5173` |
| Variables sensibles | JWT secret y credenciales de BD parametrizados por variables de entorno |

---

## Notas de producción

Para un despliegue real:

1. Reemplazar `JWT_SECRET` con una clave aleatoria de al menos 256 bits
2. Cambiar `DB_PASSWORD` por una contraseña fuerte
3. Actualizar CORS con el dominio real del frontend
4. Usar HTTPS — el WebSocket pasa a WSS automáticamente
5. Cambiar `logging.level.com.hangman` a `INFO` o `WARN`
6. Considerar un reverse proxy (Nginx) para exponer solo el frontend + `/api` + `/ws`
7. Configurar un pool de conexiones a la base de datos (HikariCP, ya incluido en Spring Boot)
