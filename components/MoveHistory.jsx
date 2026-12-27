export default function MoveHistory({ history = [] }) {
  const rows = [];
  for (let i = 0; i < history.length; i += 2) {
    rows.push({ number: i / 2 + 1, white: history[i], black: history[i + 1] || "…" });
  }
  return (
    <section className="panel history-panel">
      <div className="section-heading"><h3>Move history</h3><span>{history.length} plies</span></div>
      <div className="history-list">
        {rows.length ? rows.map(row => (
          <div className="history-row" key={row.number}>
            <span className="move-number">{row.number}.</span>
            <span>{row.white}</span><span>{row.black}</span>
          </div>
        )) : <p className="muted">Moves will appear here.</p>}
      </div>
    </section>
  );
}
