import { useMemo, useState } from "react";

import Modal from "../components/Modal.jsx";
import { uid } from "../lib/db.js";

const BULAN = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember"
];

const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

function jamMenit(waktu) {
  const m = /(\d{1,2})[.:](\d{2})/.exec(String(waktu || ""));
  return m ? Number(m[1]) * 60 + Number(m[2]) : 9999;
}

function isValidTanggal(tanggal) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(tanggal || ""));
  if (!m) return false;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return (
    d.getFullYear() === Number(m[1]) &&
    d.getMonth() === Number(m[2]) - 1 &&
    d.getDate() === Number(m[3])
  );
}

function sortJadwal(list) {
  return list
    .slice()
    .sort(
      (a, b) =>
        String(a.tanggal || "").localeCompare(String(b.tanggal || "")) ||
        jamMenit(a.waktu) - jamMenit(b.waktu)
    );
}

const JENIS = {
  ibadah: { label: "Ibadah Umum", nama: "Nama Ibadah", orang: "Pelayan Firman", tempat: "Contoh: Gedung Gereja", orangContoh: "Contoh: Pdt. Nama" },
  kegiatan: { label: "Kegiatan", nama: "Nama Kegiatan", orang: "Penanggung Jawab", tempat: "Contoh: Aula Gereja", orangContoh: "Contoh: Nama Penanggung Jawab" }
};

const jenisOf = item => (item && item.jenis === "kegiatan" ? "kegiatan" : "ibadah");
const jenisInfo = item => JENIS[jenisOf(item)];

const blankForm = () => ({
  jenis: "ibadah",
  judul: "",
  tanggal: "",
  waktu: "",
  tempat: "",
  pemimpin: "",
  keterangan: ""
});

