"use client";
import { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, AlertCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useSearchParams } from "next/navigation";
import PageHeader from "@/components/PageHeader";

// Día de la semana en español (JS 0=domingo)
// Deben coincidir exactamente con el enum de PostgreSQL (sin tildes)
const DAY_ES = ["domingo","lunes","martes","miercoles","jueves","viernes","sabado"];

// Genera slots de 30 min entre startTime y endTime ("HH:MM:SS")
function generateSlots(startTime, endTime) {
  const [sh, sm] = startTime.split(":").map(Number);
  const [eh, em] = endTime.split(":").map(Number);
  let cur = sh * 60 + sm;
  const end = eh * 60 + em;
  const slots = [];
  while (cur + 30 <= end) {
    const h = Math.floor(cur / 60).toString().padStart(2, "0");
    const m = (cur % 60).toString().padStart(2, "0");
    slots.push(`${h}:${m}`);
    cur += 30;
  }
  return slots;
}

// Genera los próximos 7 días
function buildDays() {
  return Array.from({ length: 7 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return {
      iso:   d.toISOString().split("T")[0],
      label: d.toLocaleDateString("es-ES", { weekday: "short" }),
      num:   d.getDate(),
      jsDay: d.getDay(),
    };
  });
}

const DAYS = buildDays();

