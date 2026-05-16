"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Star, CheckCircle2, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import PageHeader from "@/components/PageHeader";

const LABELS = ["", "Malo", "Regular", "Bien", "Muy bien", "¡Excelente!"];

function formatDate(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return new Date(Number(y), Number(m) - 1, Number(d))
    .toLocaleDateString("es", { day: "numeric", month: "short", year: "numeric" });
}

function BarberAvatar({ barber }) {
  const name = barber?.display_name
    || `${barber?.profiles?.first_name ?? ""} ${barber?.profiles?.last_name ?? ""}`.trim()
    || "?";
  const avatar = barber?.profiles?.avatar_url ?? null;
  return (
    <div className="h-14 w-14 rounded-xl overflow-hidden bg-gradient-gold flex items-center justify-center font-display text-2xl text-primary-foreground shrink-0">
      {avatar
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={avatar} alt={name} className="w-full h-full object-cover" />
        : name[0]?.toUpperCase()}
    </div>
  );
}

function ReviewForm({ appointment, clientId, onDone }) {
  const supabase = createClient();
  const [rating, setRating] = useState(0);
  const [hover, setHover]   = useState(0);
  const [text, setText]     = useState("");
  const [isPending, startTransition] = useTransition();
  const [error, setError]   = useState("");
  const [submitted, setSubmitted] = useState(false);

  const barberName = appointment.barbers?.display_name
    || `${appointment.barbers?.profiles?.first_name ?? ""} ${appointment.barbers?.profiles?.last_name ?? ""}`.trim()
    || "Barbero";

  function handleSubmit() {
    if (rating === 0) return;
    setError("");
    startTransition(async () => {
      const { error: err } = await supabase.from("reviews").insert({
        appointment_id: appointment.id,
        client_id:      clientId,
        barber_id:      appointment.barbers?.id,
        rating,
        comment:        text.trim() || null,
      });
      if (err) { setError(err.message); return; }
      setSubmitted(true);
      setTimeout(() => onDone(appointment.id), 800);
    });
  }

  if (submitted) {
    return (
      <div className="bg-card border border-gold/30 rounded-2xl p-6 flex items-center gap-4 animate-pulse-once">
        <CheckCircle2 className="h-8 w-8 text-gold shrink-0" />
        <div>
          <div className="font-display text-base">¡Reseña publicada!</div>
          <div className="text-xs text-muted-foreground mt-0.5">{barberName} · {"⭐".repeat(rating)}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-card border border-border rounded-2xl p-6">
      <div className="flex items-center gap-4 mb-5">
        <BarberAvatar barber={appointment.barbers} />
        <div>
          <div className="font-display text-lg">{barberName}</div>
          <div className="text-xs text-muted-foreground">
            {appointment.services?.name} · {formatDate(appointment.scheduled_date)}
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-4 text-sm text-red-400 bg-red-400/10 border border-red-400/20 rounded-xl px-4 py-3">{error}</div>
      )}

      <p className="text-sm text-muted-foreground mb-3">¿Cómo estuvo tu experiencia?</p>

      <div className="flex justify-center gap-2 my-5">
        {[1, 2, 3, 4, 5].map(n => (
          <button key={n}
            onMouseEnter={() => setHover(n)}
            onMouseLeave={() => setHover(0)}
            onClick={() => setRating(n)}
            className="transition-transform hover:scale-110 active:scale-95">
            <Star className={`h-10 w-10 transition ${(hover || rating) >= n ? "text-gold fill-current" : "text-muted-foreground"}`} />
          </button>
        ))}
      </div>

      {rating > 0 && (
        <p className="text-center text-sm text-gold mb-4 font-display">{LABELS[rating]}</p>
      )}

      <textarea
        value={text}
        onChange={e => setText(e.target.value)}
        maxLength={300}
        placeholder="Contanos un poco más (opcional)…"
        rows={3}
        className="w-full bg-muted border border-border rounded-xl p-4 text-sm outline-none focus:border-gold transition resize-none placeholder:text-muted-foreground"
      />
      <div className="text-[10px] text-muted-foreground text-right mt-1">{text.length}/300</div>

      <button
        disabled={rating === 0 || isPending}
        onClick={handleSubmit}
        className="w-full mt-4 bg-gradient-gold text-primary-foreground py-3 rounded-xl font-medium shadow-gold hover:opacity-90 transition disabled:opacity-50 flex items-center justify-center gap-2">
        {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
        {isPending ? "Publicando..." : "Publicar reseña"}
      </button>
    </div>
  );
}

export default function ResenaPage({ appointments, clientId }) {
  const router = useRouter();
  const [done, setDone] = useState(new Set());

  function handleDone(id) {
    setDone(prev => new Set([...prev, id]));
    router.refresh();
  }

  const pending = appointments.filter(a => !done.has(a.id));

  return (
    <div className="p-6 md:p-12 max-w-xl">
      <PageHeader tag="06" title="Califica tu cita" subtitle="Tu opinión ayuda a otros clientes a elegir." />

      {pending.length === 0 && (
        <div className="bg-card border border-border rounded-2xl p-10 text-center">
          <CheckCircle2 className="h-14 w-14 text-gold mx-auto mb-4" />
          <div className="font-display text-2xl mb-2">¡Todo al día!</div>
          <p className="text-sm text-muted-foreground">
            {appointments.length === 0
              ? "No tenés citas completadas para calificar todavía."
              : "Ya calificaste todas tus citas recientes. ¡Gracias!"}
          </p>
        </div>
      )}

      <div className="space-y-4">
        {pending.map(a => (
          <ReviewForm
            key={a.id}
            appointment={a}
            clientId={clientId}
            onDone={handleDone}
          />
        ))}
      </div>

      {done.size > 0 && (
        <div className="mt-4 text-center text-sm text-muted-foreground">
          {done.size} reseña{done.size > 1 ? "s" : ""} publicada{done.size > 1 ? "s" : ""} — ¡gracias!
        </div>
      )}
    </div>
  );
}
