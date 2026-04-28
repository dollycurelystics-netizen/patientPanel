-- ==========================================
-- SUPABASE / POSTGRESQL SCHEMA DEFINITION
-- Real schema matching actual database tables
-- ==========================================

-- ==========================================
-- 1. Patients Table
-- ==========================================
CREATE TABLE public.patients (
    patient_id SERIAL PRIMARY KEY,
    name       TEXT NOT NULL,
    email      TEXT UNIQUE NOT NULL
);

-- ==========================================
-- 2. Hospitals Table
-- ==========================================
CREATE TABLE public.hospitals (
    hospital_id    SERIAL PRIMARY KEY,
    name           TEXT NOT NULL,
    address        TEXT,
    city           TEXT,
    rating         NUMERIC(3, 2) CHECK (rating >= 0 AND rating <= 5),
    total_reviews  INTEGER DEFAULT 0
);

-- ==========================================
-- 3. Doctors Table
-- ==========================================
CREATE TABLE public.doctors (
    doctor_id      SERIAL PRIMARY KEY,
    name           TEXT NOT NULL,
    specialization TEXT,
    hospital_id    INTEGER REFERENCES public.hospitals(hospital_id) ON DELETE SET NULL
);

-- ==========================================
-- 4. Appointments Table
-- ==========================================
CREATE TYPE public.appointment_status AS ENUM ('Booked', 'Completed', 'Cancelled');

CREATE TABLE public.appointments (
    appointment_id   SERIAL PRIMARY KEY,
    patient_id       INTEGER NOT NULL REFERENCES public.patients(patient_id)  ON DELETE CASCADE,
    doctor_id        INTEGER NOT NULL REFERENCES public.doctors(doctor_id)    ON DELETE CASCADE,
    hospital_id      INTEGER NOT NULL REFERENCES public.hospitals(hospital_id) ON DELETE CASCADE,
    appointment_date DATE NOT NULL,
    time_slot        TEXT,
    status           public.appointment_status DEFAULT 'Booked' NOT NULL
);

-- ==========================================
-- INDEXES
-- ==========================================
CREATE INDEX IF NOT EXISTS idx_appointments_patient_id  ON public.appointments(patient_id);
CREATE INDEX IF NOT EXISTS idx_appointments_hospital_id ON public.appointments(hospital_id);
CREATE INDEX IF NOT EXISTS idx_appointments_doctor_id   ON public.appointments(doctor_id);
CREATE INDEX IF NOT EXISTS idx_appointments_date        ON public.appointments(appointment_date);
CREATE INDEX IF NOT EXISTS idx_hospitals_rating         ON public.hospitals(rating DESC);
CREATE INDEX IF NOT EXISTS idx_doctors_hospital_id      ON public.doctors(hospital_id);

-- ==========================================
-- 5. Tokens Table
-- ==========================================
-- token_number is unique per hospital_id + branch_code on the same day
-- Tokens can repeat across hospitals (e.g. Hospital A → A-01 AND Hospital B → A-01)
CREATE TABLE public.tokens (
    token_id       SERIAL PRIMARY KEY,
    appointment_id INTEGER REFERENCES public.appointments(appointment_id) ON DELETE CASCADE,
    hospital_id    INTEGER NOT NULL REFERENCES public.hospitals(hospital_id) ON DELETE CASCADE,
    doctor_id      INTEGER NOT NULL REFERENCES public.doctors(doctor_id)    ON DELETE CASCADE,
    token_number   INTEGER NOT NULL,
    branch_code    TEXT NOT NULL,
    otp            TEXT NOT NULL,
    status         TEXT NOT NULL DEFAULT 'active',
    created_at     TIMESTAMPTZ DEFAULT NOW()
);

-- Uniqueness: no two tokens with same number in same hospital+branch on the same day
CREATE UNIQUE INDEX uq_hospital_branch_token_daily ON public.tokens (hospital_id, branch_code, token_number, (created_at::DATE));
CREATE INDEX IF NOT EXISTS idx_tokens_hospital_branch ON public.tokens(hospital_id, branch_code);

-- ==========================================
-- SAMPLE DATA (for local testing)
-- ==========================================
INSERT INTO public.patients (name, email) VALUES
  ('John Doe', 'john@example.com');        -- patient_id = 1

INSERT INTO public.hospitals (name, address, city, rating, total_reviews) VALUES
  ('City General Hospital', '123 Main St', 'Mumbai',    4.8, 312),
  ('Apollo Clinic',         '45 Ring Rd',  'Bangalore', 4.5, 198),
  ('Medanta Hospital',      '9 DLF Ave',   'Delhi',     4.2, 145);

INSERT INTO public.doctors (name, specialization, hospital_id) VALUES
  ('Dr. Priya Sharma',  'Cardiology',   1),
  ('Dr. Rahul Mehta',   'Orthopedics',  1),
  ('Dr. Ananya Singh',  'Dermatology',  2);

INSERT INTO public.appointments (patient_id, doctor_id, hospital_id, appointment_date, time_slot, status) VALUES
  (1, 1, 1, '2025-03-10', '10:00 - 11:00 AM', 'Completed'),
  (1, 3, 2, '2025-02-22', '02:00 - 02:30 PM', 'Completed'),
  (1, 2, 1, '2025-04-05', '09:00 - 09:30 AM', 'Booked');
