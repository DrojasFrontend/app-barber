import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppShell from "@/components/AppShell";
import BarberPendingWatcher from "@/components/barbero/BarberPendingWatcher";
import { Scissors, Clock } from "lucide-react";

export default async function BarberoLayout({ children }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("user_type, first_name, last_name, avatar_url")
    .eq("id", user.id)
    .single();

  if (profile?.user_type !== "barbero") redirect("/");

  // ¿Pertenece a alguna barbería?
  const { data: barber } = await supabase
    .from("barbers")
    .select("id, is_active, barbershop_id, barbershops(name)")
    .eq("user_id", user.id)
    .single();

  // Sin equipo → pantalla de espera
  if (!barber) {
    return (
      <AppShell user={user} profile={profile}>
        <div className="flex items-center justify-center min-h-[80vh] p-6">
          <div className="max-w-md w-full text-center">
            {/* Icono animado */}
            <div className="h-20 w-20 mx-auto rounded-full bg-muted border border-border flex items-center justify-center mb-6 relative">
              <Scissors className="h-8 w-8 text-muted-foreground" />
              <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-warning flex items-center justify-center">
                <Clock className="h-3 w-3 text-black" />
              </span>
            </div>

            <div className="text-[10px] tracking-mono uppercase text-gold mb-3">Cuenta pendiente</div>
            <h1 className="font-display text-3xl mb-3">Esperando activación</h1>
            <p className="text-muted-foreground text-sm leading-relaxed mb-6">
              Tu cuenta de barbero está lista, pero todavía no fuiste agregado a ningún equipo.
              El dueño de la barbería debe agregarte desde su panel de administración.
            </p>

            {/* Pasos */}
            <div className="bg-card border border-border rounded-2xl p-5 text-left space-y-4 mb-6">
              <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">¿Qué sigue?</div>
              {[
                { n: "1", text: "Compartí tu email con el dueño de la barbería" },
                { n: "2", text: "El dueño te agrega desde Admin → Barberos" },
                { n: "3", text: "Recargá la página y ya tenés acceso completo" },
              ].map(s => (
                <div key={s.n} className="flex items-start gap-3">
                  <div className="h-6 w-6 rounded-full bg-gradient-gold flex items-center justify-center text-xs font-mono text-primary-foreground shrink-0 mt-0.5">
                    {s.n}
                  </div>
                  <p className="text-sm">{s.text}</p>
                </div>
              ))}
            </div>

            {/* Email del usuario */}
            <div className="bg-muted/50 border border-border rounded-xl px-4 py-3 text-sm text-center">
              <span className="text-muted-foreground">Tu email: </span>
              <span className="font-mono text-gold">{user.email}</span>
            </div>

            <p className="text-xs text-muted-foreground mt-4">
              Detectando activación automáticamente…
            </p>
          </div>
        </div>
        <BarberPendingWatcher userId={user.id} />
      </AppShell>
    );
  }

  // Barbero desactivado por el admin
  if (!barber.is_active) {
    return (
      <AppShell user={user} profile={profile}>
        <div className="flex items-center justify-center min-h-[80vh] p-6">
          <div className="max-w-md w-full text-center">
            <div className="h-20 w-20 mx-auto rounded-full bg-destructive/10 border border-destructive/30 flex items-center justify-center mb-6">
              <Scissors className="h-8 w-8 text-destructive" />
            </div>
            <div className="text-[10px] tracking-mono uppercase text-destructive mb-3">Cuenta desactivada</div>
            <h1 className="font-display text-3xl mb-3">Acceso pausado</h1>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Tu cuenta fue desactivada por el administrador de{" "}
              <span className="text-foreground font-medium">{barber.barbershops?.name ?? "la barbería"}</span>.
              Contactá al dueño para reactivarla.
            </p>
          </div>
        </div>
      </AppShell>
    );
  }

  // Todo OK → renderizar la página normalmente
  // Nota: cada page.js ya hace su propio fetch de profile/barber
  // El layout solo actúa como guardián
  return <>{children}</>;
}
