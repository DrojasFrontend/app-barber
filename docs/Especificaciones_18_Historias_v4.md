# APP PARA BARBEROS

**Especificaciones de Funcionalidades — 18 Historias de Usuario**
Versión 4.0 • Mayo 2026

---

## Resumen Ejecutivo

18 historias de usuario validadas y alineadas con la arquitectura técnica v2. Incluye funcionalidades para clientes, barberos y administradores.

**Total:** 18 Historias de Usuario • 180+ Asunciones Confirmadas

---

## Historias de Usuario

### 1. Cliente Reserva Cita

> Como cliente, quiero ver los horarios disponibles de un barbero y reservar una cita, para asegurar mi turno

| # | Detalles |
|---|----------|
| 1 | Cliente selecciona un barbero específico de la lista |
| 2 | Ve disponibilidad en tiempo real (sistema interno de disponibilidad) |
| 3 | Elige fecha y hora de la cita |
| 4 | Elige tipo de servicio (Corte / Barba / Corte+Barba u otros configurados) |
| 5 | Sistema confirma automáticamente la cita (status: pending) |
| 6 | Se envía notificación in-app en tiempo real |
| 7 | Cliente paga SOLO en barbería en efectivo (sin registrar tarjeta) |
| 8 | Cita aparece en la app automáticamente |
| 9 | Cliente NO puede tener dos citas abiertas simultáneamente (pending o confirmed) |
| 10 | Citas se pueden cancelar sin límite de tiempo, sin penalidad |

---

### 2. Barbero Ve Sus Citas

> Como barbero, quiero ver todas mis citas del día, para saber qué clientes llegan y a qué hora

| # | Detalles |
|---|----------|
| 1 | Barbero ve lista de citas ordenadas por hora |
| 2 | Ve nombre del cliente, servicio y hora de cada cita |
| 3 | Puede marcar cita como completada (cuando termina) |
| 4 | Puede ver historial completo del cliente (todas sus citas pasadas) |
| 5 | Recibe notificación in-app cuando un cliente reserva |
| 6 | Puede ver cliente no-show (que no llegó) |
| 7 | Barbero puede cancelar su propia cita si es necesario |
| 8 | Las citas aparecen en tiempo real (Supabase Realtime, sin recargar) |
| 9 | Barbero ve solo sus citas (no las de otros barberos) |
| 10 | Puede ver próximos 7 días de citas, no solo hoy |

---

### 3. Barbero Configura Horarios

> Como barbero, quiero configurar mis horarios de trabajo, para que los clientes vean mi disponibilidad en tiempo real

| # | Detalles |
|---|----------|
| 1 | Barbero configura horarios por día de la semana (lunes a domingo) |
| 2 | Puede establecer hora de inicio y fin de trabajo |
| 3 | Puede marcar días no disponibles (descansos, vacaciones) |
| 4 | Los horarios se guardan en la tabla schedules del sistema |
| 5 | Barbero ve confirmación de guardado en la app |
| 6 | Puede editar horarios en cualquier momento |
| 7 | Los cambios se aplican inmediatamente (clientes ven actualizado al instante) |
| 8 | Sistema bloquea automáticamente horarios ocupados por citas |
| 9 | Barbero puede establecer duración de cada servicio (ej: Corte=30min) |
| 10 | Si hay conflicto de horario, el sistema impide la doble reserva |

---

### 4. Barbero Marca Cita Completa y Ve Historial

> Como barbero, quiero marcar una cita como completada y ver el historial del cliente, para llevar registro de los servicios realizados

| # | Detalles |
|---|----------|
| 1 | Barbero toca botón "Completar" cuando termina el servicio |
| 2 | Sistema pide confirmación antes de marcar como completo |
| 3 | Se guarda la hora real de finalización (completed_at) |
| 4 | Status cambia a "completed" |
| 5 | Barbero puede ver historial completo del cliente (todas sus citas pasadas) |
| 6 | Historial muestra fecha, servicio, duración, precio, estado |
| 7 | Si cancela una cita, aparece como "cancelled" en el historial |
| 8 | Historial se sincroniza entre todos los barberos de esa barbershop |

---

### 5. Cliente Ve Historial y Cancela Citas

> Como cliente, quiero ver mi historial de citas y cancelar citas futuras, para controlar mis reservas

