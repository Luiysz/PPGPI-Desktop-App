import { createClient } from "@supabase/supabase-js";

import { createDefaultDb, normalizeDb, normalizeImageLink, uid } from "./db.js";
import { buildZip } from "./zip.js";

// Semua data disimpan di Supabase:
// - dokumen utama  -> tabel public.app_state, baris id = "main" (kolom jsonb)
// - foto dan logo  -> Supabase Storage, bucket "foto" (URL publik disimpan di data)
// - riwayat ubah   -> tabel public.app_history
// Skema tabel + bucket + realtime ada di supabase/schema.sql (tempel ke SQL Editor).
const TABLE = "app_state";
const HISTORY_TABLE = "app_history";
const ROW_ID = "main";
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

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
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error(`Format ${file.name} tidak didukung. Gunakan JPG, PNG, WebP, atau GIF.`);
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error(
      `Ukuran ${file.name} (${(file.size / 1048576).toFixed(1)} MB) melebihi batas 8 MB.`
    );
  }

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

// Server value of app_state.updated_at for the copy we have loaded.
// null means the row does not exist yet.
let lastUpdatedAt = null;
// Last database content that matches the server. Used to build history summaries.
let lastKnownDb = null;

export async function readDb() {
  recordVisit();
  const { data, error } = await sb()
    .from(TABLE)
    .select("data, updated_at")
    .eq("id", ROW_ID)
    .maybeSingle();

  if (error) fail("Membaca database", error);

  if (data && data.data) {
    const loaded = normalizeDb(data.data);
    lastUpdatedAt = data.updated_at;
    lastKnownDb = loaded;
    return loaded;
  }

  lastUpdatedAt = null;
  lastKnownDb = null;
  return createDefaultDb();
}

// Terima perubahan dari perangkat lain tanpa perlu muat ulang halaman.
// Mengembalikan fungsi untuk berhenti mendengarkan.
export function subscribeDb(onChange) {
  const channel = sb()
    .channel("app-state-live")
    .on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: TABLE, filter: `id=eq.${ROW_ID}` },
      payload => {
        const row = payload.new;
        if (!row || !row.data) return;
        const next = normalizeDb(row.data);
        lastUpdatedAt = row.updated_at ?? lastUpdatedAt;
        lastKnownDb = next;
        onChange(next);
      }
    )
    .subscribe();

  return () => {
    try {
      sb().removeChannel(channel);
    } catch {
      /* ignore */
    }
  };
}

const SECTION_LABELS = {
  beranda: "Beranda",
  settings: "Pengaturan situs",
  members: "Data pemuda",
  org: "Badan pengurus",
  pendapatan: "BKU pendapatan",
  belanja: "BKU belanja",
  jadwal: "Jadwal",
  documentation: "Dokumentasi",
  information: "Informasi",
  materi: "Materi"
};

function summarizeChanges(prev, next) {
  if (!prev) return "Menyimpan data";
  const changed = [];
  for (const [key, label] of Object.entries(SECTION_LABELS)) {
    if (JSON.stringify(prev[key]) !== JSON.stringify(next[key])) changed.push(label);
  }
  return changed.length ? "Mengubah: " + changed.join(", ") : "Menyimpan data";
}

// Writes are queued so two quick saves cannot arrive out of order.
let writeQueue = Promise.resolve();

async function pushDb(snapshot) {
  // Optimistic lock: refuse to overwrite data changed by another device.
  const { data: row, error: readError } = await sb()
    .from(TABLE)
    .select("updated_at")
    .eq("id", ROW_ID)
    .maybeSingle();

  if (readError) fail("Menyimpan database", readError);

  if ((row?.updated_at ?? null) !== lastUpdatedAt) {
    throw new Error(
      "Data sudah diubah di perangkat lain. Halaman dimuat ulang otomatis; ulangi perubahan Anda."
    );
  }

  const { data: saved, error } = await sb()
    .from(TABLE)
    .upsert(
      { id: ROW_ID, data: snapshot, updated_at: new Date().toISOString() },
      { onConflict: "id" }
    )
    .select("updated_at")
    .single();

  if (error) fail("Menyimpan database", error);

  lastUpdatedAt = saved?.updated_at ?? lastUpdatedAt;
  return true;
}

async function recordHistory(summary, snapshot) {
  try {
    const { data } = await sb().auth.getUser();
    const user = data?.user;
    if (!user) return;

    const { error } = await sb().from(HISTORY_TABLE).insert({
      changed_by: user.id,
      changed_by_email: user.email || "",
      summary,
      data: snapshot
    });

    if (error) console.warn("Riwayat perubahan gagal dicatat:", error.message);
  } catch (err) {
    console.warn("Riwayat perubahan gagal dicatat:", err.message || err);
  }
}

export function writeDb(db) {
  const snapshot = JSON.parse(JSON.stringify(db));

  const run = async () => {
    const summary = summarizeChanges(lastKnownDb, snapshot);
    await pushDb(snapshot);
    lastKnownDb = snapshot;
    recordHistory(summary, snapshot);
  };

  const save = writeQueue.then(run, run);

  // One failed save must not block the next one.
  writeQueue = save.catch(() => {});

  return save;
}

