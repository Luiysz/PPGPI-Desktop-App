// Default content of the database. It is used the first time the app runs in a
// browser and whenever the database is reset.
const template = {
  beranda: {
    moto: "Menjadi jemaat yang berakar di dalam firman Tuhan, bertumbuh dalam iman, dan berbuah dalam pelayanan kepada sesama di Tanah Papua.",
    gambar: ""
  },
  settings: {
    logo: "",
    logoPath: "",
    logoPosition: "center",
    logoWebSize: 84,
    logoPrintSize: 90
  },
  members: [],
  org: [
    {
      id: "pimpinan",
      title: "PIMPINAN",
      single: true,
      rows: [
        { id: "ketua", jab: "KETUA", nama: "GEOFFREY HUKOM" },
        { id: "wakil-ketua", jab: "WAKIL KETUA", nama: "MILYAN TITALEY" },
        { id: "sekretaris", jab: "SEKRETARIS", nama: "LUIS REYNALDI CRISTHIE" },
        { id: "wakil-sekretaris", jab: "WAKIL SEKRETARIS", nama: "WINDY T. B. LEUNUFNA" },
        { id: "bendahara", jab: "BENDAHARA", nama: "KRISE ARVILLA PARRANGAN" }
      ]
    },
    {
      id: "kekes",
      title: "SEKSI KEKES",
      rows: [
        { id: "kekes-1", nama: "NATALIA DESTRIANI MAMAHIT", koor: true },
        { id: "kekes-2", nama: "DIAN POHWAIN" },
        { id: "kekes-3", nama: "FERONIKA Y SINGERIN" },
        { id: "kekes-4", nama: "DELLA G PESSY" },
        { id: "kekes-5", nama: "ANGEL RUMUY" },
        { id: "kekes-6", nama: "JENNIE A THIE" }
      ]
    },
    {
      id: "organisasi",
      title: "SEKSI ORGANISASI",
      rows: [
        { id: "org-1", nama: "MEIRLAN RANTE PALALANGAN", koor: true },
        { id: "org-2", nama: "JULIANTO SILALAHI" },
        { id: "org-3", nama: "JANE ISYE LAMBIOMBIR" },
        { id: "org-4", nama: "ALVIAN F CHRISTHIE" },
        { id: "org-5", nama: "GEOLANDRY HUKOM" }
      ]
    },
    {
      id: "parmas",
      title: "SEKSI PARMAS",
      rows: [
        { id: "parmas-1", nama: "RAFFEL THIE", koor: true },
        { id: "parmas-2", nama: "APRIAYAN PATTIYANAN" },
        { id: "parmas-3", nama: "LILI LUTURMAS" },
        { id: "parmas-4", nama: "ANDRE BATILMURIK" },
        { id: "parmas-5", nama: "PIUS NATALIS KERUBUN" }
      ]
    },
    {
      id: "eku",
      title: "SEKSI EKU",
      rows: [
        { id: "eku-1", nama: "ALBERT RONALDI LETSOIN", koor: true },
        { id: "eku-2", nama: "VELDY FERDINANDUS" },
        { id: "eku-3", nama: "JANUARD F TANGGAHMA" },
        { id: "eku-4", nama: "ABDON KATALANE" },
        { id: "eku-5", nama: "ORPA LETSOIN" },
        { id: "eku-6", nama: "SOPIA HESTI PATTYANAN" },
        { id: "eku-7", nama: "MAYRAN RANTE PALALANGAN" }
      ]
    },
    {
      id: "majelis",
      title: "MAJELIS PENDAMPING",
      single: true,
      rows: [{ id: "majelis-1", jab: "MAJELIS PENDAMPING", nama: "Pnt. APRIANA DANDAN" }]
    }
  ],
  pendapatan: [
    {
      id: "p1",
      nama: "PENDAPATAN YANG BERASAL DARI DALAM ORGANISASI",
      pos: [
        {
          id: "p1-pos1",
          kode: "1.1.1",
          nama: "IURAN",
          ayat: [
            {
              id: "p1-pos1-a1",
              kode: "1.1.1.1",
              nama: "IURAN ANGGOTA PPGPI",
              target: 0,
              real: 0
            }
          ]
        }
      ]
    },
    { id: "p2", nama: "PENDAPATAN YANG BERASAL DARI LUAR ORGANISASI", pos: [] },
    { id: "p3", nama: "URUSAN KAS DAN PERHITUNGAN", pos: [] }
  ],
  belanja: [
    { id: "b1", nama: "BELANJA ADMINISTRASI UMUM", pos: [] },
    {
      id: "b2",
      nama: "BELANJA PROGRAM",
      pos: [{ id: "b2-pos1", kode: "2.2.1", nama: "SEKSI KEKES (KEESAAN & KESAKSIAN)", ayat: [] }]
    },
    { id: "b3", nama: "BELANJA LAIN-LAIN", pos: [] },
    { id: "b4", nama: "URUSAN KAS DAN PERHITUNGAN", pos: [] }
  ],
  jadwal: [],
  documentation: [],
  information: [],
  materi: []
};

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export const createDefaultDb = () => JSON.parse(JSON.stringify(template));

