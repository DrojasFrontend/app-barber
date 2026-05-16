// Datos de ejemplo — se usan como fallback cuando no hay datos reales en Supabase

export const appointments = [
  { id: "1", barberId: "1", client: "Carlos Méndez",  service: "Corte clásico",  price: 25, time: "09:00", date: "Hoy",     status: "confirmada" },
  { id: "2", barberId: "1", client: "Luis García",     service: "Corte + Barba",  price: 40, time: "10:00", date: "Hoy",     status: "confirmada" },
  { id: "3", barberId: "1", client: "Andrés Torres",   service: "Barba",          price: 20, time: "11:30", date: "Hoy",     status: "completada" },
  { id: "4", barberId: "1", client: "Pedro Salinas",   service: "Diseño de barba",price: 30, time: "13:00", date: "Hoy",     status: "confirmada" },
  { id: "5", barberId: "1", client: "Marco Ríos",      service: "Corte clásico",  price: 25, time: "15:00", date: "Hoy",     status: "confirmada" },
  { id: "6", barberId: "1", client: "Felipe Mora",     service: "Corte + Barba",  price: 40, time: "09:30", date: "Mañana", status: "confirmada" },
  { id: "7", barberId: "1", client: "Juan Pérez",      service: "Barba",          price: 20, time: "11:00", date: "Mañana", status: "confirmada" },
];

export const weekSchedule = [
  { day: "Lunes",     dayKey: 1, open: "09:00", close: "18:00", closed: false },
  { day: "Martes",    dayKey: 2, open: "09:00", close: "18:00", closed: false },
  { day: "Miércoles", dayKey: 3, open: "09:00", close: "18:00", closed: false },
  { day: "Jueves",    dayKey: 4, open: "09:00", close: "18:00", closed: false },
  { day: "Viernes",   dayKey: 5, open: "09:00", close: "19:00", closed: false },
  { day: "Sábado",    dayKey: 6, open: "09:00", close: "15:00", closed: false },
  { day: "Domingo",   dayKey: 0, open: "09:00", close: "13:00", closed: true  },
];

export const barbers = [
  {
    id: "1",
    name: "Rafael Montoya",
    experience: 12,
    rating: 4.9,
    reviewsCount: 87,
    specialty: "Navaja clásica",
    specialties: ["Navaja clásica", "Barba", "Corte clásico"],
    bio: "Maestro barbero con 12 años de oficio. Especialista en técnica de navaja clásica y perfilado de barba al estilo español.",
    instagram: "@rafamontoya",
    photo: "/barbers/barbero-1.jpeg",
  },
  {
    id: "2",
    name: "Luis Herrera",
    experience: 7,
    rating: 4.8,
    reviewsCount: 64,
    specialty: "Fade & diseños",
    specialties: ["Fade", "Diseños", "Corte + Barba"],
    bio: "Experto en fades y diseños modernos. Formado en Nueva York, trae lo mejor del estilo urbano contemporáneo.",
    instagram: "@luisherreracuts",
    photo: "/barbers/barbero-2.jpeg",
  },
  {
    id: "3",
    name: "Carlos Ríos",
    experience: 5,
    rating: 4.7,
    reviewsCount: 41,
    specialty: "Barba & contorno",
    specialties: ["Barba", "Diseño de barba", "Contorno"],
    bio: "Especialista en barba y contorno facial. Cada detalle importa para lograr el look perfecto.",
    instagram: "@carlosriosbarber",
    photo: "/barbers/barbero-3.jpeg",
  },
  {
    id: "4",
    name: "Andrés Soto",
    experience: 9,
    rating: 4.9,
    reviewsCount: 93,
    specialty: "Coloración & corte",
    specialties: ["Coloración", "Corte clásico", "Afeitado a navaja"],
    bio: "Barbero creativo con dominio en coloración y cortes de autor. Cada cliente es un lienzo.",
    instagram: "@andressotobarber",
    photo: "/barbers/barbero-4.jpeg",
  },
];

export const notifications = [
  { id: "n1", type: "success", title: "Cita confirmada",        body: "Tu cita con Rafael Montoya el Vie 15 May a las 18:00 fue confirmada.", time: "Hace 5 min" },
  { id: "n2", type: "info",    title: "Recordatorio 24h",       body: "Mañana tienes cita: Corte + Barba con Luis Herrera a las 10:00.", time: "Hace 1h" },
  { id: "n3", type: "warning", title: "Cita cancelada",         body: "El barbero canceló tu cita del 10 May. Puedes reagendar sin costo.", time: "Hace 3h" },
  { id: "n4", type: "info",    title: "Recordatorio 1h",        body: "Tu cita comienza en 1 hora. ¡No olvides llegar puntual!", time: "Ayer" },
  { id: "n5", type: "success", title: "Reseña publicada",       body: "Tu reseña de 5 estrellas para Rafael fue publicada exitosamente.", time: "Ayer" },
];

export const services = [
  { id: "s1", name: "Corte clásico",      duration: 30, price: 18, active: true  },
  { id: "s2", name: "Barba",              duration: 20, price: 12, active: true  },
  { id: "s3", name: "Corte + Barba",      duration: 45, price: 26, active: true  },
  { id: "s4", name: "Diseño de barba",    duration: 30, price: 20, active: true  },
  { id: "s5", name: "Afeitado a navaja",  duration: 30, price: 22, active: false },
];

export const reviews = [
  { id: "rv1", barberId: "1", client: "Pedro Salas",  rating: 5, comment: "Excelente corte, muy profesional y detallista.", date: "10 May 2026" },
  { id: "rv2", barberId: "1", client: "Marco Ríos",   rating: 4, comment: "Buen trabajo, puntual y buen ambiente.", date: "5 May 2026" },
  { id: "rv3", barberId: "1", client: "Felipe Mora",  rating: 5, comment: "El mejor corte que me han hecho. Volveré.", date: "28 Abr 2026" },
  { id: "rv4", barberId: "2", client: "Carlos M.",    rating: 5, comment: "Fade impecable, totalmente recomendado.", date: "8 May 2026" },
  { id: "rv5", barberId: "2", client: "Juan P.",      rating: 4, comment: "Muy buen trabajo con el diseño.", date: "2 May 2026" },
  { id: "rv6", barberId: "3", client: "Andrés T.",    rating: 5, comment: "Domina la barba como nadie.", date: "7 May 2026" },
  { id: "rv7", barberId: "4", client: "Luis G.",      rating: 5, comment: "Creativo y preciso. Arte puro.", date: "9 May 2026" },
];

// Slots de tiempo para disponibilidad (cada 30 min, 09:00–18:00)
export const timeSlots = [
  "09:00","09:30","10:00","10:30","11:00","11:30",
  "12:00","12:30","13:00","14:00","14:30","15:00",
  "15:30","16:00","16:30","17:00","17:30","18:00",
];
export const takenSlots = ["09:00","10:00","11:30","14:00","16:00"];