| # | Detalles |
|---|----------|
| 1 | Cliente ve lista de todas sus citas (pasadas y futuras) |
| 2 | Citas se ordenan por fecha (próximas primero) |
| 3 | Cada cita muestra barbero, servicio, fecha, hora, estado |
| 4 | Cliente puede cancelar citas futuras (pending o confirmed) con un botón |
| 5 | Sistema pide confirmación antes de cancelar |
| 6 | Cancelación es instantánea (barbero lo ve al momento via Realtime) |
| 7 | Cliente recibe notificación in-app cuando cancela |
| 8 | Barbero también recibe notificación de cancelación |
| 9 | Cliente NO puede modificar citas, solo cancelar o crear nuevas |
| 10 | En citas pasadas, cliente puede ver reseña que dejó (si la dejó) |

---

### 6. Cliente Califica y Reseña

> Como cliente, quiero calificar y dejar una reseña del barbero después de mi cita, para ayudar a otros clientes a elegir

| # | Detalles |
|---|----------|
| 1 | Cliente recibe recordatorio in-app para reseñar después de completada la cita |
| 2 | Puede dejar calificación de 1 a 5 estrellas |
| 3 | Puede escribir comentario escrito (opcional) |
| 4 | La reseña se publica inmediatamente |
| 5 | Barbero ve todas sus reseñas en su perfil |
| 6 | La calificación promedio se calcula automáticamente (view barber_ratings) |
| 7 | Cliente puede editar o eliminar su reseña |
| 8 | Reseña se muestra a todos los clientes que buscan barberos |
| 9 | Reseña NO puede contener insultos o lenguaje inapropiado (filtro de palabras prohibidas) |
| 10 | Barbero NO puede responder a reseñas |

---

### 7. Cliente Ve Perfil del Barbero

> Como cliente, quiero ver el perfil completo del barbero con servicios, precios y reseñas, para decidir si quiero reservar con él

| # | Detalles |
|---|----------|
| 1 | Cliente puede ver perfil de cada barbero antes de reservar |
| 2 | Perfil muestra foto, nombre, descripción, años de experiencia |
| 3 | Lista todos los servicios activos que ofrece |
| 4 | Muestra precio de cada servicio |
| 5 | Muestra calificación promedio (ej: 4.8/5 estrellas) |
| 6 | Muestra número de reseñas totales |
| 7 | Cliente puede ver todas las reseñas dejadas por otros clientes |
| 8 | Perfil muestra disponibilidad actual (horarios libres hoy/mañana) |
| 9 | Perfil muestra redes sociales del barbero (Instagram, WhatsApp) |
| 10 | Perfil se actualiza automáticamente cuando cambian precios o servicios |

---

### 8. Barbero Configura Servicios y Precios

> Como barbero, quiero crear y editar mis servicios con precios y duraciones, para que los clientes vean qué ofrezco

| # | Detalles |
|---|----------|
| 1 | Barbero puede crear nuevos servicios (además de Corte, Barba, Corte+Barba) |
| 2 | Para cada servicio establece nombre, descripción, precio único, duración |
| 3 | Puede editar servicios existentes en cualquier momento |
| 4 | Puede activar/desactivar servicios (sin eliminarlos) |
| 5 | Los cambios se reflejan inmediatamente en el perfil del barbero |
| 6 | Los clientes ven solo servicios activos |
| 7 | Puede tener servicios especiales con surcharge (ej: diseño de barba +$5) |
| 8 | Los precios se sincronizan con el historial de citas completadas |
| 9 | Cambios de precio se registran automáticamente en price_history (trigger) |

---

### 9. Notificaciones In-App

> Como cliente y barbero, quiero recibir notificaciones in-app de eventos importantes, para no perder información sobre mis citas

| # | Detalles |
|---|----------|
| 1 | Sistema envía notificación cuando se confirma una reserva (cliente) |
| 2 | Sistema envía recordatorio 24 horas antes de la cita (cliente) |
| 3 | Sistema envía recordatorio 1 hora antes de la cita (cliente) |
| 4 | Barbero recibe notificación cuando cliente reserva |
| 5 | Barbero recibe notificación cuando cliente cancela |
| 6 | Cliente recibe notificación cuando barbero cancela su cita |
| 7 | Notificaciones se envían automáticamente via Supabase Realtime |
| 8 | Cliente puede desactivar recordatorios desde su perfil (opt-out) |
| 9 | Notificaciones incluyen toda la información de la cita |
| 10 | Sistema tiene un centro de notificaciones donde ver historial y marcar como leídas |

---

### 10. Múltiples Barberos en Barbershop

> Como barbershop con múltiples barberos, quiero que cada barbero tenga su propio perfil y agenda independiente, para gestionar eficientemente el negocio