// Small helpers so older, partial or imported data is always safe to render.
const str = value => (typeof value === "string" ? value : value == null ? "" : String(value));
const arr = value => (Array.isArray(value) ? value : []);
const obj = value => (value && typeof value === "object" && !Array.isArray(value) ? value : {});
const num = value => (Number.isFinite(Number(value)) ? Number(value) : 0);
const list = value => arr(value).filter(item => item && typeof item === "object");

const MEMBER_STATUS = ["AKTIF", "LUAR KOTA", "HILANG"];
const LOGO_POSITIONS = ["center", "left", "right"];

function normalizeOrg(groups, fallback) {
  if (!Array.isArray(groups)) return fallback;

  return list(groups).map((group, index) => ({
    ...group,
    id: str(group.id) || "grup-" + index,
    title: str(group.title),
    single: !!group.single,
    rows: list(group.rows).map((row, rowIndex) => ({
      ...row,
      id: str(row.id) || "baris-" + index + "-" + rowIndex,
      jab: str(row.jab),
      nama: str(row.nama),
      koor: !!row.koor
    }))
  }));
}

function normalizeBku(programs, fallback) {
  if (!Array.isArray(programs)) return fallback;

  return list(programs).map((program, pi) => ({
    ...program,
    id: str(program.id) || "program-" + pi,
    nama: str(program.nama),
    pos: list(program.pos).map((pos, posi) => ({
      ...pos,
      id: str(pos.id) || "pos-" + pi + "-" + posi,
      kode: str(pos.kode),
      nama: str(pos.nama),
      ayat: list(pos.ayat).map((ayat, ai) => ({
        ...ayat,
        id: str(ayat.id) || "ayat-" + pi + "-" + posi + "-" + ai,
        kode: str(ayat.kode),
        nama: str(ayat.nama),
        target: num(ayat.target),
        real: num(ayat.real)
      }))
    }))
  }));
}