export default function ReservarPage({ barbers, services, clientId }) {
  const supabase = createClient();
  const searchParams = useSearchParams();
  const preselectedBarber = searchParams.get("barber");

  const [step, setStep]         = useState(1);
  const [barberId, setBarberId] = useState(
    barbers.find(b => b.id === preselectedBarber)?.id ?? barbers[0]?.id ?? null
  );
  const [serviceId, setServiceId] = useState(null);
  const [dayIdx, setDayIdx]     = useState(0);
  const [time, setTime]         = useState(null);

  // Slot state
  const [slots, setSlots]               = useState([]); // [{time, occupied}]
  const [dayUnavailable, setDayUnavailable] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);

  const [confirmed, setConfirmed]       = useState(false);
  const [isPending, startTransition]    = useTransition();
  const [error, setError]               = useState("");

  const barber  = barbers.find(b => b.id === barberId) ?? barbers[0];

  // Servicios filtrados por barbero seleccionado
  const barberServices = services.filter(s => !s.barberId || s.barberId === barberId);
  const service = barberServices.find(s => s.id === serviceId) ?? barberServices[0];

  // Cuando cambia el barbero, resetear servicio seleccionado
  useEffect(() => {
    setServiceId(null);
    setTime(null);
  }, [barberId]);

  const selectedDay = DAYS[dayIdx];

  // Fetch slots cuando cambia barbero o día
  useEffect(() => {
    if (!barberId) return;
    setLoadingSlots(true);
    setTime(null);
    setDayUnavailable(false);
    setSlots([]);

    const dayStr  = selectedDay.iso;
    const dayName = DAY_ES[selectedDay.jsDay];

    Promise.all([
      // Horario semanal del barbero para ese día
      supabase.from("schedules")
        .select("start_time, end_time, is_active")
        .eq("barber_id", barberId)
        .eq("day_of_week", dayName)
        .maybeSingle(),

      // Override específico para esa fecha
      supabase.from("availability_overrides")
        .select("is_available, reason, start_time, end_time")
        .eq("barber_id", barberId)
        .eq("override_date", dayStr)
        .maybeSingle(),

      // Citas existentes ese día
      supabase.from("appointments")
        .select("scheduled_time")
        .eq("barber_id", barberId)
        .eq("scheduled_date", dayStr)
        .in("status", ["pending", "confirmed"]),
    ]).then(([{ data: schedule }, { data: override }, { data: appts }]) => {
      // Día bloqueado completo (vacation o closed)
      if (override && override.is_available === false) {
        setDayUnavailable(true);
        setLoadingSlots(false);
        return;
      }

      // Sin horario o día inactivo en schedule
      if (!schedule || schedule.is_active === false) {
        setDayUnavailable(true);
        setLoadingSlots(false);
        return;
      }

      // Horario del día = siempre del schedule semanal
      const startTime = schedule.start_time;
      const endTime   = schedule.end_time;

      if (!startTime || !endTime) {
        setDayUnavailable(true);
        setLoadingSlots(false);
        return;
      }

      // Ventana bloqueada parcialmente: is_available=true + tiene start/end guardados
      // (reason="break" sin start_time = dato viejo sin horas → no filtra nada)
      const blockFrom = override?.is_available === true && override.start_time
        ? override.start_time.slice(0, 5) : null;
      const blockTo   = override?.is_available === true && override.end_time
        ? override.end_time.slice(0, 5)   : null;

      const takenSet = new Set((appts ?? []).map(a => a.scheduled_time?.slice(0, 5)));

      // Filtrar slots pasados si es hoy
      const todayStr = new Date().toISOString().split("T")[0];
      const now      = new Date();
      const nowMins  = now.getHours() * 60 + now.getMinutes();

      const allSlots = generateSlots(startTime, endTime);
      const generated = allSlots
        .filter(t => {
          // Excluir pasados si es hoy
          if (dayStr === todayStr) {
            const [h, m] = t.split(":").map(Number);
            if (h * 60 + m <= nowMins) return false;
          }
          // Excluir ventana bloqueada por el barbero
          if (blockFrom && blockTo && t >= blockFrom && t < blockTo) return false;
          return true;
        })
        .map(t => ({ time: t, occupied: takenSet.has(t) }));

      setSlots(generated);
      setLoadingSlots(false);
    });
  }, [barberId, dayIdx]);

  async function handleConfirm() {
    setError("");
    startTransition(async () => {
      const dur = service?.duration ?? 30;
      const [h, m] = time.split(":").map(Number);
      const endMins = h * 60 + m + dur;
      const endTime = `${String(Math.floor(endMins / 60)).padStart(2, "0")}:${String(endMins % 60).padStart(2, "0")}:00`;

      const { error: err } = await supabase.from("appointments").insert({
        client_id:      clientId,
        barber_id:      barberId,
        service_id:     service?.id ?? null,
        scheduled_date: selectedDay.iso,
        scheduled_time: `${time}:00`,
        end_time:       endTime,
        status:         "pending",
      });

      if (err) {
        if (err.code === "23505") {
          setError("Ya tenés una cita activa o pendiente de resolución. Esperá a que tu barbero la confirme o la resuelva antes de reservar de nuevo.");
        } else {
          setError(err.message);
        }
        return;
      }

      // Notificación al cliente
      await supabase.from("notifications").insert({
        user_id: clientId,
        type:    "nueva_reserva",
        title:   "Cita solicitada",
        body:    `Tu cita de ${service?.name} con ${barber?.name} el ${selectedDay.label} ${selectedDay.num} a las ${time} fue enviada.`,
      });

      // Notificación al barbero
      if (barber?.userId) {
        await supabase.from("notifications").insert({
          user_id: barber.userId,
          type:    "nueva_reserva",
          title:   "Nueva cita",
          body:    `Tenés una nueva reserva de ${service?.name} el ${selectedDay.label} ${selectedDay.num} a las ${time}.`,
        });
      }

      setConfirmed(true);
    });
  }

  // Pantalla de éxito
  if (confirmed) {
    return (
      <div className="p-6 md:p-12 max-w-xl mx-auto text-center pt-20">
        <div className="h-20 w-20 mx-auto rounded-full bg-gradient-gold flex items-center justify-center shadow-gold mb-6">
          <CheckCircle2 className="h-10 w-10 text-primary-foreground" />
        </div>
        <h1 className="font-display text-3xl mb-2">¡Cita solicitada!</h1>
        <p className="text-muted-foreground mb-8 text-sm">
          Tu barbero confirmará la cita en breve. Te notificaremos.
        </p>
        <div className="bg-card border border-border rounded-2xl p-6 text-left space-y-3 mb-6">
          <Row k="Barbero"  v={barber?.name ?? "—"} />
          <Row k="Servicio" v={service?.name ?? "—"} />
          <Row k="Día"      v={`${selectedDay?.label?.toUpperCase()} ${selectedDay?.num}`} />
          <Row k="Hora"     v={time ?? "—"} />
          <Row k="Pago"     v="En barbería · Efectivo" />
          <Row k="Total"    v={`$${service?.price ?? 0}`} highlight />
        </div>
        <div className="flex gap-2">
          <Link href="/cliente/citas"
            className="flex-1 bg-gradient-gold text-primary-foreground py-3 rounded-xl font-medium text-center text-sm hover:opacity-90 transition">
            Ver mis citas
          </Link>
          <Link href="/"
            className="flex-1 border border-border py-3 rounded-xl text-sm text-center hover:border-gold transition">
            Inicio
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-12 max-w-4xl">
      <PageHeader tag="01" title="Reservar cita" subtitle="Elige barbero, servicio y horario. Pago en barbería en efectivo." />

      {error && (
        <div className="mb-4 text-sm text-red-400 bg-red-400/10 border border-red-400/20 rounded-xl px-4 py-3">{error}</div>
      )}

      <Stepper step={step} />

      {/* Step 1: Barbero */}
      {step === 1 && (
        <Card title="1. Elige tu barbero">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {barbers.map(b => (
              <button key={b.id} onClick={() => setBarberId(b.id)}
                className={`text-left rounded-xl border p-3 transition ${barberId === b.id ? "border-gold shadow-gold bg-gold/5" : "border-border hover:border-gold/50"}`}>
                {b.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={b.photo} alt="" loading="lazy" className="aspect-square w-full object-cover rounded-lg mb-2" />
                ) : (
                  <div className="aspect-square w-full rounded-lg bg-gradient-gold flex items-center justify-center font-display text-3xl text-primary-foreground mb-2">
                    {b.name[0]}
                  </div>
                )}
                <div className="font-medium text-sm">{b.name}</div>
                <div className="text-[11px] text-muted-foreground mt-0.5">
                  {b.rating
                    ? <span className="text-gold">★ {b.rating} <span className="text-muted-foreground">({b.reviewsCount})</span></span>
                    : <span>Sin reseñas aún</span>
                  }
                </div>
              </button>
            ))}
          </div>
        </Card>
      )}

      {/* Step 2: Servicio */}
      {step === 2 && (
        <Card title="2. ¿Qué servicio?">
          {barberServices.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              Este barbero aún no tiene servicios registrados.
            </p>
          ) : (
            <div className="space-y-2">
              {barberServices.map(s => (
                <button key={s.id} onClick={() => setServiceId(s.id)}
                  className={`w-full flex items-center gap-4 p-4 rounded-xl border transition ${serviceId === s.id ? "border-gold bg-gold/5" : "border-border hover:border-gold/50"}`}>
                  <div className="flex-1 text-left">
                    <div className="font-medium">{s.name}</div>
                    <div className="text-xs text-muted-foreground">{s.duration} min</div>
                  </div>
                  <div className="font-display text-xl text-gold">${s.price}</div>
                </button>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Step 3: Día y hora */}
      {step === 3 && (
        <Card title="3. Día y hora">
          {/* Selector de días */}
          <div className="flex gap-2 overflow-x-auto pb-2 mb-4">
            {DAYS.map((d, i) => (
              <button key={d.iso} onClick={() => setDayIdx(i)}
                className={`shrink-0 w-16 py-3 rounded-xl border text-center transition ${dayIdx === i ? "border-gold bg-gold/10" : "border-border hover:border-gold/50"}`}>
                <div className="text-[10px] uppercase text-muted-foreground">{d.label}</div>
                <div className="font-display text-xl">{d.num}</div>
              </button>
            ))}
          </div>

          {loadingSlots ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-gold" />
            </div>
          ) : dayUnavailable ? (
            <div className="flex items-center gap-2 text-sm text-amber-400 bg-amber-400/10 border border-amber-400/20 rounded-xl px-4 py-3">
              <AlertCircle className="h-4 w-4 shrink-0" />
              El barbero no trabaja este día. Elige otra fecha.
            </div>
          ) : slots.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">
              No hay horarios disponibles para este día.
            </p>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
              {slots.map(({ time: t, occupied }) => (
                <button key={t}
                  disabled={occupied}
                  onClick={() => setTime(t)}
                  className={`py-2.5 text-xs rounded-lg border transition ${
                    time === t
                      ? "border-gold bg-gradient-gold text-primary-foreground"
                      : occupied
                        ? "border-border text-muted-foreground/50 bg-muted/30 cursor-not-allowed text-[10px]"
                        : "border-border hover:border-gold"
                  }`}>
                  {occupied ? "Ocupado" : t}
                </button>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Step 4: Confirmar */}
      {step === 4 && (
        <Card title="4. Confirma tu reserva">
          <div className="space-y-3">
            <Row k="Barbero"  v={barber?.name ?? "—"} />
            <Row k="Servicio" v={`${service?.name ?? "—"} · ${service?.duration ?? 0} min`} />
            <Row k="Día"      v={`${selectedDay.label.toUpperCase()} ${selectedDay.num}`} />
            <Row k="Hora"     v={time ?? "—"} />
            <Row k="Pago"     v="En barbería · Efectivo" />
            <Row k="Total"    v={`$${service?.price ?? 0}`} highlight />
          </div>
          <div className="text-[11px] text-muted-foreground mt-4 bg-muted rounded-lg p-3">
            Solo puedes tener una cita activa. Puedes cancelar sin penalidad cuando quieras.
          </div>
        </Card>
      )}

      {/* Navigation */}
      <div className="flex gap-2 mt-6">
        {step > 1 && (
          <button onClick={() => setStep(step - 1)}
            className="flex-1 border border-border rounded-xl py-3 text-sm hover:border-gold transition">
            Atrás
          </button>
        )}
        {step < 4 && (
          <button onClick={() => setStep(step + 1)}
            disabled={
              (step === 2 && !service) ||
              (step === 3 && !time)
            }
            className="flex-1 bg-gradient-gold text-primary-foreground rounded-xl py-3 font-medium disabled:opacity-50 hover:opacity-90 transition">
            Continuar
          </button>
        )}
        {step === 4 && (
          <button onClick={handleConfirm} disabled={isPending}
            className="flex-1 bg-gradient-gold text-primary-foreground rounded-xl py-3 font-medium disabled:opacity-50 flex items-center justify-center gap-2 hover:opacity-90 transition">
            {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {isPending ? "Reservando..." : "Confirmar cita"}
          </button>
        )}
      </div>
    </div>
  );
}

function Stepper({ step }) {
  const labels = ["Barbero", "Servicio", "Horario", "Confirmar"];
  return (
    <div className="flex items-center gap-2 mb-6">
      {labels.map((l, i) => (
        <div key={l} className="flex items-center gap-2 flex-1">
          <div className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-mono shrink-0 ${
            step >= i + 1 ? "bg-gradient-gold text-primary-foreground" : "bg-muted text-muted-foreground"
          }`}>{i + 1}</div>
          <div className={`text-xs hidden sm:block ${step >= i + 1 ? "text-foreground" : "text-muted-foreground"}`}>{l}</div>
          {i < labels.length - 1 && <div className={`flex-1 h-px ${step > i + 1 ? "bg-gold" : "bg-border"}`} />}
        </div>
      ))}
    </div>
  );
}

function Card({ title, children }) {
  return (
    <div className="bg-card border border-border rounded-2xl p-4 md:p-6">
      <div className="font-display text-lg mb-4">{title}</div>
      {children}
    </div>
  );
}

function Row({ k, v, highlight }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-border last:border-0">
      <span className="text-sm text-muted-foreground">{k}</span>
      <span className={highlight ? "font-display text-xl text-gold" : "text-sm font-medium"}>{v}</span>
    </div>
  );
}