| # | Detalles |
|---|----------|
| 1 | La barbershop puede tener múltiples barberos registrados |
| 2 | Cada barbero tiene su propio perfil, servicios, precios, horarios |
| 3 | Cada barbero tiene su propia agenda independiente (no se mezcla) |
| 4 | Cliente ve lista de todos los barberos disponibles en esa barbershop |
| 5 | Cliente puede elegir barbero específico para reservar |
| 6 | Si cliente no elige barbero, sistema sugiere el próximo disponible (horario libre más cercano) |
| 7 | Barbero ve solo sus citas, no las de otros barberos |
| 8 | Cada barbero tiene su propia calificación/reseñas (no compartidas) |
| 9 | Existe un owner/admin de la barbershop (user_type = admin) |
| 10 | Owner puede agregar o remover barberos del sistema |

---

### 11. Login/Autenticación

> Como cliente/barbero, quiero poder registrarme e iniciar sesión de forma segura, para acceder a mi cuenta

| # | Detalles |
|---|----------|
| 1 | Sistema permite registro con email y contraseña (Supabase Auth) |
| 2 | Contraseña debe tener mínimo 8 caracteres |
| 3 | Email debe ser único (no repetidos) |
| 4 | Barbero/Cliente especifica su tipo de usuario al registrarse |
| 5 | Se envía email de verificación antes de activar cuenta |
| 6 | Cliente puede iniciar sesión con sus credenciales |
| 7 | La sesión se mantiene activa (Supabase session/JWT) |
| 8 | Existe botón "Olvidé mi contraseña" con reset por email |
| 9 | Sistema no guarda contraseñas en texto plano (Supabase Auth las hashea) |
| 10 | Usuario puede cambiar su contraseña desde la app |

---

### 12. Búsqueda de Barberos

> Como cliente, quiero buscar y filtrar barberos por servicios y calificación dentro de mi barbershop, para encontrar el que mejor se ajuste

| # | Detalles |
|---|----------|
| 1 | Existe página de exploración de barberos |
| 2 | SIN filtro de ubicación (es solo una barbershop) |
| 3 | Cliente puede filtrar por servicios (Corte, Barba, Corte+Barba, etc.) |
| 4 | Cliente puede ordenar por calificación (mayor a menor) |
| 5 | Cliente puede ordenar por disponibilidad (próximos horarios libres) |
| 6 | Búsqueda muestra lista de barberos con foto, nombre, rating |
| 7 | Cada resultado tiene botón "Ver perfil" para detalles completos |
| 8 | Cada resultado tiene botón "Reservar" para agendar rápido |
| 9 | Sistema guarda búsquedas/filtros recientes del cliente |
| 10 | Búsqueda es instantánea (sin necesidad de presionar botón) |

---

### 13. No-Show Handling

> Como barbero, quiero marcar cuando un cliente no llega (no-show) a su cita, para llevar un registro de comportamiento

| # | Detalles |
|---|----------|
| 1 | Barbero puede marcar cita como "no_show" (cliente no llegó) |
| 2 | Sistema pide confirmación antes de marcar como no-show |
| 3 | Cita cambia a status "no_show" en el historial del cliente |
| 4 | Sistema registra la hora en que se marcó (no_show_at) |
| 5 | Cliente recibe notificación in-app diciendo que su cita fue marcada no-show |
| 6 | Cliente puede ver en su historial cuántas veces fue no-show (view client_no_shows) |
| 7 | Barbero puede ver estadísticas de no-shows de cada cliente |
| 8 | El no-show NO cancela automáticamente futuras citas del cliente |
| 9 | Sistema muestra advertencia visual si cliente tiene varios no-shows |
| 10 | No-show se registra en el historial pero NO afecta la calificación |

---

### 14. Dashboard Admin

> Como owner/admin de la barbershop, quiero ver un dashboard con estadísticas de citas, barberos y clientes, para monitorear el negocio

| # | Detalles |
|---|----------|
| 1 | Owner (user_type = admin) tiene acceso a un dashboard admin separado |
| 2 | Dashboard muestra total de citas hoy/esta semana/este mes |
| 3 | Dashboard muestra ingresos totales (basado en servicios completados) |
| 4 | Dashboard muestra lista de todos los barberos y su rendimiento |
| 5 | Dashboard muestra estadísticas por barbero (citas, ingresos, rating) |
| 6 | Dashboard muestra clientes más frecuentes |
| 7 | Dashboard muestra servicios más solicitados |
| 8 | Owner puede ver gráficos y tendencias (citas por día, ingresos, etc.) |
| 9 | Export PDF/CSV diferido a post-MVP |
| 10 | Owner puede agregar/eliminar barberos del sistema desde el dashboard |

---

### 15. Disponibilidad Especial

> Como barbero, quiero marcar días especiales (vacaciones, descansos, horarios especiales), para que los clientes no vean esos horarios disponibles

