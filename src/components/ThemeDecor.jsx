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

function stellarStars() {
  return Array.from({ length: 54 }, (_, i) => ({
    left: `${(i * 47 + 11) % 100}%`,
    top: `${(i * 29 + 7) % 100}%`,
    size: `${1 + (i % 3)}px`,
    delay: `${-((i * 0.73) % 6)}s`,
    duration: `${2.6 + (i % 5) * 0.8}s`
  }));
}

function windowRain() {
  return Array.from({ length: 18 }, (_, i) => ({
    left: `${(i * 37 + 6) % 100}%`,
    delay: `${-((i * 0.61) % 1.8)}s`,
    duration: `${0.9 + (i % 4) * 0.16}s`,
    length: 10 + (i % 4) * 5
  }));
}

function fireSparks() {
  return Array.from({ length: 8 }, (_, i) => ({
    left: `${18 + ((i * 23) % 64)}%`,
    delay: `${-((i * 1.1) % 4)}s`,
    duration: `${2.6 + (i % 4) * 0.7}s`
  }));
}

function RockingChair() {
  return (
    <svg className="perapian-chair" viewBox="0 0 190 180" aria-hidden="true" focusable="false">
      <g fill="none" stroke="#8a5632" strokeWidth="9" strokeLinecap="round">
        <path d="M120 22c6 26 4 52-2 74" />
        <path d="M44 170c28 10 74 10 104 0" stroke="#5e371e" strokeWidth="8" />
        <path d="M58 160 48 108M138 160l10-52" />
        <path d="M46 112h100" />
        <path d="M52 108 118 96" stroke="#a56a3e" strokeWidth="7" />
        <path d="M62 160 60 140M134 160l2-20" />
      </g>
      <path d="M44 112c0-8 8-14 18-14h68c10 0 18 6 18 14v10c0 8-8 14-18 14H62c-10 0-18-6-18-14Z" fill="#b97a4a" />
      <path d="M60 84c0-8 7-14 16-14h42c9 0 16 6 16 14v30H60Z" fill="#c98a56" />
      <path d="M60 104c14 6 60 6 74 0" fill="none" stroke="#8a5632" strokeWidth="4" />
    </svg>
  );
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

  if (theme === "stellar") {
    return (
      <div className="stellar-sky" aria-hidden="true">
        <div className="stellar-nebula" />
        <div className="stellar-stars">
          {stellarStars().map((star, i) => (
            <i
              key={i}
              style={{
                left: star.left,
                top: star.top,
                width: star.size,
                height: star.size,
                animationDelay: star.delay,
                animationDuration: star.duration
              }}
            />
          ))}
        </div>
        <span className="stellar-meteor m1" />
        <span className="stellar-meteor m2" />
        <span className="stellar-meteor m3" />
      </div>
    );
  }

  if (theme === "perapian") {
    return (
      <div className="perapian-room" aria-hidden="true">
        <div className="perapian-glow" />
        <div className="perapian-window">
          <div className="pw-rain">
            {windowRain().map((drop, i) => (
              <span
                key={i}
                style={{
                  left: drop.left,
                  height: drop.length,
                  animationDelay: drop.delay,
                  animationDuration: drop.duration
                }}
              />
            ))}
          </div>
          <span className="pw-drop" />
          <span className="pw-drop d2" />
          <span className="pw-drop d3" />
        </div>
        <div className="perapian-fire">
          <div className="pf-mantel" />
          <div className="pf-hearth">
            <span className="pf-flame f1" />
            <span className="pf-flame f2" />
            <span className="pf-flame f3" />
            <span className="pf-log l1" />
            <span className="pf-log l2" />
          </div>
          <div className="pf-sparks">
            {fireSparks().map((spark, i) => (
              <i
                key={i}
                style={{
                  left: spark.left,
                  animationDelay: spark.delay,
                  animationDuration: spark.duration
                }}
              />
            ))}
          </div>
        </div>
        <RockingChair />
      </div>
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
