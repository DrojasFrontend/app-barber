"use client";
import { useState } from "react";
import { Scissors, Mail, Lock, User } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";

const AUTH_ERRORS = {
  "Invalid login credentials":            "Email o contraseña incorrectos.",
  "Invalid email or password":            "Email o contraseña incorrectos.",
  "Email not confirmed":                  "Debés confirmar tu email antes de ingresar.",
  "User already registered":              "Ya existe una cuenta con ese email.",
  "Password should be at least 6 characters": "La contraseña debe tener al menos 6 caracteres.",
  "Unable to validate email address: invalid format": "El formato del email no es válido.",
  "signup_disabled":                      "El registro está deshabilitado temporalmente.",
  "Email rate limit exceeded":            "Demasiados intentos. Esperá unos minutos e intentá de nuevo.",
  "Too many requests":                    "Demasiados intentos. Esperá unos minutos e intentá de nuevo.",
  "User not found":                       "No encontramos una cuenta con ese email.",
  "Network request failed":               "Error de conexión. Verificá tu internet.",
};

function translateError(msg) {
  if (!msg) return "Ocurrió un error. Intentá de nuevo.";
  for (const [en, es] of Object.entries(AUTH_ERRORS)) {
    if (msg.toLowerCase().includes(en.toLowerCase())) return es;
  }
  return msg; // si no hay traducción, mostrar tal cual
}

