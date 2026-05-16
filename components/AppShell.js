"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Scissors, Search, Users, Calendar, Clock, Star, User, Bell,
  BarChart3, Settings, LogOut, ChevronRight, Menu, X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const NAV = {
  cliente: [
    {
      label: "Reservar",
      items: [
        { icon: Search,   label: "Buscar barberos", href: "/cliente/buscar"    },
        { icon: Users,    label: "Barberos",          href: "/cliente/barberos"  },
        { icon: Calendar, label: "Reservar cita",    href: "/cliente/reservar"  },
      ],
    },
    {
      label: "Mi cuenta",
      items: [
        { icon: Clock,  label: "Mis citas",       href: "/cliente/citas"   },
        { icon: Star,   label: "Calificar",        href: "/cliente/resena"  },
        { icon: User,   label: "Mi perfil",        href: "/cliente/perfil"  },
        { icon: Bell,   label: "Notificaciones",   href: "/notificaciones"  },
      ],
    },
  ],
  barbero: [
    {
      label: "Gestión",
      items: [
        { icon: Calendar,   label: "Mis citas",      href: "/barbero/citas"          },
        { icon: Clock,      label: "Horarios",        href: "/barbero/horarios"       },
        { icon: BarChart3,  label: "Servicios",       href: "/barbero/servicios"      },
        { icon: Settings,   label: "Disponibilidad",  href: "/barbero/disponibilidad" },
      ],
    },
    {
      label: "Mi cuenta",
      items: [
        { icon: User, label: "Mi perfil",      href: "/barbero/perfil"  },
        { icon: Bell, label: "Notificaciones", href: "/notificaciones"  },
      ],
    },
  ],
  admin: [
    {
      label: "Barbería",
      items: [
        { icon: BarChart3, label: "Dashboard", href: "/admin/dashboard" },
        { icon: Users,     label: "Barberos",  href: "/admin/barberos"  },
        { icon: Settings,  label: "Servicios", href: "/admin/servicios" },
      ],
    },
  ],
};

const ROLE_LABELS = { cliente: "Cliente", barbero: "Barbero", admin: "Owner" };

