// Dekorasi visual untuk tema selain Default. Semua elemen hanya hiasan:
// pointer-events none dan aria-hidden, jadi tidak mengganggu tombol atau isi.

export function HeaderLights() {
  return (
    <div className="xmas-lights" aria-hidden="true">
      {Array.from({ length: 16 }, (_, i) => (
        <i key={i} style={{ "--i": i }} />
      ))}
    </div>
  );
}

function snowFlakes() {
  return Array.from({ length: 28 }, (_, i) => ({
    left: `${(i * 37 + 5) % 100}%`,
    fontSize: `${10 + (i % 5) * 4}px`,
    animationDelay: `${-((i * 1.7) % 14)}s`,
    animationDuration: `${9 + (i % 7) * 1.6}s`,
    drift: (i % 2 ? 1 : -1) * (20 + ((i * 7) % 60))
  }));
}

function confetti() {
  return Array.from({ length: 26 }, (_, i) => ({
    left: `${(i * 41 + 3) % 100}%`,
    animationDelay: `${-((i * 1.3) % 12)}s`,
    animationDuration: `${7 + (i % 6) * 1.3}s`,
    drift: (i % 2 ? 1 : -1) * (15 + ((i * 5) % 50)),
    spin: (i % 2 ? 1 : -1) * 360
  }));
}

function newYearLabel() {
  const now = new Date();
  return now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear();
}

export function ThemeDecor({ theme }) {
  if (theme === "natal") {
    return (
      <>
        <div className="xmas-snow" aria-hidden="true">
          {snowFlakes().map((flake, i) => (
            <span
              key={i}
              style={{
                left: flake.left,
                fontSize: flake.fontSize,
                animationDelay: flake.animationDelay,
                animationDuration: flake.animationDuration,
                "--drift": `${flake.drift}px`
              }}
            >
              ❄
            </span>
          ))}
        </div>
        <div className="xmas-corner left" aria-hidden="true">
          🎄
        </div>
        <div className="xmas-corner right" aria-hidden="true">
          ⛄
        </div>
      </>
    );
  }

  if (theme === "tahunbaru") {
    return (
      <>
        <div className="tahunbaru-confetti" aria-hidden="true">
          {confetti().map((piece, i) => (
            <span
              key={i}
              className={"piece p" + (i % 5)}
              style={{
                left: piece.left,
                animationDelay: piece.animationDelay,
                animationDuration: piece.animationDuration,
                "--drift": `${piece.drift}px`,
                "--spin": `${piece.spin}deg`
              }}
            />
          ))}
        </div>
        <div className="tahunbaru-corner left" aria-hidden="true">
          🎆
        </div>
        <div className="tahunbaru-corner right" aria-hidden="true">
          🎊
        </div>
      </>
    );
  }

  return null;
}

export function ThemeBanner({ theme }) {
  if (theme === "natal") {
    return (
      <div className="xmas-banner no-print" aria-hidden="true">
        <span>🎄</span>
        <span>Selamat Hari Natal — Damai Kristus Menyertai Kita</span>
        <span>🎁</span>
      </div>
    );
  }

  if (theme === "tahunbaru") {
    return (
      <div className="tahunbaru-banner no-print" aria-hidden="true">
        <span>✨ Selamat Tahun Baru {newYearLabel()} ✨</span>
      </div>
    );
  }

  return null;
}
