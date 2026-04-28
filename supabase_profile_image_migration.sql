-- 1. ADD AVATAR_PATH COLUMN TO PROFILES TABLE
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS avatar_path TEXT;

-- 2. SUPABASE STORAGE BUCKET CREATION
-- Note: It is usually easiest to create buckets via the Supabase Dashboard UI.
-- However, if you are doing it via SQL, you can use the storage.buckets table:
INSERT INTO storage.buckets (id, name, public)
VALUES ('profile-images', 'profile-images', true)
ON CONFLICT (id) DO NOTHING;

-- 3. STORAGE POLICIES
-- Allow public access to view images
CREATE POLICY "Public Access" 
ON storage.objects FOR SELECT 
USING ( bucket_id = 'profile-images' );

-- Allow authenticated users to upload images
CREATE POLICY "Users can upload their own images" 
ON storage.objects FOR INSERT 
WITH CHECK (
    bucket_id = 'profile-images' 
    AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Allow authenticated users to update their own images
CREATE POLICY "Users can update their own images" 
ON storage.objects FOR UPDATE 
USING (
    bucket_id = 'profile-images' 
    AND auth.uid()::text = (storage.foldername(name))[1]
);
