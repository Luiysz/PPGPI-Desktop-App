import { THEMES } from "../lib/theme.js";

export default function Tema({ theme, onThemeChange }) {
  return (
    <div className="card tema-page">
      <div className="toolbar">
        <h2 style={{ border: 0, margin: 0 }}>Menu Tema</h2>
      </div>
      <p className="muted tema-intro">
        Pilih tema tampilan situs. Tema langsung dipakai dan disimpan di browser ini, jadi
        pengunjung lain tidak terpengaruh.
      </p>

      <div className="tema-grid">
        {THEMES.map(item => {
          const active = theme === item.id;

          return (
            <article className={"tema-card" + (active ? " active" : "")} key={item.id}>
              <div className={"tema-preview tema-preview-" + item.id} aria-hidden="true">
                <span className="tp-line w70" />
                <span className="tp-line w45" />
                <span className="tp-chip" />
                <span className="tp-line w90" />
                <span className="tp-line w60" />
              </div>
              <h3>{item.name}</h3>
              <p>{item.description}</p>
              <button
                className={"btn" + (active ? "" : " sec")}
                type="button"
                disabled={active}
                onClick={() => onThemeChange(item.id)}
              >
                {active ? "Sedang Dipakai" : "Pakai Tema"}
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
}