export default function Login() {
  const searchParams = useSearchParams();
  const [mode, setMode] = useState(searchParams.get("mode") === "register" ? "register" : "login");
  const [type, setType] = useState(searchParams.get("type") === "barbero" ? "barbero" : "cliente");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const router = useRouter();
  const supabase = createClient();

  const [loginData, setLoginData] = useState({ email: "", password: "" });
  const [regData, setRegData] = useState({
    name: "", email: "", password: ""
  });

  async function handleLogin(e) {
    e.preventDefault();
    setError(""); setLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: loginData.email,
      password: loginData.password,
    });
    if (error) { setError(translateError(error.message)); setLoading(false); return; }
    const { data: profile } = await supabase
      .from("profiles").select("user_type").eq("id", data.user.id).single();
    if (profile?.user_type === "admin") router.push("/admin/dashboard");
    else if (profile?.user_type === "barbero") router.push("/barbero/citas");
    else router.push("/");
  }

  async function handleRegister(e) {
    e.preventDefault();
    setError(""); setSuccess("");
    if (regData.password.length < 8) {
      setError("La contraseña debe tener mínimo 8 caracteres."); return;
    }
    setLoading(true);
    const nameParts = regData.name.trim().split(" ");
    const first_name = nameParts[0] || "";
    const last_name = nameParts.slice(1).join(" ") || "";
    const { error } = await supabase.auth.signUp({
      email: regData.email,
      password: regData.password,
      options: {
        emailRedirectTo: `${window.location.origin}/login`,
        data: { user_type: type, first_name, last_name }
      }
    });
    if (error) { setError(translateError(error.message)); setLoading(false); return; }
    setSuccess("¡Cuenta creada! Revisá tu email para verificar tu cuenta.");
    setLoading(false);
  }

  return (
    <div className="min-h-screen grid md:grid-cols-2 bg-background">

      {/* Panel izquierdo — imagen hero */}
      <div className="relative hidden md:block">
        <Image
          src="/hero-barber.jpg"
          alt="Barbería"
          fill
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-br from-background/80 via-background/40 to-transparent" />
        <div className="relative h-full flex flex-col justify-between p-10">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-gold flex items-center justify-center">
              <Scissors className="h-5 w-5 text-primary-foreground" />
            </div>
            <span style={{ fontFamily: "var(--font-display)" }} className="text-xl font-bold tracking-wide">
              NAVAJA
            </span>
          </div>
          <div>
            <p className="text-xs font-mono tracking-[0.2em] uppercase text-gold mb-2">Historia 11</p>
            <h2 style={{ fontFamily: "var(--font-display)" }} className="text-4xl max-w-sm leading-tight">
              El estilo empieza con una buena cita.
            </h2>
          </div>
        </div>
      </div>

      {/* Panel derecho — formulario */}
      <div className="flex items-center justify-center p-6 md:p-12">
        <div className="w-full max-w-sm">

          {/* Header móvil */}
          <div className="flex items-center gap-2 mb-8 md:hidden">
            <div className="h-8 w-8 rounded-lg bg-gradient-gold flex items-center justify-center">
              <Scissors className="h-4 w-4 text-primary-foreground" />
            </div>
            <span style={{ fontFamily: "var(--font-display)" }} className="text-lg font-bold">NAVAJA</span>
          </div>

          <p className="text-xs font-mono tracking-[0.2em] uppercase text-gold mb-2">
            {mode === "login" ? "Bienvenido" : "Crear cuenta"}
          </p>
          <h1 style={{ fontFamily: "var(--font-display)" }} className="text-3xl mb-1">
            {mode === "login" ? "Iniciar sesión" : "Regístrate"}
          </h1>
          <p className="text-sm text-muted-foreground mb-8">
            {mode === "login" ? "Reserva tu próxima cita en segundos." : "Únete como cliente o barbero."}
          </p>

          {/* Alertas */}
          {error && (
            <div className="mb-4 text-sm text-red-400 bg-red-400/10 border border-red-400/20 rounded-xl px-4 py-3">
              {error}
            </div>
          )}
          {success && (
            <div className="mb-4 text-sm text-green-400 bg-green-400/10 border border-green-400/20 rounded-xl px-4 py-3">
              {success}
            </div>
          )}

          {/* Selector tipo usuario (solo en registro) */}
          {mode === "register" && (
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-muted mb-4">
              {["cliente", "barbero"].map(t => (
                <button key={t} onClick={() => setType(t)}
                  className={`text-xs py-2.5 rounded-lg capitalize transition-all ${
                    type === t
                      ? "bg-gradient-gold text-primary-foreground font-medium"
                      : "text-muted-foreground hover:text-foreground"
                  }`}>
                  Soy {t}
                </button>
              ))}
            </div>
          )}

          {/* Formulario Login */}
          {mode === "login" && (
            <form onSubmit={handleLogin} className="space-y-3">
              <Field
                icon={<Mail className="h-4 w-4" />}
                placeholder="email@ejemplo.com"
                type="email"
                value={loginData.email}
                onChange={e => setLoginData({ ...loginData, email: e.target.value })}
                required
              />
              <Field
                icon={<Lock className="h-4 w-4" />}
                placeholder="Contraseña"
                type="password"
                value={loginData.password}
                onChange={e => setLoginData({ ...loginData, password: e.target.value })}
                required
              />
              <button type="button" className="text-xs text-muted-foreground hover:text-gold transition-colors">
                ¿Olvidaste tu contraseña?
              </button>
              <button type="submit" disabled={loading}
                className="w-full mt-2 bg-gradient-gold text-primary-foreground font-medium py-3 rounded-xl shadow-gold hover:opacity-90 transition-opacity disabled:opacity-50">
                {loading ? "Entrando..." : "Entrar"}
              </button>
            </form>
          )}

          {/* Formulario Registro */}
          {mode === "register" && (
            <form onSubmit={handleRegister} className="space-y-3">
              <Field
                icon={<User className="h-4 w-4" />}
                placeholder="Nombre completo"
                value={regData.name}
                onChange={e => setRegData({ ...regData, name: e.target.value })}
                required
              />
              <Field
                icon={<Mail className="h-4 w-4" />}
                placeholder="email@ejemplo.com"
                type="email"
                value={regData.email}
                onChange={e => setRegData({ ...regData, email: e.target.value })}
                required
              />
              <Field
                icon={<Lock className="h-4 w-4" />}
                placeholder="Contraseña (mín. 8)"
                type="password"
                value={regData.password}
                onChange={e => setRegData({ ...regData, password: e.target.value })}
                required
              />
              <button type="submit" disabled={loading}
                className="w-full bg-gradient-gold text-primary-foreground font-medium py-3 rounded-xl shadow-gold hover:opacity-90 transition-opacity disabled:opacity-50">
                {loading ? "Creando cuenta..." : "Crear cuenta"}
              </button>
              <p className="text-[10px] text-muted-foreground text-center pt-1">
                Recibirás un email de verificación. Tus datos se guardan cifrados.
              </p>
            </form>
          )}

          {/* Toggle login / registro */}
          <div className="text-center text-xs text-muted-foreground mt-6">
            {mode === "login" ? "¿No tienes cuenta? " : "¿Ya tienes cuenta? "}
            <button
              onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); setSuccess(""); }}
              className="text-gold hover:underline transition-all">
              {mode === "login" ? "Regístrate" : "Inicia sesión"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({ icon, ...props }) {
  return (
    <label className="flex items-center gap-3 bg-muted border border-border rounded-xl px-4 py-3 focus-within:border-gold transition-colors cursor-text">
      <span className="text-muted-foreground">{icon}</span>
      <input {...props} className="bg-transparent flex-1 outline-none text-sm placeholder:text-muted-foreground text-foreground" />
    </label>
  );
}
