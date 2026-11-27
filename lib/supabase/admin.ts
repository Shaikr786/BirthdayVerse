import "server-only";
import { createClient } from "@supabase/supabase-js";

// Service-role access is used only on the server to mint short-lived signed URLs
// after the recipient has passed the private access check. Never expose this key.
export function createAdminStorageClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) throw new Error("Supabase server storage credentials are not configured.");
  return createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false }
  });
}

export async function signedStorageUrl(bucket: string, keyOrUrl: string, expiresIn = 900) {
  let key = keyOrUrl;
  // Migrate older records that stored Supabase public-object URLs.
  const marker = `/storage/v1/object/public/${bucket}/`;
  const markerIndex = keyOrUrl.indexOf(marker);
  if (markerIndex >= 0) key = decodeURIComponent(keyOrUrl.slice(markerIndex + marker.length));
  if (/^https:\/\//i.test(key)) return key; // Explicit third-party music links are not uploaded private assets.
  if (!key || key.startsWith("/") || key.includes("..")) throw new Error("Invalid private storage key.");
  const { data, error } = await createAdminStorageClient().storage.from(bucket).createSignedUrl(key, expiresIn);
  if (error || !data?.signedUrl) throw new Error(`Unable to create a private ${bucket} URL.`);
  return data.signedUrl;
}