export default function Jadwal({ db, editor, saveDb }) {
  const [editing, setEditing] = useState(null);
  const items = useMemo(() => (Array.isArray(db.jadwal) ? db.jadwal : []), [db.jadwal]);

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const nextDate = new Date(year, month + 1, 1);
  const nextYear = nextDate.getFullYear();
  const nextMonth = nextDate.getMonth();
  const monthPrefix = `${year}-${String(month + 1).padStart(2, "0")}-`;
  const nextMonthPrefix = `${nextYear}-${String(nextMonth + 1).padStart(2, "0")}-`;
  const monthLabel = `${BULAN[month]} ${year} s.d. ${BULAN[nextMonth]} ${nextYear}`;
  const todayKey = `${year}-${String(month + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  const monthItems = useMemo(() => {
    return sortJadwal(
      items.filter(
        item =>
          isValidTanggal(item.tanggal) &&
          (String(item.tanggal).startsWith(monthPrefix) ||
            String(item.tanggal).startsWith(nextMonthPrefix))
      )
    );
  }, [items, monthPrefix, nextMonthPrefix]);

  const groups = useMemo(() => {
    const result = [];
    for (const item of monthItems) {
      let group = result.find(g => g.tanggal === item.tanggal);
      if (!group) {
        const [y, m, d] = item.tanggal.split("-").map(Number);
        const date = new Date(y, m - 1, d);
        group = {
          tanggal: item.tanggal,
          date,
          hari: HARI[date.getDay()],
          items: []
        };
        result.push(group);
      }
      group.items.push(item);
    }
    return result;
  }, [monthItems]);

  const allItems = useMemo(() => sortJadwal(items), [items]);
  const editingItem = editing && editing !== "new" ? items.find(item => item.id === editing) : null;

  const save = async values => {
    const next = {
      ...db,
      jadwal:
        editing === "new"
          ? [...items, { id: uid(), ...values }]
          : items.map(item => (item.id === editing ? { ...item, ...values } : item))
    };

    try {
      await saveDb(next);
      setEditing(null);
    } catch {
      /* saveDb displays the error. */
    }
  };

  const remove = async item => {
    if (!confirm(`Hapus jadwal "${item.judul}"?`)) return;
    try {
      await saveDb({ ...db, jadwal: items.filter(entry => entry.id !== item.id) });
    } catch {
      /* saveDb displays the error. */
    }
  };

  const renderCard = (item, showActions) => {
    const jenis = jenisOf(item);
    const info = jenisInfo(item);
    return (
      <article className={"jadwal-card is-" + jenis} key={item.id}>
        <div className="jadwal-card-head">
          <h3>{item.judul}</h3>
          <span className="jadwal-badge">{info.label}</span>
        </div>
        <dl className="jadwal-meta">
          <dt>Waktu</dt>
          <dd>{String(item.waktu || "").trim() || "-"}</dd>
          <dt>Tempat</dt>
          <dd>{String(item.tempat || "").trim() || "-"}</dd>
          <dt>{info.orang}</dt>
          <dd>{String(item.pemimpin || "").trim() || "-"}</dd>
        </dl>
        {String(item.keterangan || "").trim() && (
          <div className="jadwal-ket">
            <span className="jadwal-ket-label">Keterangan</span>
            <div className="jadwal-ket-text">{item.keterangan}</div>
          </div>
        )}
        {editor && showActions && (
          <div className="actions jadwal-actions">
            <button className="btn sm sec" type="button" onClick={() => setEditing(item.id)}>
              Edit
            </button>
            <button className="btn sm dan" type="button" onClick={() => remove(item)}>
              Hapus
            </button>
          </div>
        )}
      </article>
    );
  };

  return (
    <>
      <div className="jadwal-month">
        <div className="jadwal-month-head">
          <div>
            <div className="jadwal-kicker">JADWAL KEGIATAN BULAN BERJALAN &amp; BULAN BERIKUTNYA</div>
            <h3>{monthLabel}</h3>
          </div>
          <p className="jadwal-month-note">
            Berikut adalah Jadwal Kegiatan Pemuda yang akan dilaksanakan di bulan ini dan bulan berikutnya.
          </p>
          {editor && (
            <button className="btn" type="button" onClick={() => setEditing("new")}>
              + Tambah Jadwal
            </button>
          )}
        </div>

        {groups.length === 0 ? (
          <div className="empty-state">
            Belum ada jadwal kegiatan untuk {monthLabel}. Admin dapat menambah jadwal.
          </div>
        ) : (
          <div className="jadwal-agenda">
            {groups.map(group => {
              const isToday = group.tanggal === todayKey;
              return (
                <section className={"jadwal-day" + (isToday ? " is-today" : "")} key={group.tanggal}>
                  <header className="jadwal-date">
                    <span className="jadwal-date-day">{group.hari}</span>
                    <strong className="jadwal-date-num">{group.date.getDate()}</strong>
                    <span className="jadwal-date-month">
                      {BULAN[group.date.getMonth()]} {group.date.getFullYear()}
                      {isToday ? " · HARI INI" : ""}
                    </span>
                  </header>
                  <div className="jadwal-day-items">
                    {group.items.map(item => renderCard(item, true))}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>

      {editor && (
        <div className="card editor-only" style={{ marginTop: 16 }}>
          <h2>Daftar Semua Jadwal</h2>
          <p className="muted" style={{ marginBottom: 10 }}>
            Setiap jadwal hanya tampil di halaman utama sesuai tanggalnya.
          </p>
          {allItems.length === 0 ? (
            <p className="muted">Belum ada jadwal.</p>
          ) : (
            <div className="jadwal-admin-list">
              {allItems.map(item => (
                <div className="jadwal-admin-item" key={item.id}>
                  <div>
                    <strong>
                      {item.judul} <span className="jadwal-badge">{jenisInfo(item).label}</span>
                    </strong>
                    <small>
                      {item.tanggal || "Tanggal belum diisi"} · {item.waktu}
                      {item.tempat ? " · " + item.tempat : ""}
                      {item.pemimpin ? " · " + jenisInfo(item).orang + ": " + item.pemimpin : ""}
                    </small>
                  </div>
                  <div className="actions">
                    <button className="btn sm sec" type="button" onClick={() => setEditing(item.id)}>
                      Edit
                    </button>
                    <button className="btn sm dan" type="button" onClick={() => remove(item)}>
                      Hapus
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {editing && (
        <JadwalForm
          item={editingItem}
          onClose={() => setEditing(null)}
          onSave={save}
        />
      )}
    </>
  );
}

function JadwalForm({ item, onClose, onSave }) {
  const [form, setForm] = useState(() =>
    item
      ? {
          jenis: jenisOf(item),
          judul: item.judul || "",
          tanggal: item.tanggal || "",
          waktu: item.waktu || "",
          tempat: item.tempat || "",
          pemimpin: item.pemimpin || "",
          keterangan: item.keterangan || ""
        }
      : blankForm()
  );

  const info = JENIS[form.jenis] || JENIS.ibadah;

  const set = key => event => setForm({ ...form, [key]: event.target.value });
  const setJenis = jenis => setForm({ ...form, jenis });

  const submit = () => {
    const jenis = JENIS[form.jenis] ? form.jenis : "ibadah";
    const judul = form.judul.trim();
    const tanggal = form.tanggal;
    const waktu = form.waktu.trim();

    if (!judul) return alert(JENIS[jenis].nama + " wajib diisi.");
    if (!isValidTanggal(tanggal)) return alert("Tanggal wajib diisi.");
    if (!waktu) return alert("Waktu wajib diisi.");

    onSave({
      jenis,
      judul,
      tanggal,
      waktu,
      tempat: form.tempat.trim(),
      pemimpin: form.pemimpin.trim(),
      keterangan: form.keterangan.trim()
    });
  };

  return (
    <Modal
      title={item ? "Edit Jadwal" : "Tambah Jadwal"}
      onClose={onClose}
      onSave={submit}
    >
      <div className="fld">
        <label>Jenis Jadwal</label>
        <div className="jenis-toggle" role="group" aria-label="Jenis jadwal">
          {Object.keys(JENIS).map(key => (
            <button
              key={key}
              type="button"
              className={form.jenis === key ? "active" : ""}
              aria-pressed={form.jenis === key}
              onClick={() => setJenis(key)}
            >
              {JENIS[key].label}
            </button>
          ))}
        </div>
      </div>

      <div className="fld">
        <label htmlFor="jadwal-judul">{info.nama}</label>
        <input
          id="jadwal-judul"
          value={form.judul}
          placeholder={form.jenis === "kegiatan" ? "Contoh: Latihan Koor" : "Contoh: Ibadah Umum"}
          onChange={set("judul")}
          autoFocus
        />
      </div>

      <div className="row">
        <div className="fld">
          <label htmlFor="jadwal-tanggal">Tanggal</label>
          <input id="jadwal-tanggal" type="date" value={form.tanggal} onChange={set("tanggal")} />
        </div>

        <div className="fld">
          <label htmlFor="jadwal-waktu">Waktu</label>
          <input
            id="jadwal-waktu"
            value={form.waktu}
            placeholder="Contoh: 09.00 WIT"
            onChange={set("waktu")}
          />
        </div>
      </div>

      <div className="fld">
        <label htmlFor="jadwal-tempat">Tempat</label>
        <input
          id="jadwal-tempat"
          value={form.tempat}
          placeholder={info.tempat}
          onChange={set("tempat")}
        />
      </div>

      <div className="fld">
        <label htmlFor="jadwal-pemimpin">{info.orang}</label>
        <input
          id="jadwal-pemimpin"
          value={form.pemimpin}
          placeholder={info.orangContoh}
          onChange={set("pemimpin")}
        />
      </div>

      <div className="fld">
        <label htmlFor="jadwal-keterangan">Keterangan</label>
        <textarea
          id="jadwal-keterangan"
          rows="4"
          value={form.keterangan}
          placeholder="Keterangan tambahan (opsional)"
          onChange={set("keterangan")}
        />
      </div>
    </Modal>
  );
}
