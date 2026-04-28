-- Add language column to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS language TEXT DEFAULT 'en';

-- Ensure only valid language codes are allowed
ALTER TABLE public.profiles ADD CONSTRAINT check_valid_language 
CHECK (language IN ('en', 'hi', 'te', 'ta', 'bn', 'mr', 'kn', 'gu', 'ml', 'pa'));

-- Notify postgrest to reload schema
NOTIFY pgrst, 'reload schema';
