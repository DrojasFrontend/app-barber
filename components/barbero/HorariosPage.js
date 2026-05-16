"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Calendar, Save, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import PageHeader from "@/components/PageHeader";

// Orden y claves exactas del enum PostgreSQL
const DAYS = [
  { label: "Lunes",     key: "lunes"     },
  { label: "Martes",    key: "martes"    },
  { label: "Miércoles", key: "miercoles" },
  { label: "Jueves",    key: "jueves"    },
  { label: "Viernes",   key: "viernes"   },
  { label: "Sábado",    key: "sabado"    },
  { label: "Domingo",   key: "domingo"   },
];

// Convierte registros de Supabase al formato de UI
function schedulesToUI(schedules) {
  return DAYS.map(({ label, key }) => {
    const rec = schedules.find(s => s.day_of_week === key);
    return {
      day:    label,
      dayKey: key,                                        // string enum para el insert
      open:   rec?.start_time?.slice(0, 5) ?? "09:00",
      close:  rec?.end_time?.slice(0, 5)   ?? "18:00",
      closed: rec ? !rec.is_active : key === "domingo",  // domingo cerrado por defecto
      dbId:   rec?.id ?? null,
    };
  });
}

export default function HorariosPage({ schedules, services, barberId }) {
  const router = useRouter();
  const supabase = createClient();
  const [isPending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);

  const [days, setDays] = useState(schedulesToUI(schedules));

  function update(idx, key, value) {
    setDays(ds => ds.map((d, i) => i === idx ? { ...d, [key]: value } : d));
    setSaved(false);
  }

  async function handleSave() {
    startTransition(async () => {
      for (const d of days) {
        const payload = {
          barber_id:   barberId,
          day_of_week: d.dayKey,          // "lunes", "martes", etc. — string enum
          start_time:  d.open  + ":00",
          end_time:    d.close + ":00",
          is_active:   !d.closed,         // columna real en DB
        };
        if (d.dbId) {
          await supabase.from("schedules").update(payload).eq("id", d.dbId);
        } else {
          await supabase.from("schedules").insert(payload);
        }
      }
      setSaved(true);
      router.refresh();
    });
  }

  const displayServices = services.length > 0
    ? services
    : [
        { id: "d1", name: "Corte clásico",   duration_minutes: 30 },
        { id: "d2", name: "Barba",            duration_minutes: 20 },
        { id: "d3", name: "Corte + Barba",    duration_minutes: 45 },
        { id: "d4", name: "Diseño de barba",  duration_minutes: 30 },
      ];

  return (
    <div className="p-6 md:p-12 max-w-3xl">
      <PageHeader tag="03" title="Horarios de trabajo" subtitle="Configura tus horarios por día de la semana." />

      {/* Semana tipo */}
      <div className="bg-card border border-border rounded-2xl p-6 mb-6">
        <div className="flex items-center gap-2 mb-5">
          <Calendar className="h-4 w-4 text-gold" />
          <span className="font-display text-lg">Semana tipo</span>
        </div>
        <div className="space-y-2">
          {days.map((d, idx) => (
            <div key={d.day} className="flex items-center gap-3 py-2 border-b border-border last:border-0 flex-wrap">
              <div className="w-24 text-sm font-medium">{d.day}</div>
              {d.closed ? (
                <div className="flex-1 text-sm text-muted-foreground italic">Cerrado</div>
              ) : (
                <div className="flex-1 flex items-center gap-2">
                  <input
                    type="time"
                    value={d.open}
                    onChange={e => update(idx, "open", e.target.value)}
                    className="bg-muted border border-border rounded-lg px-3 py-1.5 text-sm w-28 outline-none focus:border-gold transition"
                  />
                  <span className="text-muted-foreground">—</span>
                  <input
                    type="time"
                    value={d.close}
                    onChange={e => update(idx, "close", e.target.value)}
                    className="bg-muted border border-border rounded-lg px-3 py-1.5 text-sm w-28 outline-none focus:border-gold transition"
                  />
                </div>
              )}
              <button
                onClick={() => update(idx, "closed", !d.closed)}
                className={`text-[10px] px-3 py-1 rounded-full border transition ${
                  d.closed
                    ? "border-destructive/40 text-destructive bg-destructive/10"
                    : "border-border text-muted-foreground hover:border-gold hover:text-gold"
                }`}>
                {d.closed ? "Cerrado" : "Abierto"}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Duración por servicio */}
      <div className="bg-card border border-border rounded-2xl p-6 mb-6">
        <div className="font-display text-lg mb-4">Duración por servicio</div>
        <p className="text-xs text-muted-foreground mb-4">
          Estos valores se configuran desde la barbería. Contacta al admin para actualizarlos.
        </p>
        {displayServices.map(s => (
          <div key={s.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
            <span className="text-sm">{s.name}</span>
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm text-gold">{s.duration_minutes}</span>
              <span className="text-xs text-muted-foreground">min</span>
            </div>
          </div>
        ))}
      </div>

      {/* Guardar */}
      <div className="flex items-center gap-4">
        <button
          onClick={handleSave}
          disabled={isPending}
          className="flex items-center gap-2 bg-gradient-gold text-primary-foreground px-6 py-3 rounded-xl text-sm font-medium shadow-gold hover:opacity-90 transition disabled:opacity-50"
        >
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {isPending ? "Guardando..." : "Guardar horarios"}
        </button>
        {saved && <span className="text-sm text-success">✓ Guardado</span>}
      </div>

      <div className="mt-6 flex items-center gap-2 text-xs text-muted-foreground">
        <div className="h-2 w-2 rounded-full bg-success animate-pulse" />
        Actualización en tiempo real
      </div>
    </div>
  );
}
