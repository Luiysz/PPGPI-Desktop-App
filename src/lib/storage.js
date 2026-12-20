import { createClient } from "@supabase/supabase-js";

import { createDefaultDb, normalizeDb, normalizeImageLink, uid } from "./db.js";

// Semua data disimpan di Supabase:
// - dokumen utama  -> tabel public.app_state, baris id = "main" (kolom jsonb)
// - foto dan logo  -> Supabase Storage, bucket "foto" (URL publik disimpan di data)
// Skema tabel + bucket ada di supabase/schema.sql (tempel ke SQL Editor).
const TABLE = "app_state";
const ROW_ID = "main";

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || "").trim();
const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY || "").trim();
const BUCKET = (import.meta.env.VITE_SUPABASE_BUCKET || "foto").trim();

// Anon key is either the legacy JWT (eyJ...) or the new publishable key
// (sb_publishable_...). A JWT secret, service_role key or database password
// pasted here would only produce a 401 "Invalid API key" later.
const looksLikeAnonKey =
  /^eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(SUPABASE_ANON_KEY) ||
  /^sb_publishable_[A-Za-z0-9_-]{10,}$/.test(SUPABASE_ANON_KEY);

function configValid() {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return false;

  try {
    const host = new URL(SUPABASE_URL).hostname;
    if (!/^[a-z0-9]{10,}\.supabase\.co$/.test(host)) return false;
  } catch {
    return false;
  }

  return looksLikeAnonKey;
}

export const isConfigured = configValid();

export const setupHint =
  "Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di file .env, lalu jalankan ulang npm run dev. " +
  "Untuk key, ambil anon public / publishable key dari Project Settings -> API Keys " +
  "(bukan JWT secret, service_role, atau password database).";

let client = null;

function sb() {
  if (!configValid()) throw new Error("Supabase belum dikonfigurasi. " + setupHint);
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true }
    });
  }

  return client;
}

function fail(action, error) {
  const message = error?.message || String(error);
  const missingTable = error?.code === "42P01" || /does not exist/i.test(message);

  throw new Error(
    action +
      " gagal: " +
      message +
      (missingTable ? " Jalankan supabase/schema.sql di SQL Editor Supabase." : "")
  );
}

// Synchronous because it is called during render: Supabase paths are already
// full public URLs, older records may still hold a base64 data URL.
export function imageSrc(img) {
  if (!img) return "";

  const path = (img.path || "").trim();
  if (/^https?:\/\//i.test(path) || path.startsWith("//")) return normalizeImageLink(path);

  return img.dataUrl || "";
}

export async function hydrate(db) {
  return db;
}

function pickFiles({ accept = "image/*", multiple = false }) {
  return new Promise(resolve => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.multiple = multiple;
    input.style.display = "none";
    document.body.appendChild(input);

    const finish = files => {
      input.remove();
      resolve(files);
    };

    input.onchange = () => finish(Array.from(input.files || []));
    input.addEventListener("cancel", () => finish([]));
    input.click();
  });
}

async function uploadImage(file, folder) {
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `${folder}/${uid()}.${ext}`;

  const { error } = await sb()
    .storage.from(BUCKET)
    .upload(path, file, {
      cacheControl: "31536000",
      contentType: file.type || undefined,
      upsert: false
    });

  if (error) fail("Upload gambar (" + file.name + ")", error);

  const { data } = sb().storage.from(BUCKET).getPublicUrl(path);

  return { id: path, path: data.publicUrl, name: file.name };
}

// Count one page load, without blocking the application if analytics is unavailable.
let visitRecorded = false;
function recordVisit() {
  if (visitRecorded) return;
  visitRecorded = true;
  sb().rpc("record_app_visit").then(({ error }) => {
    if (error) console.warn("Pencatatan kunjungan gagal:", error.message);
  }).catch(err => console.warn("Pencatatan kunjungan gagal:", err.message));
}

export async function readDb() {
  recordVisit();
  const { data, error } = await sb()
    .from(TABLE)
    .select("data")
    .eq("id", ROW_ID)
    .maybeSingle();

  if (error) fail("Membaca database", error);

  if (data && data.data) return normalizeDb(data.data);

  const fresh = createDefaultDb();
  return fresh;
}

// Writes are queued so two quick saves cannot arrive out of order.
let writeQueue = Promise.resolve();

async function pushDb(snapshot) {
  const { error } = await sb()
    .from(TABLE)
    .upsert({ id: ROW_ID, data: snapshot, updated_at: new Date().toISOString() }, { onConflict: "id" });

  if (error) fail("Menyimpan database", error);

  return true;
}

export function writeDb(db) {
  const snapshot = JSON.parse(JSON.stringify(db));
  const save = writeQueue.then(
    () => pushDb(snapshot),
    () => pushDb(snapshot)
  );

  // One failed save must not block the next one.
  writeQueue = save.catch(() => {});

  return save;
}

export async function storageInfo() {
  const host = configValid() ? new URL(SUPABASE_URL).hostname : "Supabase (belum dikonfigurasi)";

  return {
    baseDir: `Supabase (cloud) — ${host}`,
    dbFile: `tabel public.${TABLE}, baris id = "${ROW_ID}" (Postgres/JSON)`,
    photoDir: `Supabase Storage, bucket "${BUCKET}"`,
    logoDir: `Supabase Storage, bucket "${BUCKET}" (folder logo)`,
    backupDir: "folder unduhan perangkat (Export JSON)"
  };
}

export async function selectLogo() {
  const [file] = await pickFiles({ multiple: false });
  if (!file) return null;

  return uploadImage(file, "logo");
}

export async function selectPhotos() {
  const files = await pickFiles({ multiple: true });
  const stored = [];

  for (const file of files) stored.push(await uploadImage(file, "dokumentasi"));

  return stored;
}

export async function exportJson(db) {
  const name = `backup-database-ppgpi-${new Date().toISOString().slice(0, 10)}.json`;
  const blob = new Blob([JSON.stringify(db, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  return true;
}

export async function importJson() {
  const [file] = await pickFiles({ accept: "application/json,.json", multiple: false });
  if (!file) return null;

  const parsed = JSON.parse(await file.text());
  const imported = normalizeDb(parsed);

  return imported;
}

export const canZipBackup = false;

export async function createZipBackup() {
  return false;
}

export async function openStorageFolder() {
  return false;
}

async function listPaths(prefix) {
  const { data, error } = await sb().storage.from(BUCKET).list(prefix, { limit: 1000 });
  if (error) fail("Membaca daftar gambar", error);

  const paths = [];

  for (const item of data || []) {
    const full = prefix ? `${prefix}/${item.name}` : item.name;
    if (item.id) paths.push(full);
    else paths.push(...(await listPaths(full)));
  }

  return paths;
}

async function removeAllImages() {
  const paths = [...(await listPaths("dokumentasi")), ...(await listPaths("logo"))];

  for (let i = 0; i < paths.length; i += 100) {
    const { error } = await sb().storage.from(BUCKET).remove(paths.slice(i, i + 100));
    if (error) fail("Menghapus gambar", error);
  }
}

export async function resetDb() {
  await writeDb(createDefaultDb());

  try {
    await removeAllImages();
  } catch (err) {
    console.warn(err.message || err);
  }

  return createDefaultDb();
}

export async function print() {
  window.print();
  return true;
}

export function authClient() { return sb(); }
export async function isEditor(userId) {
  if (!userId) return false;
  const { data, error } = await sb().from("editor_accounts").select("user_id").eq("user_id", userId).maybeSingle();
  if (error) throw error;
  return !!data;
}
