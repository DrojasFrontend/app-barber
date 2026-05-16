-- ============================================
-- APP PARA BARBEROS - Schema PostgreSQL/Supabase
-- ============================================

-- Tipos ENUM
CREATE TYPE user_type AS ENUM ('cliente', 'barbero', 'admin');
CREATE TYPE appointment_status AS ENUM ('pending', 'confirmed', 'completed', 'cancelled', 'no_show');
CREATE TYPE day_of_week AS ENUM ('lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo');
CREATE TYPE notification_type AS ENUM (
  'cita_confirmada',
  'cita_cancelada',
  'cita_completada',
  'recordatorio_24h',
  'recordatorio_1h',
  'nueva_reserva',
  'no_show',
  'nueva_resena'
);

-- ============================================
-- 1. PROFILES (extiende Supabase Auth)
-- ============================================
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  user_type user_type NOT NULL,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  phone TEXT,
  avatar_url TEXT,
  email_verified BOOLEAN DEFAULT FALSE,
  receive_reminders BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- 2. BARBERSHOPS
-- ============================================
CREATE TABLE barbershops (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  address TEXT,
  phone TEXT,
  owner_id UUID NOT NULL REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- 3. BARBERS
-- ============================================
CREATE TABLE barbers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
  barbershop_id UUID NOT NULL REFERENCES barbershops(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  description TEXT,
  experience_years INTEGER DEFAULT 0,
  avatar_url TEXT,
  instagram TEXT,
  whatsapp TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- 4. SERVICES
-- ============================================
CREATE TABLE services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  barber_id UUID NOT NULL REFERENCES barbers(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 30,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- 5. SCHEDULES (horarios regulares por día)
-- ============================================
CREATE TABLE schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  barber_id UUID NOT NULL REFERENCES barbers(id) ON DELETE CASCADE,
  day_of_week day_of_week NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(barber_id, day_of_week)
);

-- ============================================
-- 6. AVAILABILITY OVERRIDES (vacaciones, horarios especiales)
-- ============================================
CREATE TABLE availability_overrides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  barber_id UUID NOT NULL REFERENCES barbers(id) ON DELETE CASCADE,
  override_date DATE NOT NULL,
  is_available BOOLEAN DEFAULT FALSE,
  start_time TIME,
  end_time TIME,
  reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(barber_id, override_date)
);

-- ============================================
-- 7. APPOINTMENTS
-- ============================================
CREATE TABLE appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES profiles(id),
  barber_id UUID NOT NULL REFERENCES barbers(id),
  service_id UUID NOT NULL REFERENCES services(id),
  scheduled_date DATE NOT NULL,
  scheduled_time TIME NOT NULL,
  end_time TIME NOT NULL,
  status appointment_status DEFAULT 'pending',
  confirmed_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  no_show_at TIMESTAMPTZ,
  cancelled_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Cliente no puede tener dos citas abiertas
CREATE UNIQUE INDEX idx_one_open_appointment_per_client
  ON appointments (client_id)
  WHERE status IN ('pending', 'confirmed');

-- ============================================
-- 8. REVIEWS
-- ============================================
CREATE TABLE reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id UUID NOT NULL UNIQUE REFERENCES appointments(id),
  client_id UUID NOT NULL REFERENCES profiles(id),
  barber_id UUID NOT NULL REFERENCES barbers(id),
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- 9. NOTIFICATIONS
-- ============================================
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type notification_type NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  data JSONB DEFAULT '{}',
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- 10. FAVORITES
-- ============================================
CREATE TABLE favorites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  barber_id UUID NOT NULL REFERENCES barbers(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(client_id, barber_id)
);

-- ============================================
-- 11. PRICE HISTORY (auditoría de cambios de precio)
-- ============================================
CREATE TABLE price_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_id UUID NOT NULL REFERENCES services(id) ON DELETE CASCADE,
  old_price DECIMAL(10,2) NOT NULL,
  new_price DECIMAL(10,2) NOT NULL,
  changed_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- INDEXES
-- ============================================
CREATE INDEX idx_barbers_barbershop ON barbers(barbershop_id);
CREATE INDEX idx_services_barber ON services(barber_id);
CREATE INDEX idx_appointments_client ON appointments(client_id);
CREATE INDEX idx_appointments_barber ON appointments(barber_id);
CREATE INDEX idx_appointments_date ON appointments(scheduled_date);
CREATE INDEX idx_appointments_status ON appointments(status);
CREATE INDEX idx_reviews_barber ON reviews(barber_id);
CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_unread ON notifications(user_id) WHERE read = FALSE;
CREATE INDEX idx_schedules_barber ON schedules(barber_id);

-- ============================================
-- VIEWS
-- ============================================

-- Rating promedio por barbero
CREATE VIEW barber_ratings AS
SELECT
  barber_id,
  ROUND(AVG(rating)::numeric, 1) AS avg_rating,
  COUNT(*) AS total_reviews
FROM reviews
GROUP BY barber_id;

-- Estadísticas de no-show por cliente
CREATE VIEW client_no_shows AS
SELECT
  client_id,
  COUNT(*) AS total_no_shows
FROM appointments
WHERE status = 'no_show'
GROUP BY client_id;

-- ============================================
-- FUNCTIONS
-- ============================================

-- Actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tr_profiles_updated_at BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER tr_barbershops_updated_at BEFORE UPDATE ON barbershops FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER tr_barbers_updated_at BEFORE UPDATE ON barbers FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER tr_services_updated_at BEFORE UPDATE ON services FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER tr_appointments_updated_at BEFORE UPDATE ON appointments FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER tr_reviews_updated_at BEFORE UPDATE ON reviews FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Registrar cambios de precio automáticamente
CREATE OR REPLACE FUNCTION log_price_change()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.price IS DISTINCT FROM NEW.price THEN
    INSERT INTO price_history (service_id, old_price, new_price)
    VALUES (NEW.id, OLD.price, NEW.price);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tr_services_price_change BEFORE UPDATE ON services FOR EACH ROW EXECUTE FUNCTION log_price_change();

-- ============================================
-- RLS (Row Level Security)
-- ============================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE barbershops ENABLE ROW LEVEL SECURITY;
ALTER TABLE barbers ENABLE ROW LEVEL SECURITY;
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE availability_overrides ENABLE ROW LEVEL SECURITY;

-- Profiles: usuario ve su propio perfil, todos pueden ver perfiles públicos
CREATE POLICY profiles_select ON profiles FOR SELECT USING (TRUE);
CREATE POLICY profiles_update ON profiles FOR UPDATE USING (auth.uid() = id);

-- Barbershops: todos pueden ver, solo owner puede editar
CREATE POLICY barbershops_select ON barbershops FOR SELECT USING (TRUE);
CREATE POLICY barbershops_update ON barbershops FOR UPDATE USING (auth.uid() = owner_id);

-- Barbers: todos ven barberos activos
CREATE POLICY barbers_select ON barbers FOR SELECT USING (TRUE);
CREATE POLICY barbers_update ON barbers FOR UPDATE USING (auth.uid() = user_id);

-- Services: todos ven servicios activos, barbero edita los suyos
CREATE POLICY services_select ON services FOR SELECT USING (TRUE);
CREATE POLICY services_insert ON services FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM barbers WHERE id = barber_id AND user_id = auth.uid())
);
CREATE POLICY services_update ON services FOR UPDATE USING (
  EXISTS (SELECT 1 FROM barbers WHERE id = barber_id AND user_id = auth.uid())
);

