"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Star, Loader2, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import PageHeader from "@/components/PageHeader";
import AvatarUpload from "@/components/AvatarUpload";

export default function BarberoPerfilPage({ userId, barberId, profile, barberExtra, rating, reviewsCount, avatarUrl }) {
  const router = useRouter();
  const supabase = createClient();
  const [isPending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState({
    first_name:  profile?.first_name     ?? "",
    last_name:   profile?.last_name      ?? "",
    bio:         barberExtra?.bio        ?? "",
    instagram:   barberExtra?.instagram  ?? "",
    experience:  String(barberExtra?.experience ?? 0),
    phone:       barberExtra?.phone      ?? "",
  });

  function set(k, v) { setForm(f => ({ ...f, [k]: v })); setSaved(false); }

  async function handleSave(e) {
    e.preventDefault();
    startTransition(async () => {
      // Actualizar profiles
      await supabase.from("profiles").update({
        first_name: form.first_name.trim(),
        last_name:  form.last_name.trim(),
        phone:      form.phone.trim(),
      }).eq("id", userId);

      // Actualizar barbers si existe registro (incluyendo display_name sincronizado)
      if (barberId) {
        await supabase.from("barbers").update({
          display_name:     `${form.first_name.trim()} ${form.last_name.trim()}`.trim(),
          description:      form.bio.trim(),
          instagram:        form.instagram.trim(),
          experience_years: parseInt(form.experience) || 0,
        }).eq("id", barberId);
      }

      setSaved(true);
      router.refresh();
    });
  }

  return (
    <div className="p-6 md:p-12 max-w-4xl">
      <PageHeader tag="17" title="Mi perfil profesional" subtitle="Edita los datos visibles para tus clientes." />

      <form onSubmit={handleSave}>
        <div className="grid md:grid-cols-3 gap-6">
          {/* Foto + stats */}
          <div className="bg-card border border-border rounded-2xl p-6">
            <div className="mb-4">
              <AvatarUpload
                userId={userId}
                currentUrl={avatarUrl}
                initials={form.first_name?.[0]?.toUpperCase() ?? "B"}
                size="lg"
                shape="square"
              />
            </div>
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="bg-muted rounded-xl p-3">
                <div className="flex items-center justify-center gap-1 text-gold font-display text-2xl">
                  <Star className="h-4 w-4 fill-current" />{Number(rating).toFixed(1)}
                </div>
                <div className="text-[10px] uppercase text-muted-foreground tracking-wider">Promedio</div>
              </div>
              <div className="bg-muted rounded-xl p-3">
                <div className="font-display text-2xl text-gold">{reviewsCount}</div>
                <div className="text-[10px] uppercase text-muted-foreground tracking-wider">Reseñas</div>
              </div>
            </div>
          </div>

          {/* Formulario */}
          <div className="md:col-span-2 bg-card border border-border rounded-2xl p-6 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Nombre" value={form.first_name} onChange={v => set("first_name", v)} />
              <Field label="Apellido" value={form.last_name} onChange={v => set("last_name", v)} />
            </div>
            <Field label="Biografía" value={form.bio} onChange={v => set("bio", v)} textarea />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Años de experiencia" value={form.experience} onChange={v => set("experience", v)} type="number" />
              <Field label="Teléfono" value={form.phone} onChange={v => set("phone", v)} placeholder="+1 555 000 0000" />
            </div>
            <Field label="Instagram" value={form.instagram} onChange={v => set("instagram", v)} placeholder="@usuario" prefix="@" />

            <div className="flex items-center gap-3 pt-2">
              <button type="submit" disabled={isPending}
                className="flex items-center gap-2 bg-gradient-gold text-primary-foreground px-5 py-2.5 rounded-xl text-sm font-medium shadow-gold hover:opacity-90 transition disabled:opacity-50">
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {isPending ? "Guardando..." : "Guardar cambios"}
              </button>
              {saved && (
                <span className="flex items-center gap-1 text-sm text-success">
                  <CheckCircle2 className="h-4 w-4" /> Guardado — visible en tu perfil público
                </span>
              )}
            </div>
            <div className="text-[11px] text-muted-foreground">
              Los cambios se reflejan al instante en tu perfil público.
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}

function Field({ label, value, onChange, disabled, hint, placeholder, textarea, type, prefix }) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1">{label}</div>
      <div className="flex items-center gap-2 bg-muted border border-border rounded-xl px-4 py-2.5 focus-within:border-gold transition">
        {prefix && <span className="text-muted-foreground text-sm">{prefix}</span>}
        {textarea ? (
          <textarea
            value={value}
            onChange={onChange ? e => onChange(e.target.value) : undefined}
            rows={3}
            placeholder={placeholder}
            className="bg-transparent flex-1 outline-none text-sm resize-none placeholder:text-muted-foreground"
          />
        ) : (
          <input
            type={type ?? "text"}
            value={value}
            onChange={onChange ? e => onChange(e.target.value) : undefined}
            disabled={disabled}
            placeholder={placeholder}
            className="bg-transparent flex-1 outline-none text-sm disabled:opacity-50 placeholder:text-muted-foreground"
          />
        )}
      </div>
      {hint && <div className="text-[10px] text-muted-foreground mt-1">{hint}</div>}
    </div>
  );
}