| # | Detalles |
|---|----------|
| 1 | Barbero puede marcar días completamente cerrado (vacaciones, descanso) |
| 2 | Barbero puede establecer horarios especiales (ej: cierre temprano) |
| 3 | Barbero puede marcar horas específicas como no disponibles |
| 4 | Cambios se guardan en la tabla availability_overrides |
| 5 | Cliente NO ve horarios marcados como no disponibles |
| 6 | Barbero puede establecer disponibilidad recurrente (ej: siempre lunes cerrado, via schedules) |
| 7 | Sistema muestra confirmación visual de cambios de disponibilidad |
| 8 | Barbero puede ver calendario de próximos 30 días con sus marcas |
| 9 | Barbero puede deshacer cambios de disponibilidad si es necesario |
| 10 | Los cambios se aplican inmediatamente (clientes ven actualizado al instante) |

---

### 16. Perfil de Cliente

> Como cliente, quiero editar mi perfil y preferencias, para mantener mis datos actualizados y personalizados

| # | Detalles |
|---|----------|
| 1 | Cliente puede editar nombre y apellido |
| 2 | Cliente puede editar teléfono |
| 3 | Cliente puede cambiar su email (con verificación) |
| 4 | Cliente puede editar su foto de perfil |
| 5 | Cliente puede cambiar su contraseña |
| 6 | Cliente puede marcar barberos favoritos (tabla favorites) |
| 7 | Cliente puede ver historial completo de citas y servicios |
| 8 | Cliente puede guardar preferencias de servicio |
| 9 | Cliente puede activar/desactivar recordatorios (receive_reminders) |
| 10 | Sistema guarda automáticamente los cambios |

---

### 17. Perfil de Barbero

> Como barbero, quiero editar mi perfil profesional, para que los clientes vean mi información correcta

| # | Detalles |
|---|----------|
| 1 | Barbero puede editar nombre y apellido |
| 2 | Barbero puede editar descripción/biografía |
| 3 | Barbero puede editar años de experiencia |
| 4 | Barbero puede cambiar foto de perfil |
| 5 | Barbero puede editar teléfono de contacto |
| 6 | Barbero puede agregar redes sociales (Instagram, WhatsApp) |
| 7 | Barbero puede ver su calificación promedio en tiempo real (view barber_ratings) |
| 8 | Barbero puede ver cantidad total de reseñas |
| 9 | Los cambios se reflejan inmediatamente en su perfil público |
| 10 | Sistema guarda automáticamente los cambios |

---

### 18. Recordatorios y Confirmación de Citas

> Como cliente, quiero recibir confirmación de mi cita antes de la fecha, para asegurarme de no olvidarla

| # | Detalles |
|---|----------|
| 1 | Sistema envía recordatorio 24 horas antes de la cita (notificación in-app) |
| 2 | Sistema envía recordatorio 1 hora antes de la cita (notificación in-app) |
| 3 | El recordatorio incluye detalles (barbero, servicio, hora) |
| 4 | Cliente puede confirmar que va a asistir desde la notificación |
| 5 | Al confirmar, status cambia de "pending" a "confirmed" |
| 6 | Si cliente NO confirma, aparece alerta visual en su cita |
| 7 | Barbero ve confirmaciones de clientes (status confirmed) |
| 8 | Los recordatorios son automáticos (no requieren intervención manual) |
| 9 | Cliente puede desactivar recordatorios desde su perfil (receive_reminders = false) |
| 10 | Los recordatorios se envían solo si la cita sigue pendiente |

---

## Resumen Final

**Total de Historias de Usuario:** 18
**Total de Asunciones Confirmadas:** 180+

### Distribución por Rol

- **Cliente (7):** HU1, HU5, HU6, HU7, HU12, HU16, HU18
- **Barbero (8):** HU2, HU3, HU4, HU8, HU13, HU15, HU17
- **Admin/Owner (2):** HU10, HU14
- **Transversal (1):** HU9 (Notificaciones), HU11 (Auth)

### Cambios respecto a v3

| Cambio | Detalle |
|--------|---------|
| Google Calendar | Eliminado de HU1, HU3, HU15 — diferido a post-MVP |
| Notificaciones | Push cambiado a in-app (HU1, HU2, HU5, HU9, HU13, HU18) |
| Opt-out recordatorios | HU9 ajustado: cliente puede desactivar recordatorios |
| Estado confirmed | Agregado en HU4, HU5, HU18 |
| Estado no_show | Explicitado en HU4, HU13 |
| Fotos portfolio | Eliminado de HU7 (post-MVP) |
| Export reportes | HU14 marcado como post-MVP |
| Auditoría precios | HU8 referencia trigger automático |
| Favoritos | HU16 referencia tabla favorites |
| Tecnología | Referencias a Supabase Auth, Realtime, RLS donde aplica |
