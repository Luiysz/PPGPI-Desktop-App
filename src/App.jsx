import { useCallback, useEffect, useState } from "react";

import Beranda from "./views/Beranda.jsx";
import Jadwal from "./views/Jadwal.jsx";
import Statistik from "./views/Statistik.jsx";
import Struktur from "./views/Struktur.jsx";
import Bku from "./views/Bku.jsx";
import Dokumentasi from "./views/Dokumentasi.jsx";
import Informasi from "./views/Informasi.jsx";
import Materi from "./views/Materi.jsx";
import LogoView from "./views/LogoView.jsx";
import Backup from "./views/Backup.jsx";

import {
  authClient,
  isEditor,
  hydrate,
  imageSrc,
  isConfigured,
  print as printPageNative,
  readDb,
  writeDb
} from "./lib/storage.js";

const VIEWS = [
  { id: "beranda", label: "Beranda", Component: Beranda },
  { id: "jadwal", label: "Jadwal Ibadah", Component: Jadwal },
  { id: "statistik", label: "Data Pemuda", Component: Statistik },
  { id: "struktur", label: "Badan Pengurus", Component: Struktur },
  { id: "bku", label: "BKU", Component: Bku },
  { id: "dokumentasi", label: "Dokumentasi", Component: Dokumentasi },
  { id: "informasi", label: "Informasi", Component: Informasi },
  { id: "materi", label: "Materi", Component: Materi },
  { id: "logo", label: "Logo", Component: LogoView },
  { id: "backup", label: "Backup & Impor", Component: Backup }
];

const EDITOR_ONLY_VIEWS = ["logo", "backup"];

export default function App() {
  const [db, setDb] = useState(null);
  const [editor, setEditor] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);

  useEffect(() => {
    document.body.classList.toggle("read-only", !editor);
    return () => document.body.classList.remove("read-only");
  }, [editor]);

  useEffect(() => {
    if (!isConfigured) return;
    let active = true;
    let generation = 0;
    const update = async session => {
      const current = ++generation;
      if (active) setEditor(false);
      try {
        const allowed = session?.user ? await isEditor(session.user.id) : false;
        if (active && current === generation) setEditor(allowed);
      } catch (err) {
        if (active && current === generation) setAuthError("Tidak dapat memeriksa izin akun: " + err.message);
      }
    };
    const client = authClient();
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, session) => {
      setTimeout(() => { if (active) update(session); }, 0);
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  const login = async event => {
    event.preventDefault();
    setAuthBusy(true); setAuthError("");
    try {
      const { data, error } = await authClient().auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
      if (!await isEditor(data.user.id)) {
        await authClient().auth.signOut();
        throw new Error("Akun ini belum diberi izin sebagai editor.");
      }
      setEditor(true); setPassword(""); setView("beranda");
    } catch (err) { setAuthError(err.message || "Login gagal."); }
    finally { setAuthBusy(false); }
  };
  const logout = async () => {
    const { error } = await authClient().auth.signOut();
    if (error) { alert("Gagal keluar: " + error.message); return; }
    setEditor(false); setView("beranda");
  };
  const [view, setView] = useState("beranda");
  const [printing, setPrinting] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isConfigured) return undefined;

    let cancelled = false;

    (async () => {
      try {
        const loaded = await readDb();
        await hydrate(loaded);
        if (!cancelled) setDb(loaded);
      } catch (err) {
        if (!cancelled) setError(err.message || String(err));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const saveDb = useCallback(async next => {
    if (!editor) throw new Error("Silakan login untuk mengubah data.");
    try {
      await writeDb(next);
      setDb(next);
    } catch (err) {
      alert("Gagal menyimpan data: " + (err.message || err));
      throw err;
    }
  }, [editor]);

  const printPage = useCallback(async id => {
    setPrinting(id);

    // Let the print-only layout render before the print dialog opens.
    await new Promise(resolve => setTimeout(resolve, 250));
    document.querySelectorAll("details").forEach(el => {
      el.open = true;
    });

    try {
      await printPageNative();
    } catch (err) {
      console.error(err);
    }

    setTimeout(() => setPrinting(null), 500);
  }, []);

  const logoUrl = db
    ? imageSrc(
        db.settings.logoPath
          ? { path: db.settings.logoPath }
          : db.settings.logo
            ? { dataUrl: db.settings.logo }
            : null
      )
    : "";

  useEffect(() => {
    document.body.classList.toggle("has-logo", !!logoUrl);
  }, [logoUrl]);

  if (!isConfigured || error) {
    return (
      <div className="boot maintenance" role="alert">
        <div className="maintenance-code">404</div>
        <h1>Sedang Dalam Pemeliharaan Sistem</h1>
        <p>Hubungi admin.</p>
      </div>
    );
  }

  if (!db) {
    return (
      <div className="boot">
        <h1>Database PPGPI Imanuel Danaweria</h1>
        <p>Memuat data…</p>
      </div>
    );
  }

  const webSize = Math.max(db.settings.logoWebSize || 60, 84);
  const visibleViews = VIEWS.filter(item => editor || !EDITOR_ONLY_VIEWS.includes(item.id));
  const activeView =
    view === "login" || visibleViews.some(item => item.id === view) ? view : "beranda";

  return (
    <>
      <header className="site-header">
        <div className="header-inner">
          <div className="brand">
            {logoUrl && (
              <img
                className="logo"
                src={logoUrl}
                alt="Logo PPGPI"
                style={{ width: webSize + "px", height: webSize + "px" }}
              />
            )}
            <div className="brand-text">
              <h1>PERSEKUTUAN PEMUDA</h1>
              <p>JEMAAT IMANUEL DANAWERIA</p>
            </div>
          </div>

          <nav aria-label="Navigasi utama">
            {visibleViews.map(item => (
              <button
                key={item.id}
                type="button"
                className={activeView === item.id ? "active" : ""}
                aria-current={activeView === item.id ? "page" : undefined}
                onClick={() => setView(item.id)}
              >
                {item.label}
              </button>
            ))}
            <button type="button" className="login-nav" onClick={() => editor ? logout() : setView("login")}>
              {editor ? "Keluar" : "Login"}
            </button>
          </nav>
        </div>
      </header>

      <main>
        {view === "login" && !editor && (
          <form className="card login-card" onSubmit={login}>
            <h2>Login Pengelola</h2>
            <p>Masuk dengan akun yang telah didaftarkan oleh administrator.</p>
            <div className="fld"><label htmlFor="login-email">Email</label><input id="login-email" type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} /></div>
            <div className="fld"><label htmlFor="login-password">Kata sandi</label><input id="login-password" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} /></div>
            {authError && <p className="login-error" role="alert">{authError}</p>}
            <button className="btn" type="submit" disabled={authBusy}>{authBusy ? "Memproses?" : "Masuk"}</button>
          </form>
        )}
        {VIEWS.map(({ id, Component }) => (
          <section
            key={id + (editor ? "-editor" : "-guest")}
            id={"v-" + id}
            className={
              "view" + (activeView === id ? " active" : "") + (printing === id ? " print-on" : "")
            }
          >
            <Component
              db={db}
              editor={editor}
              saveDb={saveDb}
              printPage={printPage}
              viewId={id}
              logoUrl={logoUrl}
              onNavigate={setView}
            />
          </section>
        ))}
      </main>
    </>
  );
}
