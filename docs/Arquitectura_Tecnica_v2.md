# ARQUITECTURA TÉCNICA

**App para Barberos**
Stack: Next.js + Supabase + Vercel
Versión 2.0 • Mayo 2026

---

## Resumen Ejecutivo

Arquitectura unificada con Vercel (frontend/backend) y Supabase (BD, auth, realtime, notificaciones). Simplifica deployment, reduce costos y facilita mantenimiento.

**Fase actual:** Web app. Evaluación posterior para PWA o app nativa. Google Calendar diferido — sistema interno de disponibilidad primero.

---

## Decisiones Técnicas Clave

| # | Decisión | Detalle |
|---|----------|---------|
| 1 | Plataforma | Web app primero, PWA/nativa después |
| 2 | Google Calendar | Diferido — sistema interno de horarios |
| 3 | Recordatorios | Con opt-out (cliente puede desactivar) |
| 4 | Estados de cita | pending, confirmed, completed, cancelled, no_show |
| 5 | Owner/Admin | Mismo campo user_type = admin |
| 6 | Fotos portfolio | Fuera del MVP |
| 7 | Export PDF/CSV | Fuera del MVP |
| 8 | Filtro reseñas | Lista simple de palabras prohibidas |
| 9 | Auto-asignación | Barbero con horario libre más próximo |
| 10 | Notificaciones | In-app con Supabase Realtime (push diferido a PWA) |

---

## Stack Técnico

| Capa | Tecnología | Hosting |
|------|-----------|---------|
| Frontend | React 18+ (Next.js 14 App Router) | Vercel |
| API/Backend | Next.js API Routes + Server Actions | Vercel |
| Base de Datos | PostgreSQL (Supabase) | Cloud |
| Auth | Supabase Auth (email + password) | Cloud |
| Realtime | Supabase Realtime (WebSockets) | Cloud |
| Notificaciones | Supabase Realtime (in-app) | Cloud |
| Estilos | Tailwind CSS | Vercel |

---

## Diagrama de Arquitectura

```
Cliente (React/Next.js) → Vercel → Supabase (BD + Auth + Realtime)
```

---

## Base de Datos (PostgreSQL/Supabase)

**11 tablas + 2 views + triggers automáticos + RLS completo**

### 1. profiles (extiende Supabase Auth)

```
- id (UUID, PK, FK auth.users)
- email (TEXT, UNIQUE)
- user_type (ENUM: cliente/barbero/admin)
- first_name (TEXT)
- last_name (TEXT)
- phone (TEXT)
- avatar_url (TEXT)
- email_verified (BOOLEAN)
- receive_reminders (BOOLEAN, default TRUE)
- created_at, updated_at (TIMESTAMPTZ)
```

### 2. barbershops

```
- id (UUID, PK)
- name (TEXT)
- address (TEXT)
- phone (TEXT)
- owner_id (FK profiles, user_type=admin)
- created_at, updated_at (TIMESTAMPTZ)
```

### 3. barbers

```
- id (UUID, PK)
- user_id (FK profiles, UNIQUE)
- barbershop_id (FK barbershops)
- display_name (TEXT)
- description (TEXT)
- experience_years (INTEGER)
- avatar_url (TEXT)
- instagram (TEXT)
- whatsapp (TEXT)
- is_active (BOOLEAN)
- created_at, updated_at (TIMESTAMPTZ)
```

### 4. services

```
- id (UUID, PK)
- barber_id (FK barbers)
- name (TEXT)
- description (TEXT)
- price (DECIMAL 10,2)
- duration_minutes (INTEGER, default 30)
- is_active (BOOLEAN)
- created_at, updated_at (TIMESTAMPTZ)
```

### 5. schedules (horarios regulares) — NUEVO

```
- id (UUID, PK)
- barber_id (FK barbers)
- day_of_week (ENUM: lunes-domingo)
- start_time (TIME)
- end_time (TIME)
- is_active (BOOLEAN)
- UNIQUE(barber_id, day_of_week)
```

> Permite al barbero configurar horarios por día de la semana (HU3).

