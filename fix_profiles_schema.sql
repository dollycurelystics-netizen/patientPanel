-- 1. Safely drop existing policies to avoid conflicts
DROP POLICY IF EXISTS "Users can insert their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can view their profile" ON profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can view their own and family profiles" ON profiles;
DROP POLICY IF EXISTS "Users can insert family profiles" ON profiles;
DROP POLICY IF EXISTS "Users can update their own and family profiles" ON profiles;
DROP POLICY IF EXISTS "Users can delete their family profiles" ON profiles;

-- Also drop the new ones in case this script is run multiple times
DROP POLICY IF EXISTS "Users can view their profile and family" ON profiles;
DROP POLICY IF EXISTS "Users can insert profiles" ON profiles;
DROP POLICY IF EXISTS "Users can update profiles" ON profiles;
DROP POLICY IF EXISTS "Users can delete family profiles" ON profiles;

-- 2. Ensure columns exist before renaming/modifying
DO $$ 
BEGIN
    -- Add owner_id if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'owner_id') THEN
        ALTER TABLE profiles ADD COLUMN owner_id UUID;
    END IF;
    
    -- If user_id exists, migrate data to owner_id and then drop user_id
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'user_id') THEN
        UPDATE profiles SET owner_id = user_id WHERE owner_id IS NULL;
        ALTER TABLE profiles DROP COLUMN user_id CASCADE;
    END IF;

    -- If id has a foreign key constraint to auth.users, we must drop it to allow family members
    DECLARE
        fk_name text;
    BEGIN
        SELECT tc.constraint_name INTO fk_name
        FROM information_schema.table_constraints tc
        JOIN information_schema.key_column_usage kcu
          ON tc.constraint_name = kcu.constraint_name
        WHERE tc.table_name = 'profiles'
          AND kcu.column_name = 'id'
          AND tc.constraint_type = 'FOREIGN KEY';

        IF fk_name IS NOT NULL THEN
            EXECUTE 'ALTER TABLE profiles DROP CONSTRAINT ' || fk_name;
        END IF;
    END;

    -- Add missing columns if they don't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'age') THEN
        ALTER TABLE profiles ADD COLUMN age INT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'is_primary') THEN
        ALTER TABLE profiles ADD COLUMN is_primary BOOLEAN DEFAULT false;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'relationship') THEN
        ALTER TABLE profiles ADD COLUMN relationship TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'is_emergency_contact') THEN
        ALTER TABLE profiles ADD COLUMN is_emergency_contact BOOLEAN DEFAULT false;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'dob') THEN
        ALTER TABLE profiles ADD COLUMN dob DATE;
    END IF;
END $$;

-- 3. Fix data consistency
-- Ensure primary users have is_primary = true and relationship = 'self'
-- We define a primary user as someone whose id matches an auth.users id
UPDATE profiles
SET 
    is_primary = true,
    relationship = 'self',
    owner_id = id
WHERE id IN (SELECT id FROM auth.users);

-- For family members (where id != owner_id), ensure is_primary = false
UPDATE profiles
SET is_primary = false
WHERE id != owner_id OR owner_id IS NULL;

-- 4. Enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- 5. Create new clean RLS policies
-- SELECT: Users can view their own profile OR any profile they own
CREATE POLICY "Users can view their profile and family"
ON profiles
FOR SELECT
USING (auth.uid() = id OR auth.uid() = owner_id);

-- INSERT: Users can insert their own profile OR a family member they own
CREATE POLICY "Users can insert profiles"
ON profiles
FOR INSERT
WITH CHECK (auth.uid() = id OR auth.uid() = owner_id);

-- UPDATE: Users can update their own profile OR a family member they own
CREATE POLICY "Users can update profiles"
ON profiles
FOR UPDATE
USING (auth.uid() = id OR auth.uid() = owner_id)
WITH CHECK (auth.uid() = id OR auth.uid() = owner_id);

-- DELETE: Users can delete family members they own
CREATE POLICY "Users can delete family profiles"
ON profiles
FOR DELETE
USING (auth.uid() = owner_id AND id != auth.uid());

-- 6. Create RPC function for Signup to bypass RLS when email confirmation is enabled
-- (Because the user has no session yet, auth.uid() is null during signup)
CREATE OR REPLACE FUNCTION create_signup_profile(
  p_id UUID,
  p_full_name TEXT,
  p_phone TEXT,
  p_location TEXT,
  p_gender TEXT,
  p_age INT
)
RETURNS VOID AS $$
BEGIN
  INSERT INTO profiles (id, owner_id, full_name, phone, location, gender, age, is_primary, relationship)
  VALUES (p_id, p_id, p_full_name, p_phone, p_location, p_gender, p_age, true, 'self')
  ON CONFLICT (id) DO UPDATE
  SET
    owner_id = EXCLUDED.owner_id,
    full_name = EXCLUDED.full_name,
    phone = EXCLUDED.phone,
    location = EXCLUDED.location,
    gender = EXCLUDED.gender,
    age = EXCLUDED.age;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
