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
import Tema from "./views/Tema.jsx";
import { HeaderLights, ThemeBanner, ThemeDecor } from "./components/ThemeDecor.jsx";
import { applyTheme, isValidTheme, readTheme } from "./lib/theme.js";

import {
  authClient,
  isEditor,
  imageSrc,
  isConfigured,
  print as printPageNative,
  readDb,
  setupHint,
  subscribeDb,
  writeDb
} from "./lib/storage.js";

const VIEWS = [
  { id: "beranda", label: "Beranda", Component: Beranda },
  { id: "jadwal", label: "Jadwal", Component: Jadwal },
  { id: "struktur", label: "Badan Pengurus", Component: Struktur, group: "tentang" },
  { id: "statistik", label: "Data Pemuda", Component: Statistik, group: "tentang" },
  { id: "bku", label: "BKU", Component: Bku, group: "tentang" },
  { id: "dokumentasi", label: "Dokumentasi", Component: Dokumentasi, group: "tentang" },
  { id: "informasi", label: "Informasi", Component: Informasi },
  { id: "materi", label: "Materi", Component: Materi },
  { id: "tema", label: "Tema", Component: Tema },
  { id: "logo", label: "Logo", Component: LogoView },
  { id: "backup", label: "Backup & Impor", Component: Backup }
];

// Menu Tentang Kami menggabungkan beberapa halaman menjadi satu tab.
const TENTANG = { id: "tentang", label: "Tentang Kami" };
const TENTANG_VIEWS = VIEWS.filter(item => item.group === TENTANG.id);
const TENTANG_IDS = TENTANG_VIEWS.map(item => item.id);
const NAV_ITEMS = VIEWS.filter(item => !item.group).flatMap(item =>
  item.id === "jadwal" ? [item, TENTANG] : [item]
);

const EDITOR_ONLY_VIEWS = ["logo", "backup", "tema"];