### 6. availability_overrides (vacaciones, horarios especiales) — NUEVO

```
- id (UUID, PK)
- barber_id (FK barbers)
- override_date (DATE)
- is_available (BOOLEAN)
- start_time (TIME, opcional)
- end_time (TIME, opcional)
- reason (TEXT)
- UNIQUE(barber_id, override_date)
```

> Cubre vacaciones, descansos y horarios especiales (HU15).

### 7. appointments — ACTUALIZADO

```
- id (UUID, PK)
- client_id (FK profiles)
- barber_id (FK barbers)
- service_id (FK services)
- scheduled_date (DATE)
- scheduled_time (TIME)
- end_time (TIME)
- status (ENUM: pending/confirmed/completed/cancelled/no_show)
- confirmed_at (TIMESTAMPTZ)
- completed_at (TIMESTAMPTZ)
- cancelled_at (TIMESTAMPTZ)
- no_show_at (TIMESTAMPTZ)
- cancelled_by (FK profiles)
- created_at, updated_at (TIMESTAMPTZ)
```

> 5 estados (antes 3). Constraint único impide 2 citas abiertas por cliente.

### 8. reviews

```
- id (UUID, PK)
- appointment_id (FK appointments, UNIQUE)
- client_id (FK profiles)
- barber_id (FK barbers)
- rating (INTEGER 1-5, CHECK)
- comment (TEXT)
- created_at, updated_at (TIMESTAMPTZ)
```

### 9. notifications — NUEVO

```
- id (UUID, PK)
- user_id (FK profiles)
- type (ENUM: cita_confirmada, cita_cancelada, cita_completada,
        recordatorio_24h, recordatorio_1h, nueva_reserva,
        no_show, nueva_resena)
- title (TEXT)
- body (TEXT)
- data (JSONB)
- read (BOOLEAN)
- created_at (TIMESTAMPTZ)
```

> Centro de notificaciones in-app (HU9).

### 10. favorites — NUEVO

```
- id (UUID, PK)
- client_id (FK profiles)
- barber_id (FK barbers)
- UNIQUE(client_id, barber_id)
```

> Barberos favoritos del cliente (HU16).

### 11. price_history — NUEVO

```
- id (UUID, PK)
- service_id (FK services)
- old_price (DECIMAL 10,2)
- new_price (DECIMAL 10,2)
- changed_at (TIMESTAMPTZ)
```

> Auditoría automática de cambios de precio via trigger (HU8).

### Views

- **barber_ratings:** Rating promedio y total de reseñas por barbero
- **client_no_shows:** Conteo de no-shows por cliente

### Triggers Automáticos

- **update_updated_at:** Actualiza `updated_at` en cada UPDATE (todas las tablas)
- **log_price_change:** Registra en `price_history` cuando cambia el precio de un servicio

### Row Level Security (RLS)

Todas las tablas tienen RLS habilitado:

- **profiles:** Lectura pública, edición solo propia
- **appointments:** Cliente ve las suyas, barbero ve las suyas, admin ve todas
- **notifications / favorites:** Solo el dueño
- **services / schedules:** Lectura pública, edición solo por el barbero dueño
- **reviews:** Lectura pública, CRUD solo por el cliente autor

---

## APIs (Next.js Routes)

### Autenticación

```
POST /api/auth/signup
POST /api/auth/login
POST /api/auth/logout
GET  /api/auth/me
POST /api/auth/forgot-password
POST /api/auth/reset-password
```

### Citas — ACTUALIZADO

```
GET    /api/appointments
GET    /api/appointments/:id
POST   /api/appointments
PATCH  /api/appointments/:id/confirm
PATCH  /api/appointments/:id/complete
PATCH  /api/appointments/:id/no-show
DELETE /api/appointments/:id
```

> Endpoints separados para confirm, complete y no-show.

### Barberos

```
GET   /api/barbers
GET   /api/barbers/:id
PATCH /api/barbers/:id/profile
GET   /api/barbers/:id/availability?date=YYYY-MM-DD
```

