import { createClient } from "@/lib/supabase/client";

function sanitizeFileName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9.\-_]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

export interface UploadedStorageMedia {
  bucket: "entity-media" | "evidence-vault";
  storagePath: string;
  publicOrSignedUrl?: string;
}

/**
 * Uploads an organization logo or public-record individual portrait to `entity-media`.
 * Returns the permanent public URL if Supabase Storage accepts the upload,
 * or null if the user is in offline/demo mode so callers gracefully fall back to local previewUrl.
 */
export async function uploadEntityMediaFile(
  file: File,
  kind: "logos" | "portraits",
  entityHint?: string
): Promise<UploadedStorageMedia | null> {
  const supabase = createClient();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const safeSlug = sanitizeFileName(entityHint || "entity");
  const safeName = sanitizeFileName(file.name);
  const storagePath = `${kind}/${safeSlug}-${Date.now()}-${safeName}`;

  const { error } = await supabase.storage
    .from("entity-media")
    .upload(storagePath, file, {
      contentType: file.type,
      cacheControl: "3600",
      upsert: true,
    });

  if (error) {
    return null;
  }

  const { data: pub } = supabase.storage
    .from("entity-media")
    .getPublicUrl(storagePath);

  return {
    bucket: "entity-media",
    storagePath,
    publicOrSignedUrl: pub.publicUrl,
  };
}

/**
 * Uploads a supporting PDF, image, or short MP4/WebM clip into the private `evidence-vault` bucket.
 * Generates a 1-hour signed URL for immediate preview in the contributor wizard & moderator queue.
 */
export async function uploadEvidenceVaultFile(
  file: File,
  folder: "submissions" | "disputes" = "submissions"
): Promise<UploadedStorageMedia | null> {
  const supabase = createClient();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Submissions require an authenticated contributor; disputes allow anonymous upload under disputes/
  if (folder === "submissions" && !user) return null;

  const prefix = user ? `${folder}/${user.id}` : `${folder}/public`;
  const safeName = sanitizeFileName(file.name);
  const storagePath = `${prefix}/${Date.now()}-${safeName}`;

  const { error } = await supabase.storage
    .from("evidence-vault")
    .upload(storagePath, file, {
      contentType: file.type,
      cacheControl: "3600",
      upsert: true,
    });

  if (error) {
    return null;
  }

  let signedUrl: string | undefined;
  if (user) {
    const { data: signed } = await supabase.storage
      .from("evidence-vault")
      .createSignedUrl(storagePath, 3600);
    signedUrl = signed?.signedUrl;
  }

  return {
    bucket: "evidence-vault",
    storagePath,
    publicOrSignedUrl: signedUrl,
  };
}

/**
 * Generates a fresh 1-hour signed URL for a private `evidence-vault` object.
 * Protected by Supabase Storage RLS (accessible only to the uploader, staff,
 * or public visitors when referenced by an `approved_published` dossier).
 */
export async function getFreshEvidenceUrl(
  storagePath: string,
  expiresInSeconds = 3600
): Promise<string | null> {
  const supabase = createClient();
  if (!supabase || !storagePath) return null;

  const { data, error } = await supabase.storage
    .from("evidence-vault")
    .createSignedUrl(storagePath, expiresInSeconds);

  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}

/**
 * Removes one or more uploaded files from the private `evidence-vault` bucket.
 * Restricted by Supabase Storage RLS (`evidence_vault_delete_staff`).
 */
export async function removeEvidenceVaultFiles(
  storagePaths: string[]
): Promise<boolean> {
  const cleaned = storagePaths.map((p) => p.trim()).filter(Boolean);
  if (cleaned.length === 0) return true;

  const supabase = createClient();
  if (!supabase) return false;

  const { error } = await supabase.storage
    .from("evidence-vault")
    .remove(cleaned);

  return !error;
}


