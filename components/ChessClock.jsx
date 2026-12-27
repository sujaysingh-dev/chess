export function formatTime(ms = 0) {
  const seconds = Math.ceil(Math.max(0, ms) / 1000);
  return `${String(Math.floor(seconds / 60)).padStart(2,"0")}:${String(seconds % 60).padStart(2,"0")}`;
}

export default function ChessClock({ color, label, time, active, captured }) {
  return (
    <div className={`player-card ${active ? "active-player" : ""}`}>
      <div>
        <span className="player-avatar">{color === "w" ? "♔" : "♚"}</span>
        <strong>{label}</strong>
        <span className="captured" aria-label="Captured pieces">{captured}</span>
      </div>
      {time !== null && <strong className={`clock ${active ? "active" : ""}`}>{formatTime(time)}</strong>}
    </div>
  );
}