### Horarios y Disponibilidad — NUEVO

```
GET    /api/barbers/:id/schedules
PUT    /api/barbers/:id/schedules
GET    /api/barbers/:id/overrides
POST   /api/barbers/:id/overrides
DELETE /api/barbers/:id/overrides/:id
```

> API completa para gestión de horarios (HU3, HU15).

### Servicios

```
GET    /api/services?barber_id=:id
POST   /api/services
PATCH  /api/services/:id
DELETE /api/services/:id
```

### Reseñas — NUEVO

```
GET    /api/reviews?barber_id=:id
POST   /api/reviews
PATCH  /api/reviews/:id
DELETE /api/reviews/:id
```

> CRUD completo de reseñas (HU6).

### Notificaciones — NUEVO

```
GET   /api/notifications
PATCH /api/notifications/:id/read
PATCH /api/notifications/read-all
```

> Centro de notificaciones (HU9).

### Favoritos — NUEVO

```
GET    /api/favorites
POST   /api/favorites
DELETE /api/favorites/:id
```

> Gestión de barberos favoritos (HU16).

### Admin / Dashboard — NUEVO

```
GET    /api/admin/stats
GET    /api/admin/barbers
POST   /api/admin/barbers
DELETE /api/admin/barbers/:id
```

> Endpoints admin para dashboard y gestión de barberos (HU14).

---

## Sistema de Notificaciones

### Fase 1: In-App (MVP)

Supabase Realtime se suscribe a cambios en la tabla `notifications`. Cuando se inserta una notificación, el cliente la recibe por WebSocket en tiempo real.

**Tipos de notificación:**

- **cita_confirmada** — Cliente reserva y sistema confirma
- **nueva_reserva** — Barbero recibe aviso de nueva cita
- **cita_cancelada** — Ambas partes al cancelar
- **recordatorio_24h / recordatorio_1h** — Recordatorios automáticos
- **no_show** — Cliente notificado de no-show
- **nueva_resena** — Barbero recibe aviso de reseña

### Fase 2: Push (Post-MVP, con PWA)

Service Workers + Web Push API o Firebase Cloud Messaging cuando se implemente PWA.

---

## Setup Inicial

### Paso 1: Crear proyecto Next.js

```bash
npx create-next-app@latest barberos-app --typescript --tailwind --app
```

### Paso 2: Instalar dependencias

```bash
npm install @supabase/supabase-js @supabase/ssr
```

### Paso 3: Crear cuenta Supabase

- Ir a supabase.com y crear proyecto nuevo
- Copiar API URL y API Key
- Ejecutar `schema.sql` en el SQL Editor

### Paso 4: Variables de entorno

```env
NEXT_PUBLIC_SUPABASE_URL=your-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-key
SUPABASE_SERVICE_ROLE_KEY=your-service-key
```

### Paso 5: Deploy en Vercel

- Conectar repo GitHub
- Agregar variables de entorno en Vercel
- Deploy automático

---

## Ventajas de Esta Arquitectura

- Un solo proveedor principal (Supabase)
- Todo en Vercel (simplificado)
- Realtime integrado (no necesita Socket.io)
- Escalable y moderno
- Bajo costo (free tier generoso)
- Fácil mantenimiento
- RLS nativo (seguridad a nivel de fila)
- Preparado para PWA/nativa en fase posterior

---

## Scope MVP vs Post-MVP

| Funcionalidad | MVP | Post-MVP |
|--------------|-----|----------|
| Auth (email/password) | Si | |
| Reserva de citas | Si | |
| Horarios y disponibilidad | Si | |
| Servicios y precios | Si | |
| Reseñas y calificaciones | Si | |
| Notificaciones in-app | Si | |
| Busqueda/filtro barberos | Si | |
| Perfil cliente/barbero | Si | |
| No-show handling | Si | |
| Dashboard admin (basico) | Si | |
| Favoritos | Si | |
| Google Calendar sync | | Si |
| Push notifications (PWA) | | Si |
| Fotos portfolio barbero | | Si |
| Export reportes PDF/CSV | | Si |