// Make older or partial files safe to render.
export function normalizeDb(input) {
  const base = createDefaultDb();
  const db = obj(input);

  const beranda = obj(db.beranda);
  db.beranda = {
    moto: str(beranda.moto ?? base.beranda.moto),
    gambar: str(beranda.gambar)
  };

  const settings = obj(db.settings);
  db.settings = {
    ...base.settings,
    ...settings,
    logo: str(settings.logo),
    logoPath: str(settings.logoPath),
    logoPosition: LOGO_POSITIONS.includes(settings.logoPosition) ? settings.logoPosition : "center",
    logoWebSize: Math.min(140, Math.max(30, num(settings.logoWebSize) || base.settings.logoWebSize)),
    logoPrintSize: Math.min(180, Math.max(40, num(settings.logoPrintSize) || base.settings.logoPrintSize))
  };

  db.members = list(db.members).map((member, index) => ({
    ...member,
    id: str(member.id) || "anggota-" + index,
    nama: str(member.nama),
    gender: member.gender === "P" ? "P" : "L",
    status: MEMBER_STATUS.includes(member.status) ? member.status : "AKTIF",
    ket: str(member.ket)
  }));

  db.org = normalizeOrg(db.org, base.org);
  db.pendapatan = normalizeBku(db.pendapatan, base.pendapatan);
  db.belanja = normalizeBku(db.belanja, base.belanja);

  db.jadwal = list(db.jadwal).map((item, index) => ({
    ...item,
    id: str(item.id) || "jadwal-" + index,
    jenis: item.jenis === "kegiatan" ? "kegiatan" : "ibadah",
    judul: str(item.judul),
    tanggal: str(item.tanggal),
    waktu: str(item.waktu),
    tempat: str(item.tempat),
    pemimpin: str(item.pemimpin),
    keterangan: str(item.keterangan)
  }));

  db.documentation = list(db.documentation).map((doc, index) => ({
    ...doc,
    id: str(doc.id) || "dok-" + index,
    tanggal: str(doc.tanggal),
    uraian: str(doc.uraian),
    deskripsi: str(doc.deskripsi),
    keterangan: str(doc.keterangan),
    photos: list(doc.photos).map((photo, pi) => ({
      ...photo,
      id: str(photo.id) || "foto-" + index + "-" + pi,
      path: str(photo.path),
      name: str(photo.name)
    }))
  }));

  db.information = list(db.information).map((item, index) => ({
    ...item,
    id: str(item.id) || "info-" + index,
    title: str(item.title),
    type: item.type === "table" ? "table" : "text",
    body: str(item.body),
    rows: list(item.rows).map((row, ri) => ({
      id: str(row.id) || "baris-" + index + "-" + ri,
      nama: str(row.nama),
      harga: str(row.harga)
    }))
  }));

  db.materi = list(db.materi).map((item, index) => ({
    ...item,
    id: str(item.id) || "materi-" + index,
    judul: str(item.judul),
    keterangan: str(item.keterangan),
    link: str(item.link)
  }));

  return dropEmbeddedImages(db);
}

// Images live in Supabase Storage and only their URL is kept in the data.
// Older versions also kept a base64 copy; drop it whenever a path exists.
export function dropEmbeddedImages(db) {
  db.documentation.forEach(doc => {
    (doc.photos || []).forEach(photo => {
      if (photo.path) delete photo.dataUrl;
    });
  });

  if (db.settings.logoPath) db.settings.logo = "";

  return db;
}

export const isLink = value => /^https?:\/\/\S+$/i.test((value || "").trim());

// Accept links typed with or without a protocol, and turn common Google Drive
// share links into direct image links that an <img> tag can load.
export function normalizeImageLink(value) {
  let link = (value || "").trim();
  if (!link) return "";

  if (link.startsWith("//")) link = "https:" + link;
  else if (!/^https?:\/\//i.test(link)) link = "https://" + link;

  try {
    const url = new URL(link);

    if (/(^|\.)drive\.google\.com$/i.test(url.hostname)) {
      const match = url.pathname.match(/\/file\/d\/([^/]+)/);
      const id = match ? match[1] : url.searchParams.get("id");
      if (id) return `https://lh3.googleusercontent.com/d/${id}=w1600`;
    }
  } catch {
    /* Keep the original text; isLink will reject it. */
  }

  return link;
}

export const rp = n => "Rp " + (Number(n) || 0).toLocaleString("id-ID");

export const pct = (real, target) => (target ? Math.round((real / target) * 100) : 0);

export function dateID(d) {
  if (!d) return "-";
  const parts = d.split("-").map(Number);
  return new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

export const sumPos = pos => (pos.ayat || []).reduce(
  (acc, a) => ({ t: acc.t + (+a.target || 0), r: acc.r + (+a.real || 0) }),
  { t: 0, r: 0 }
);

export const sumProg = prog => (prog.pos || []).reduce(
  (acc, pos) => {
    const s = sumPos(pos);
    return { t: acc.t + s.t, r: acc.r + s.r };
  },
  { t: 0, r: 0 }
);

export const sumAll = list => (list || []).reduce(
  (acc, prog) => {
    const s = sumProg(prog);
    return { t: acc.t + s.t, r: acc.r + s.r };
  },
  { t: 0, r: 0 }
);