export default function App() {
  const [db, setDb] = useState(null);
  const [editor, setEditor] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [theme, setTheme] = useState(readTheme);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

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
  const [navOpen, setNavOpen] = useState(false);
  const [printing, setPrinting] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isConfigured) return undefined;

    let cancelled = false;

    (async () => {
      try {
        const loaded = await readDb();
        if (!cancelled) setDb(loaded);
      } catch (err) {
        if (!cancelled) setError(err.message || String(err));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Muat ulang data otomatis saat editor lain menyimpan perubahan.
  useEffect(() => {
    if (!isConfigured) return undefined;

    try {
      return subscribeDb(next => setDb(next));
    } catch (err) {
      console.warn("Pembaruan langsung tidak tersedia:", err.message || err);
      return undefined;
    }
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

  // Tema situs disimpan di database oleh editor. Semua pengunjung memakai tema itu.
  useEffect(() => {
    if (!db) return;
    const siteTheme = db.settings && db.settings.theme;
    if (isValidTheme(siteTheme)) setTheme(siteTheme);
  }, [db]);

  const changeTheme = useCallback(async id => {
    if (!isValidTheme(id)) return;
    setTheme(id);
    if (!editor || !db) return;

    try {
      await saveDb({ ...db, settings: { ...db.settings, theme: id } });
    } catch {
      /* saveDb sudah menampilkan pesan galat */
    }
  }, [db, editor, saveDb]);

  if (!isConfigured) {
    return (
      <div className="boot maintenance" role="alert">
        <h1>Supabase Belum Dikonfigurasi</h1>
        <p>{setupHint}</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="boot maintenance" role="alert">
        <h1>Gagal Memuat Data</h1>
        <p>{error}</p>
        <button className="btn" type="button" onClick={() => window.location.reload()}>
          Muat Ulang
        </button>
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
  const visibleNav = NAV_ITEMS.filter(item => editor || !EDITOR_ONLY_VIEWS.includes(item.id));
  const activeView =
    view === "login" || visibleViews.some(item => item.id === view) ? view : "beranda";
  const inTentang = TENTANG_IDS.includes(activeView);

  const openNav = id => {
    setNavOpen(false);
    if (id === TENTANG.id) setView(TENTANG_IDS[0]);
    else setView(id);
  };

  const toggleLogin = () => {
    setNavOpen(false);
    if (editor) logout();
    else setView("login");
  };

  return (
    <>
      <ThemeDecor theme={theme} />

      <header className="site-header">
        {theme === "natal" && <HeaderLights />}
        <div className="header-inner">
          <div className="brand">
            {logoUrl && (
              <span className="logo-wrap">
                <img
                  className="logo"
                  src={logoUrl}
                  alt="Logo PPGPI"
                  style={{ width: webSize + "px", height: webSize + "px" }}
                />
                {theme === "natal" && (
                  <svg className="santa-hat" viewBox="0 0 64 48" aria-hidden="true">
                    <path d="M8 40C10 18 34 4 50 8 44 16 42 28 54 40Z" fill="#d21f1f" />
                    <path
                      d="M50 8c4-4 12-2 12 4 0 5-6 6-9 3-2-3-3-5-3-7Z"
                      fill="#fff"
                    />
                    <rect x="4" y="36" width="54" height="9" rx="4.5" fill="#fff" />
                  </svg>
                )}
              </span>
            )}
            <div className="brand-text">
              <h1>PERSEKUTUAN PEMUDA</h1>
              <p>JEMAAT IMANUEL DANAWERIA</p>
            </div>
          </div>

          <button
            type="button"
            className={"nav-toggle" + (navOpen ? " open" : "")}
            aria-expanded={navOpen}
            aria-controls="main-nav"
            aria-label={navOpen ? "Tutup menu" : "Buka menu"}
            onClick={() => setNavOpen(open => !open)}
          >
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              {navOpen ? (
                <path d="M6 6l12 12M18 6L6 18" />
              ) : (
                <path d="M4 7h16M4 12h16M4 17h16" />
              )}
            </svg>
          </button>

          <nav id="main-nav" className={navOpen ? "open" : ""} aria-label="Navigasi utama">
            {visibleNav.map(item => {
              const isActive = item.id === TENTANG.id ? inTentang : activeView === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  className={isActive ? "active" : ""}
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => openNav(item.id)}
                >
                  {item.label}
                </button>
              );
            })}
            <button type="button" className="login-nav" onClick={toggleLogin}>
              {editor ? "Keluar" : "Login"}
            </button>
          </nav>
        </div>
      </header>

      <main>
        <ThemeBanner theme={theme} />
        {inTentang && (
          <nav className="subnav no-print" aria-label="Menu Tentang Kami">
            <span className="subnav-title">Tentang Kami</span>
            {TENTANG_VIEWS.map(item => (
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
          </nav>
        )}
        {view === "login" && !editor && (
          <form className="card login-card" onSubmit={login}>
            <h2>Login Pengelola</h2>
            <p>Masuk dengan akun yang telah didaftarkan oleh administrator.</p>
            <div className="fld"><label htmlFor="login-email">Email</label><input id="login-email" type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} /></div>
            <div className="fld"><label htmlFor="login-password">Kata sandi</label><input id="login-password" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} /></div>
            {authError && <p className="login-error" role="alert">{authError}</p>}
            <button className="btn" type="submit" disabled={authBusy}>{authBusy ? "Memproses…" : "Masuk"}</button>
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
              theme={theme}
              onThemeChange={changeTheme}
              onNavigate={setView}
              applyDb={setDb}
            />
          </section>
        ))}
      </main>

      <footer className="site-footer no-print">
        <div className="site-footer-inner">
          <p className="site-footer-title">PPGPI Jemaat Imanuel Danaweria</p>
          <p className="site-footer-sub">Persekutuan Pemuda Jemaat Imanuel Danaweria</p>
          <span className="site-footer-line" aria-hidden="true" />
          <p className="site-footer-copy">
            © {new Date().getFullYear()} PPGPI Jemaat Imanuel Danaweria. Seluruh hak cipta dilindungi.
          </p>
          <p className="site-footer-note">
            Isi, data, dan tampilan web ini tidak boleh disalin, disebarkan, atau digunakan
            untuk keperluan lain tanpa izin tertulis dari pengelola.
          </p>
        </div>
      </footer>
    </>
  );
}