-- Appointments: cliente ve las suyas, barbero ve las suyas
CREATE POLICY appointments_select ON appointments FOR SELECT USING (
  auth.uid() = client_id
  OR EXISTS (SELECT 1 FROM barbers WHERE id = barber_id AND user_id = auth.uid())
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND user_type = 'admin')
);
CREATE POLICY appointments_insert ON appointments FOR INSERT WITH CHECK (auth.uid() = client_id);
CREATE POLICY appointments_update ON appointments FOR UPDATE USING (
  auth.uid() = client_id
  OR EXISTS (SELECT 1 FROM barbers WHERE id = barber_id AND user_id = auth.uid())
);

-- Reviews: todos ven, cliente crea/edita las suyas
CREATE POLICY reviews_select ON reviews FOR SELECT USING (TRUE);
CREATE POLICY reviews_insert ON reviews FOR INSERT WITH CHECK (auth.uid() = client_id);
CREATE POLICY reviews_update ON reviews FOR UPDATE USING (auth.uid() = client_id);
CREATE POLICY reviews_delete ON reviews FOR DELETE USING (auth.uid() = client_id);

-- Notifications: solo el dueño
CREATE POLICY notifications_select ON notifications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY notifications_update ON notifications FOR UPDATE USING (auth.uid() = user_id);

-- Favorites: solo el dueño
CREATE POLICY favorites_select ON favorites FOR SELECT USING (auth.uid() = client_id);
CREATE POLICY favorites_insert ON favorites FOR INSERT WITH CHECK (auth.uid() = client_id);
CREATE POLICY favorites_delete ON favorites FOR DELETE USING (auth.uid() = client_id);

-- Schedules: todos ven, barbero edita los suyos
CREATE POLICY schedules_select ON schedules FOR SELECT USING (TRUE);
CREATE POLICY schedules_insert ON schedules FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM barbers WHERE id = barber_id AND user_id = auth.uid())
);
CREATE POLICY schedules_update ON schedules FOR UPDATE USING (
  EXISTS (SELECT 1 FROM barbers WHERE id = barber_id AND user_id = auth.uid())
);

-- Availability overrides: todos ven, barbero edita los suyos
CREATE POLICY overrides_select ON availability_overrides FOR SELECT USING (TRUE);
CREATE POLICY overrides_insert ON availability_overrides FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM barbers WHERE id = barber_id AND user_id = auth.uid())
);
CREATE POLICY overrides_update ON availability_overrides FOR UPDATE USING (
  EXISTS (SELECT 1 FROM barbers WHERE id = barber_id AND user_id = auth.uid())
);
