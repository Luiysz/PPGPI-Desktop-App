// Tema tampilan situs. Pilihan resmi disimpan di database (settings.theme) oleh
// editor. localStorage hanya salinan cepat supaya warna tidak berkedip saat halaman dibuka.
export const THEMES = [
  {
    id: "default",
    name: "Tema Default",
    description: "Tampilan biru dan emas standar situs PPGPI Imanuel Danaweria."
  },
  {
    id: "natal",
    name: "Tema Natal",
    description:
      "Nuansa Natal: salju turun, lampu hias, pohon Natal, topi Sinterklas di logo, dan warna merah-hijau-emas."
  },
  {
    id: "tahunbaru",
    name: "Tema Tahun Baru",
    description: "Nuansa malam tahun baru: langit malam, kembang api, konfeti, dan warna emas."
  }
];

const STORAGE_KEY = "ppgpi-theme";
const DEFAULT_THEME = "default";

export const isValidTheme = id => THEMES.some(theme => theme.id === id);

export function readTheme() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return THEMES.some(theme => theme.id === saved) ? saved : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

export function applyTheme(id) {
  const theme = isValidTheme(id) ? id : DEFAULT_THEME;

  document.documentElement.dataset.theme = theme;

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute(
      "content",
      theme === "natal" ? "#0b3b27" : theme === "tahunbaru" ? "#0b102b" : "#0f2544"
    );
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    /* Storage can be blocked; the theme still applies for this visit. */
  }

  return theme;
}
