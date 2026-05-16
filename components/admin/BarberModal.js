"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { X, Users, Loader2, Search, Copy, Check, ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const REGISTER_LINK = typeof window !== "undefined"
  ? `${window.location.origin}/login?mode=register&type=barbero`
  : "/login?mode=register&type=barbero";

export default function BarberModal({ barbershopId, onClose }) {
  const router   = useRouter();
  const supabase = createClient();

  const [step, setStep]         = useState(1); // 1 = instrucciones, 2 = buscar
  const [searching, setSearching] = useState(false);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");
  const [email, setEmail]       = useState("");
  const [found, setFound]       = useState(null);
  const [copied, setCopied]     = useState(false);

  const registerLink = typeof window !== "undefined"
    ? `${window.location.origin}/login?mode=register&type=barbero`
    : REGISTER_LINK;

  async function copyLink() {
    await navigator.clipboard.writeText(registerLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleSearch(e) {
    e.preventDefault();
    if (!email.trim()) return;
    setSearching(true); setError(""); setFound(null);

    const res  = await fetch(`/api/admin/find-barber?email=${encodeURIComponent(email.trim())}`);
    const data = await res.json();

    if (!res.ok || !data.profile) {
      setError(data.error ?? "No se encontró ningún barbero con ese email. Asegúrate que se haya registrado como 'Barbero'.");
      setSearching(false);
      return;
    }
    setFound(data.profile);
    setSearching(false);
  }

  async function handleAdd() {
    if (!found || !barbershopId) return;
    setLoading(true); setError("");

    const { data: existing } = await supabase
      .from("barbers").select("id")
      .eq("user_id", found.id).eq("barbershop_id", barbershopId).single();

    if (existing) {
      setError("Este barbero ya está en tu equipo.");
      setLoading(false);
      return;
    }

    const displayName = `${found.first_name ?? ""} ${found.last_name ?? ""}`.trim();
    const { error: err } = await supabase.from("barbers").insert({
      user_id:       found.id,
      barbershop_id: barbershopId,
      display_name:  displayName,
      is_active:     true,
    });

    if (err) { setError(err.message); setLoading(false); return; }
    router.refresh();
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-card border border-border rounded-2xl p-6 shadow-elegant">

        {/* Cerrar */}
        <button onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition">
          <X className="h-4 w-4" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="h-9 w-9 rounded-xl bg-gradient-gold flex items-center justify-center shrink-0">
            <Users className="h-4 w-4 text-primary-foreground" />
          </div>
          <div>
            <h2 className="font-display text-xl">Agregar barbero</h2>
            <p className="text-xs text-muted-foreground">2 pasos simples</p>
          </div>
        </div>

        {/* Indicador de pasos */}
        <div className="flex items-center gap-2 mb-6">
          {[1, 2].map(n => (
            <div key={n} className="flex items-center gap-2 flex-1">
              <div className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-mono shrink-0 transition-colors ${
                step >= n ? "bg-gradient-gold text-primary-foreground" : "bg-muted text-muted-foreground"
              }`}>{n}</div>
              <span className={`text-xs hidden sm:block ${step >= n ? "text-foreground" : "text-muted-foreground"}`}>
                {n === 1 ? "El barbero se registra" : "Buscalo y agregalo"}
              </span>
              {n < 2 && <div className={`flex-1 h-px ${step > n ? "bg-gold" : "bg-border"}`} />}
            </div>
          ))}
        </div>

        {/* PASO 1 */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="bg-muted/50 border border-border rounded-xl p-4 space-y-3">
              <p className="text-sm font-medium">El barbero debe crear su cuenta primero</p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Compartile este link por WhatsApp o como prefieras. Al abrirlo, el formulario ya viene en modo <span className="text-gold font-medium">"Soy barbero"</span> para que no se confunda.
              </p>

              {/* Link copiable */}
              <div className="flex items-center gap-2 bg-background border border-border rounded-lg px-3 py-2.5">
                <span className="flex-1 text-xs font-mono text-muted-foreground truncate">
                  {registerLink}
                </span>
                <button onClick={copyLink}
                  className={`shrink-0 flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg transition ${
                    copied
                      ? "bg-success/10 text-success"
                      : "bg-muted hover:bg-gold/10 hover:text-gold"
                  }`}>
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? "Copiado" : "Copiar"}
                </button>
              </div>
            </div>

            <div className="flex items-start gap-3 text-xs text-muted-foreground bg-muted/30 rounded-xl p-3">
              <span className="text-gold font-bold shrink-0">→</span>
              <span>Una vez que el barbero creó su cuenta y verificó su email, volvé acá y buscalo por email.</span>
            </div>

            <button onClick={() => setStep(2)}
              className="w-full flex items-center justify-center gap-2 bg-gradient-gold text-primary-foreground py-3 rounded-xl text-sm font-medium shadow-gold hover:opacity-90 transition">
              El barbero ya se registró — continuar
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* PASO 2 */}
        {step === 2 && (
          <div className="space-y-4">
            {error && (
              <div className="text-sm text-red-400 bg-red-400/10 border border-red-400/20 rounded-xl px-4 py-3">
                {error}
              </div>
            )}

            <form onSubmit={handleSearch} className="space-y-3">
              <div>
                <label className="text-xs tracking-mono uppercase text-muted-foreground block mb-2">
                  Email del barbero
                </label>
                <div className="flex gap-2">
                  <input
                    type="email"
                    value={email}
                    onChange={e => { setEmail(e.target.value); setFound(null); setError(""); }}
                    placeholder="barbero@ejemplo.com"
                    autoFocus
                    className="flex-1 bg-muted border border-border rounded-xl px-4 py-3 text-sm outline-none focus:border-gold transition placeholder:text-muted-foreground"
                  />
                  <button type="submit" disabled={searching || !email.trim()}
                    className="px-4 py-3 bg-muted border border-border rounded-xl text-muted-foreground hover:border-gold hover:text-gold transition disabled:opacity-40">
                    {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {found && (
                <div className="border border-gold/30 bg-gold/5 rounded-xl p-4">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-gradient-gold flex items-center justify-center text-sm font-medium text-primary-foreground shrink-0">
                      {found.first_name?.charAt(0)?.toUpperCase() ?? "?"}
                    </div>
                    <div className="flex-1">
                      <div className="font-medium text-sm">{found.first_name} {found.last_name}</div>
                      <div className="text-xs text-gold mt-0.5 flex items-center gap-1">
                        <Check className="h-3 w-3" /> Barbero verificado
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </form>

            <div className="flex gap-3">
              <button type="button" onClick={() => setStep(1)}
                className="flex-1 border border-border py-3 rounded-xl text-sm text-muted-foreground hover:border-gold hover:text-gold transition">
                ← Volver
              </button>
              {found && (
                <button type="button" onClick={handleAdd} disabled={loading}
                  className="flex-1 bg-gradient-gold text-primary-foreground font-medium py-3 rounded-xl text-sm shadow-gold hover:opacity-90 transition disabled:opacity-50 flex items-center justify-center gap-2">
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {loading ? "Agregando..." : "Agregar al equipo"}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