export async function listHistory(limit = 20) {
  const { data, error } = await sb()
    .from(HISTORY_TABLE)
    .select("id, changed_at, changed_by_email, summary")
    .order("changed_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.warn("Riwayat perubahan gagal dibaca:", error.message);
    return [];
  }

  return data || [];
}

export async function storageInfo() {
  const host = configValid() ? new URL(SUPABASE_URL).hostname : "Supabase (belum dikonfigurasi)";

  return {
    baseDir: `Supabase (cloud) — ${host}`,
    dbFile: `tabel public.${TABLE}, baris id = "${ROW_ID}" (Postgres/JSON)`,
    photoDir: `Supabase Storage, bucket "${BUCKET}"`,
    logoDir: `Supabase Storage, bucket "${BUCKET}" (folder logo)`,
    backupDir: "folder unduhan perangkat (Export JSON / Backup ZIP)"
  };
}

export async function selectLogo() {
  const [file] = await pickFiles({ multiple: false });
  if (!file) return null;

  return uploadImage(file, "logo");
}

export async function selectPhotos(onProgress) {
  const files = await pickFiles({ multiple: true });
  const stored = [];

  for (let i = 0; i < files.length; i++) {
    onProgress?.(i, files.length);
    stored.push(await uploadImage(files[i], "dokumentasi"));
  }

  if (files.length) onProgress?.(files.length, files.length);
  return stored;
}

// Ambil path di dalam bucket dari URL publik. Mengembalikan "" untuk link lain.
export function storagePathOf(value) {
  const url = typeof value === "string" ? value : value?.path || "";
  if (!url) return "";

  const marker = `/storage/v1/object/public/${BUCKET}/`;
  const index = url.indexOf(marker);
  if (index === -1) return "";

  return decodeURIComponent(url.slice(index + marker.length).split("?")[0]);
}

// Hapus file gambar lama di Storage. Link luar (misalnya Google Drive) dilewati.
export async function removeImages(items) {
  const paths = [...new Set((items || []).map(storagePathOf).filter(Boolean))];
  if (!paths.length) return 0;

  const { error } = await sb().storage.from(BUCKET).remove(paths);
  if (error) {
    console.warn("Gagal menghapus gambar lama:", error.message);
    return 0;
  }

  return paths.length;
}

function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportJson(db) {
  const name = `backup-database-ppgpi-${new Date().toISOString().slice(0, 10)}.json`;
  downloadBlob(new Blob([JSON.stringify(db, null, 2)], { type: "application/json" }), name);

  return true;
}

export async function importJson() {
  const [file] = await pickFiles({ accept: "application/json,.json", multiple: false });
  if (!file) return null;

  const parsed = JSON.parse(await file.text());
  const imported = normalizeDb(parsed);

  return imported;
}

export const canZipBackup = true;

function collectImageLinks(db) {
  const links = [];
  const seen = new Set();
  const add = url => {
    const value = (url || "").trim();
    if (!/^https?:\/\//i.test(value) || seen.has(value)) return;
    seen.add(value);
    links.push(value);
  };

  (db.documentation || []).forEach(doc => {
    (doc.photos || []).forEach(photo => add(photo.path));
  });
  add(db.settings?.logoPath);

  return links;
}

function extensionFrom(url, type) {
  const fromType = (type || "").split("/")[1] || "";
  if (/^(jpeg|png|webp|gif)$/i.test(fromType)) return fromType.replace("jpeg", "jpg").toLowerCase();
  const match = /\.([a-z0-9]{2,5})(?:[?#]|$)/i.exec(url);
  return match ? match[1].toLowerCase() : "jpg";
}

export async function createZipBackup(db, onProgress) {
  const entries = [
    { name: "data.json", data: new TextEncoder().encode(JSON.stringify(db, null, 2)) }
  ];
  const links = collectImageLinks(db);
  let added = 0;

  for (let i = 0; i < links.length; i++) {
    onProgress?.(i, links.length);
    try {
      const res = await fetch(links[i], { referrerPolicy: "no-referrer" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = new Uint8Array(await res.arrayBuffer());
      const ext = extensionFrom(links[i], res.headers.get("content-type"));
      entries.push({ name: `gambar/${String(added + 1).padStart(3, "0")}.${ext}`, data });
      added++;
    } catch (err) {
      console.warn("Gambar dilewati saat backup:", links[i], err.message || err);
    }
  }

  onProgress?.(links.length, links.length);

  const date = new Date().toISOString().slice(0, 10);
  downloadBlob(buildZip(entries), `backup-lengkap-ppgpi-${date}.zip`);

  return { images: added, skipped: links.length - added };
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
  const fresh = createDefaultDb();
  await writeDb(fresh);

  try {
    await removeAllImages();
  } catch (err) {
    console.warn(err.message || err);
  }

  return fresh;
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