export default function AppShell({ children, user, profile }) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();
  const [open, setOpen] = useState(false); // mobile sidebar
  const [unread, setUnread] = useState(0);
  const [pendingBarbers, setPendingBarbers] = useState(0);
  const [pendingAppts, setPendingAppts] = useState(0);

  const userType = profile?.user_type ?? "cliente";
  const role = userType;
  const sections = NAV[role] ?? NAV.cliente;

  // Cargar conteo inicial y suscribirse a nuevas notificaciones
  useEffect(() => {
    if (!user?.id) return;

    async function fetchUnread() {
      const { count } = await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("read", false);
      setUnread(count ?? 0);
    }

    fetchUnread();

    const channel = supabase
      .channel(`appshell-notif-${user.id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${user.id}` },
        () => { setUnread(n => n + 1); }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "notifications", filter: `user_id=eq.${user.id}` },
        () => { fetchUnread(); }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Limpiar badge al entrar a notificaciones
  useEffect(() => {
    if (pathname === "/notificaciones") {
      const t = setTimeout(() => setUnread(0), 1600); // sincronizado con el auto-mark-read (1.5s)
      return () => clearTimeout(t);
    }
  }, [pathname]);

  // Badge de barberos pendientes — solo para admin
  useEffect(() => {
    if (role !== "admin" || !user?.id) return;

    async function fetchPending() {
      const [{ data: allBarbers }, { data: inTeam }] = await Promise.all([
        supabase.from("profiles").select("id").eq("user_type", "barbero"),
        supabase.from("barbers").select("user_id"),
      ]);
      const inTeamSet = new Set((inTeam ?? []).map(b => b.user_id));
      setPendingBarbers((allBarbers ?? []).filter(p => !inTeamSet.has(p.id)).length);
    }

    fetchPending();

    const channel = supabase
      .channel(`appshell-pending-barbers-${user.id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "profiles" },
        (payload) => { if (payload.new?.user_type === "barbero") fetchPending(); })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "barbers" },
        () => { fetchPending(); })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [role, user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Badge de citas pendientes — solo para barberos
  useEffect(() => {
    if (role !== "barbero" || !user?.id) return;

    let barberId = null;

    async function fetchPendingAppts() {
      if (!barberId) {
        const { data: barber } = await supabase
          .from("barbers").select("id").eq("user_id", user.id).single();
        if (!barber) return;
        barberId = barber.id;
      }
      const { count } = await supabase
        .from("appointments")
        .select("id", { count: "exact", head: true })
        .eq("barber_id", barberId)
        .eq("status", "pending");
      setPendingAppts(count ?? 0);
    }

    fetchPendingAppts();

    const channel = supabase
      .channel(`appshell-barber-appts-${user.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "appointments" },
        () => { fetchPendingAppts(); })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [role, user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push("/login");
  }

  const displayName = profile?.first_name
    ? `${profile.first_name} ${profile.last_name ?? ""}`.trim()
    : user?.email ?? "—";

  return (
    <div className="flex min-h-screen bg-background">
      {/* Mobile overlay */}
      {open && (
        <div
          className="fixed inset-0 z-20 bg-background/80 backdrop-blur-sm md:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-30 flex flex-col w-64 border-r border-border bg-card/60 backdrop-blur-md
          transition-transform duration-300
          ${open ? "translate-x-0" : "-translate-x-full"}
          md:translate-x-0 md:static md:z-auto
        `}
      >
        {/* Logo */}
        <div className="px-5 pt-6 pb-4 border-b border-border">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="h-8 w-8 rounded-lg bg-gradient-gold flex items-center justify-center shrink-0">
              <Scissors className="h-4 w-4 text-primary-foreground" />
            </div>
            <div>
              <div className="font-display text-xl leading-none group-hover:text-gold transition-colors">
                Navaja<span className="text-gold">.</span>
              </div>
              <div className="text-[9px] tracking-mono uppercase text-muted-foreground mt-0.5">
                Barber Co. — Est. 2026
              </div>
            </div>
          </Link>
        </div>

        {/* Rol actual — solo etiqueta */}
        <div className="px-5 pt-4 pb-2">
          <div className="text-[9px] tracking-mono uppercase text-muted-foreground mb-1">— Vista actual</div>
          <div className="px-1 py-1.5 text-[10px] font-medium text-gold tracking-mono uppercase">
            {ROLE_LABELS[userType]}
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-2 overflow-y-auto">
          {sections.map((section) => (
            <div key={section.label} className="mb-4">
              <div className="text-[9px] tracking-mono uppercase text-muted-foreground px-2 py-2">
                {section.label}
              </div>
              {section.items.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href || pathname.startsWith(item.href + "/");
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={`
                      flex items-center gap-3 px-2 py-2.5 rounded-lg text-sm transition-all group mb-0.5
                      ${active
                        ? "bg-gold/10 text-gold"
                        : "text-muted-foreground hover:text-foreground hover:bg-card"
                      }
                    `}
                  >
                    <div className="relative shrink-0">
                      <Icon className="h-4 w-4" />
                      {item.icon === Bell && unread > 0 && (
                        <span className="absolute -top-1.5 -right-1.5 h-3.5 min-w-[14px] px-0.5 rounded-full bg-gold text-[8px] font-bold text-primary-foreground flex items-center justify-center leading-none">
                          {unread > 9 ? "9+" : unread}
                        </span>
                      )}
                      {item.href === "/admin/barberos" && pendingBarbers > 0 && (
                        <span className="absolute -top-1.5 -right-1.5 h-3.5 min-w-[14px] px-0.5 rounded-full bg-warning text-[8px] font-bold text-black flex items-center justify-center leading-none">
                          {pendingBarbers > 9 ? "9+" : pendingBarbers}
                        </span>
                      )}
                      {item.href === "/barbero/citas" && pendingAppts > 0 && (
                        <span className="absolute -top-1.5 -right-1.5 h-3.5 min-w-[14px] px-0.5 rounded-full bg-warning text-[8px] font-bold text-black flex items-center justify-center leading-none">
                          {pendingAppts > 9 ? "9+" : pendingAppts}
                        </span>
                      )}
                    </div>
                    <span className="flex-1">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        {/* User + sign out */}
        <div className="px-4 py-4 border-t border-border">
          <div className="flex items-center gap-3 mb-3">
            <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-xs font-medium text-gold shrink-0 overflow-hidden">
              {profile?.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" />
              ) : (
                displayName.charAt(0).toUpperCase()
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium truncate">{displayName}</div>
              <div className="text-[9px] tracking-mono uppercase text-muted-foreground">
                {ROLE_LABELS[role]}
              </div>
            </div>
          </div>
          <button
            onClick={handleSignOut}
            className="w-full flex items-center gap-2 px-2 py-2 rounded-lg text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all"
          >
            <LogOut className="h-3.5 w-3.5" />
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile topbar */}
        <header className="md:hidden flex items-center gap-3 px-4 py-3 border-b border-border">
          <button
            onClick={() => setOpen(true)}
            className="p-2 rounded-lg hover:bg-muted transition-colors"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="font-display text-lg">
            Navaja<span className="text-gold">.</span>
          </div>
        </header>

        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
