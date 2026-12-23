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
  },
  {
    id: "stellar",
    name: "Tema Stellar Universe",
    description:
      "Nuansa semesta: galaksi, nebula, bintang berkelap-kelip, dan panel kaca gelap dengan aksen biru listrik serta emas."
  },
  {
    id: "perapian",
    name: "Tema Perapian – Rumah Hangat",
    description:
      "Nuansa ruang keluarga yang hangat: perapian menyala, jendela dengan hujan di luar, kursi malas kayu bergoyang, dan warna kayu serta amber."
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
      theme === "natal"
        ? "#0b3b27"
        : theme === "tahunbaru"
          ? "#0b102b"
          : theme === "stellar"
            ? "#050b1f"
            : theme === "perapian"
              ? "#2a1710"
              : "#0f2544"
    );
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    /* Storage can be blocked; the theme still applies for this visit. */
  }

  return theme;
}
