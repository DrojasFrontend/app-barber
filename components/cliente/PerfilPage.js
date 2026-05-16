"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import PageHeader from "@/components/PageHeader";
import AvatarUpload from "@/components/AvatarUpload";

export default function ClientePerfilPage({ userId, email, profile, stats, favorites, memberSince, avatarUrl }) {
  const router = useRouter();
  const supabase = createClient();
  const [isPending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState({
    first_name: profile?.first_name ?? "",
    last_name:  profile?.last_name  ?? "",
    phone:      profile?.phone      ?? "",
  });

  const displayName = `${form.first_name} ${form.last_name}`.trim() || "Cliente";
  const initials = displayName.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();

  function set(k, v) { setForm(f => ({ ...f, [k]: v })); setSaved(false); }

  async function handleSave(e) {
    e.preventDefault();
    startTransition(async () => {
      await supabase.from("profiles").update({
        first_name: form.first_name.trim(),
        last_name:  form.last_name.trim(),
        phone:      form.phone.trim(),
      }).eq("id", userId);
      setSaved(true);
      router.refresh();
    });
  }

  return (
    <div className="p-6 md:p-12 max-w-3xl">
      <PageHeader tag="16" title="Mi perfil" subtitle="Edita tus datos, preferencias y barberos favoritos." />

      <form onSubmit={handleSave}>
        <div className="grid md:grid-cols-3 gap-6 mb-6">
          {/* Avatar + stats */}
          <div className="bg-card border border-border rounded-2xl p-6 text-center">
            <div className="flex justify-center mb-4">
              <AvatarUpload
                userId={userId}
                currentUrl={avatarUrl}
                initials={initials}
                size="lg"
                shape="circle"
              />
            </div>
            <div className="font-display text-xl">{displayName}</div>
            <div className="text-xs text-muted-foreground">Cliente desde {memberSince}</div>
            <div className="grid grid-cols-2 gap-2 mt-6 text-center">
              <div>
                <div className="font-display text-xl text-gold">{stats.citas}</div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider">Citas</div>
              </div>
              <div>
                <div className="font-display text-xl text-gold">${stats.gastado}</div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider">Gastado</div>
              </div>
            </div>
          </div>

          {/* Datos personales */}
          <div className="md:col-span-2 bg-card border border-border rounded-2xl p-6 space-y-4">
            <div className="font-display text-lg mb-2">Datos personales</div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Nombre" value={form.first_name} onChange={v => set("first_name", v)} />
              <Field label="Apellido" value={form.last_name} onChange={v => set("last_name", v)} />
            </div>
            <Field label="Email" value={email} disabled hint="Para cambiar el email contacta soporte" />
            <Field label="Teléfono" value={form.phone} onChange={v => set("phone", v)} placeholder="+1 555 000 0000" />

            <div className="flex items-center gap-3 pt-2">
              <button type="submit" disabled={isPending}
                className="flex items-center gap-2 bg-gradient-gold text-primary-foreground px-5 py-2.5 rounded-xl text-sm font-medium shadow-gold hover:opacity-90 transition disabled:opacity-50">
                {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {isPending ? "Guardando..." : "Guardar cambios"}
              </button>
              {saved && (
                <span className="flex items-center gap-1 text-sm text-success">
                  <CheckCircle2 className="h-4 w-4" /> Guardado
                </span>
              )}
            </div>
            <div className="text-[11px] text-muted-foreground">Tus datos se guardan de forma cifrada.</div>
          </div>
        </div>
      </form>

    </div>
  );
}

function Field({ label, value, onChange, disabled, hint, placeholder }) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1">{label}</div>
      <input
        value={value}
        onChange={onChange ? e => onChange(e.target.value) : undefined}
        disabled={disabled}
        placeholder={placeholder}
        className="w-full bg-muted border border-border rounded-xl px-4 py-2.5 text-sm outline-none focus:border-gold transition disabled:opacity-50 disabled:cursor-not-allowed"
      />
      {hint && <div className="text-[10px] text-muted-foreground mt-1">{hint}</div>}
    </div>
  );
}
