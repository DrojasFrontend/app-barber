"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarOff, Plane, Ban, Loader2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import PageHeader from "@/components/PageHeader";

function buildCalendar() {
  const now = new Date();
  const year  = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDow    = new Date(year, month, 1).getDay();
  const offset      = firstDow === 0 ? 6 : firstDow - 1;
  return {
    offset,
    days: Array.from({ length: daysInMonth }, (_, i) => {
      const d = new Date(year, month, i + 1);
      return { num: i + 1, iso: d.toISOString().split("T")[0] };
    }),
  };
}

const MONTH_NAME = new Date().toLocaleDateString("es", { month: "long", year: "numeric" });
const { offset: CAL_OFFSET, days: CALENDAR } = buildCalendar();
const TODAY = new Date().getDate();

// Opciones de hora cada 30 min
const HOUR_OPTIONS = Array.from({ length: 48 }, (_, i) => {
  const h = Math.floor(i / 2).toString().padStart(2, "0");
  const m = i % 2 === 0 ? "00" : "30";
  return `${h}:${m}`;
});

const TYPE_STYLES = {
  vacation: "bg-destructive/30 border-destructive/60 text-destructive",
  break:    "bg-warning/20  border-warning/50  text-warning",
  closed:   "bg-muted       border-border       text-muted-foreground",
};

const ACTIONS = [
  {
    type:  "vacation",
    label: "Vacaciones",
    desc:  "Todo el día libre, no aparecen slots",
    icon:  <Plane className="h-5 w-5" />,
    color: "border-destructive/60 text-destructive hover:bg-destructive/10",
  },
  {
    type:  "break",
    label: "Bloquear horario",
    desc:  "No atiende en un rango, el resto del día sí",
    icon:  <Ban className="h-5 w-5" />,
    color: "border-warning/60 text-warning hover:bg-warning/10",
  },
  {
    type:  "closed",
    label: "Cerrado",
    desc:  "No trabaja ese día",
    icon:  <CalendarOff className="h-5 w-5" />,
    color: "border-border text-muted-foreground hover:bg-muted/50",
  },
];

function parseOverride(o) {
  const type = o.reason ?? (o.is_available ? "break" : "closed");
  return {
    type,
    blockFrom: o.start_time ? o.start_time.slice(0, 5) : null,
    blockTo:   o.end_time   ? o.end_time.slice(0, 5)   : null,
  };
}

