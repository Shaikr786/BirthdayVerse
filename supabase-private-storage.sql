-- Run in the Supabase SQL Editor for the production project.
-- These buckets must be PRIVATE. Signed URLs are minted by the server only
-- after the recipient password has been verified.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('birthday-media', 'birthday-media', FALSE, 104857600, ARRAY['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','video/quicktime'])
ON CONFLICT (id) DO UPDATE SET public = FALSE, file_size_limit = EXCLUDED.file_size_limit, allowed_mime_types = EXCLUDED.allowed_mime_types;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('birthday-audio', 'birthday-audio', FALSE, 52428800, ARRAY['audio/mpeg','audio/mp4','audio/wav','audio/ogg','audio/aac','audio/flac','audio/x-m4a'])
ON CONFLICT (id) DO UPDATE SET public = FALSE, file_size_limit = EXCLUDED.file_size_limit, allowed_mime_types = EXCLUDED.allowed_mime_types;

UPDATE storage.buckets SET public = FALSE WHERE id IN ('birthday-media', 'birthday-audio');

-- Remove the common broad public-read policy name if it was created earlier.
DROP POLICY IF EXISTS "Public Access" ON storage.objects;
DROP POLICY IF EXISTS "Public read birthday media" ON storage.objects;
DROP POLICY IF EXISTS "Public read birthday audio" ON storage.objects;

DROP POLICY IF EXISTS "BV creators read own private birthday media" ON storage.objects;
CREATE POLICY "BV creators read own private birthday media"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'birthday-media' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "BV creators upload own private birthday media" ON storage.objects;
CREATE POLICY "BV creators upload own private birthday media"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'birthday-media' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "BV creators update own private birthday media" ON storage.objects;
CREATE POLICY "BV creators update own private birthday media"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'birthday-media' AND (storage.foldername(name))[1] = auth.uid()::text)
WITH CHECK (bucket_id = 'birthday-media' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "BV creators delete own private birthday media" ON storage.objects;
CREATE POLICY "BV creators delete own private birthday media"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'birthday-media' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "BV creators read own private birthday audio" ON storage.objects;
CREATE POLICY "BV creators read own private birthday audio"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'birthday-audio' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "BV creators upload own private birthday audio" ON storage.objects;
CREATE POLICY "BV creators upload own private birthday audio"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'birthday-audio' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "BV creators update own private birthday audio" ON storage.objects;
CREATE POLICY "BV creators update own private birthday audio"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'birthday-audio' AND (storage.foldername(name))[1] = auth.uid()::text)
WITH CHECK (bucket_id = 'birthday-audio' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "BV creators delete own private birthday audio" ON storage.objects;
CREATE POLICY "BV creators delete own private birthday audio"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'birthday-audio' AND (storage.foldername(name))[1] = auth.uid()::text);