export default function DisponibilidadPage({ barberId, overrides }) {
  const router   = useRouter();
  const supabase = createClient();
  const [isPending, startTransition] = useTransition();

  const initialMarked = {};
  overrides.forEach(o => {
    const day = String(new Date(o.override_date + "T00:00:00").getDate());
    initialMarked[day] = parseOverride(o);
  });

  const [marked, setMarked]     = useState(initialMarked);
  const [saved, setSaved]       = useState(false);
  const [selected, setSelected] = useState(null);
  const [modalType,  setModalType]  = useState(null);
  const [blockFrom,  setBlockFrom]  = useState("12:00");
  const [blockTo,    setBlockTo]    = useState("14:00");

  function openModal(num) {
    const exist = marked[String(num)];
    setModalType(exist?.type ?? null);
    setBlockFrom(exist?.blockFrom ?? "12:00");
    setBlockTo(exist?.blockTo   ?? "14:00");
    setSelected(num);
  }

  function applyModal() {
    if (!modalType) return;
    const key = String(selected);
    setMarked(m => ({
      ...m,
      [key]: {
        type:      modalType,
        blockFrom: modalType === "break" ? blockFrom : null,
        blockTo:   modalType === "break" ? blockTo   : null,
      },
    }));
    setSaved(false);
    setSelected(null);
  }

  function removeMark(num) {
    setMarked(m => { const next = { ...m }; delete next[String(num)]; return next; });
    setSaved(false);
    setSelected(null);
  }

  async function handleSave() {
    startTransition(async () => {
      const today = new Date().toISOString().split("T")[0];
      await supabase.from("availability_overrides")
        .delete().eq("barber_id", barberId).gte("override_date", today);

      const inserts = Object.entries(marked).map(([dayNum, val]) => {
        const d = CALENDAR.find(c => c.num === parseInt(dayNum));
        if (!d) return null;
        return {
          barber_id:     barberId,
          override_date: d.iso,
          is_available:  val.type === "break",  // break = sigue disponible (con bloqueo parcial)
          reason:        val.type,
          start_time:    val.blockFrom ? `${val.blockFrom}:00` : null,
          end_time:      val.blockTo   ? `${val.blockTo}:00`   : null,
        };
      }).filter(Boolean);

      if (inserts.length > 0) {
        await supabase.from("availability_overrides").insert(inserts);
      }
      setSaved(true);
      router.refresh();
    });
  }

  const upcoming = Object.entries(marked)
    .map(([dayNum, val]) => {
      const d     = CALENDAR.find(c => c.num === parseInt(dayNum));
      const label = ACTIONS.find(a => a.type === val.type)?.label ?? val.type;
      const extra = val.type === "break" && val.blockFrom && val.blockTo
        ? ` · sin ${val.blockFrom}–${val.blockTo}`
        : "";
      return d ? {
        date:  `${dayNum} ${new Date().toLocaleDateString("es", { month: "short" })}`,
        label: label + extra,
        type:  val.type,
      } : null;
    })
    .filter(Boolean)
    .sort((a, b) => parseInt(a.date) - parseInt(b.date))
    .slice(0, 6);

  const currentMark = selected ? marked[String(selected)] : null;

  return (
    <div className="p-6 md:p-12 max-w-4xl">
      <PageHeader
        tag="15"
        title="Disponibilidad especial"
        subtitle="Tocá un día para agregar una excepción. Los clientes lo ven al instante."
        actions={
          <button onClick={handleSave} disabled={isPending}
            className="flex items-center gap-2 bg-gradient-gold text-primary-foreground px-3 md:px-4 py-2 md:py-2.5 rounded-xl text-xs md:text-sm font-medium shadow-gold hover:opacity-90 transition disabled:opacity-50 shrink-0">
            {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {isPending ? "Guardando..." : saved ? "✓ Guardado" : "Guardar cambios"}
          </button>
        }
      />

      {/* Leyenda */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 mb-6">
        {ACTIONS.map(a => (
          <div key={a.type} className={`flex items-center gap-2 rounded-xl border p-3 ${
            a.type === "vacation" ? "bg-destructive/30 border-destructive/60" :
            a.type === "break"    ? "bg-warning/20 border-warning/50" :
                                    "bg-muted border-border"
          }`}>
            {a.icon}
            <span className="text-xs">{a.label}</span>
          </div>
        ))}
      </div>

      {/* Calendario */}
      <div className="bg-card border border-border rounded-2xl p-4 md:p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <div className="font-display text-lg capitalize">{MONTH_NAME}</div>
          <div className="text-xs text-muted-foreground">Tocá un día para editarlo</div>
        </div>

        <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] uppercase tracking-wider text-muted-foreground mb-2">
          {["L","M","M","J","V","S","D"].map((d, i) => <div key={i}>{d}</div>)}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {Array.from({ length: CAL_OFFSET }).map((_, i) => <div key={`e${i}`} />)}
          {CALENDAR.map(({ num }) => {
            const val    = marked[String(num)];
            const isPast = num < TODAY;
            const isToday = num === TODAY;
            const cls = isPast
              ? "opacity-25 cursor-not-allowed bg-muted border-border text-muted-foreground"
              : val
                ? `${TYPE_STYLES[val.type]} cursor-pointer`
                : `bg-card border-border hover:border-gold cursor-pointer ${isToday ? "ring-1 ring-gold" : ""}`;
            return (
              <button key={num} disabled={isPast}
                onClick={() => !isPast && openModal(num)}
                className={`aspect-square rounded-lg border text-sm font-medium transition active:scale-95 ${cls}`}>
                {num}
              </button>
            );
          })}
        </div>
      </div>

      {/* Próximos eventos */}
      <div className="bg-card border border-border rounded-2xl p-6">
        <div className="font-display text-lg mb-4">Próximos eventos</div>
        {upcoming.length === 0 ? (
          <p className="text-sm text-muted-foreground">Sin excepciones marcadas aún.</p>
        ) : (
          upcoming.map((e, i) => (
            <div key={i} className="flex items-center gap-3 py-2.5 border-b border-border last:border-0">
              <div className={`h-2 w-2 rounded-full shrink-0 ${
                e.type === "vacation" ? "bg-destructive" :
                e.type === "break"    ? "bg-warning"     : "bg-muted-foreground"
              }`} />
              <div className="text-sm flex-1">{e.label}</div>
              <div className="text-xs text-muted-foreground">{e.date}</div>
            </div>
          ))
        )}
      </div>

      {/* ── Modal ── */}
      {selected !== null && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setSelected(null)}>
          <div className="w-full max-w-sm bg-card border border-border rounded-2xl p-5 shadow-elegant"
            onClick={e => e.stopPropagation()}>

            <div className="flex items-center justify-between mb-5">
              <div>
                <div className="font-display text-lg">
                  {selected} de {new Date().toLocaleDateString("es", { month: "long" })}
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  {currentMark
                    ? `Actualmente: ${ACTIONS.find(a => a.type === currentMark.type)?.label}`
                    : "Sin excepción marcada"}
                </div>
              </div>
              <button onClick={() => setSelected(null)}
                className="h-8 w-8 flex items-center justify-center rounded-lg hover:bg-muted transition">
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Opciones */}
            <div className="space-y-2 mb-4">
              {ACTIONS.map(a => (
                <button key={a.type}
                  onClick={() => setModalType(prev => prev === a.type ? null : a.type)}
                  className={`w-full flex items-center gap-3 p-3.5 rounded-xl border transition ${
                    modalType === a.type
                      ? a.type === "vacation" ? "bg-destructive/20 border-destructive/60 text-destructive" :
                        a.type === "break"    ? "bg-warning/20 border-warning/60 text-warning" :
                                               "bg-muted border-muted-foreground/40 text-foreground"
                      : `border-border ${a.color}`
                  }`}>
                  {a.icon}
                  <div className="flex-1 text-left">
                    <div className="font-medium text-sm">{a.label}</div>
                    <div className="text-[11px] opacity-60">{a.desc}</div>
                  </div>
                  <div className={`h-4 w-4 rounded-full border-2 shrink-0 transition ${
                    modalType === a.type ? "border-current bg-current" : "border-muted-foreground/30"
                  }`} />
                </button>
              ))}
            </div>

            {/* Selectores solo para "Bloquear horario" */}
            {modalType === "break" && (
              <div className="bg-muted/40 border border-border rounded-xl p-4 mb-4">
                <p className="text-xs text-muted-foreground mb-3">
                  ¿En qué franja no vas a atender? El resto del día sigue disponible.
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-[11px] text-muted-foreground uppercase tracking-wider">No atiende desde</span>
                    <select value={blockFrom} onChange={e => setBlockFrom(e.target.value)}
                      className="mt-1 w-full bg-card border border-border rounded-lg px-3 py-2 text-sm focus:border-gold focus:outline-none">
                      {HOUR_OPTIONS.map(h => (
                        <option key={h} value={h}>{h}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-muted-foreground uppercase tracking-wider">Hasta</span>
                    <select value={blockTo} onChange={e => setBlockTo(e.target.value)}
                      className="mt-1 w-full bg-card border border-border rounded-lg px-3 py-2 text-sm focus:border-gold focus:outline-none">
                      {HOUR_OPTIONS.filter(h => h > blockFrom).map(h => (
                        <option key={h} value={h}>{h}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <p className="text-[11px] text-muted-foreground mt-2">
                  Ej: bloqueás 12:00–14:00 → los clientes no pueden reservar en ese rango ese día.
                </p>
              </div>
            )}

            <div className="flex gap-2">
              {currentMark && (
                <button onClick={() => removeMark(selected)}
                  className="flex-1 py-2.5 text-sm text-red-400 border border-dashed border-red-400/30 hover:border-red-400/60 rounded-xl transition">
                  Quitar
                </button>
              )}
              <button onClick={applyModal} disabled={!modalType}
                className="flex-1 py-2.5 text-sm font-medium bg-gradient-gold text-primary-foreground rounded-xl disabled:opacity-40 hover:opacity-90 transition">
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
