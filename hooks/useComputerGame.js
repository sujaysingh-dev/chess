import { useEffect, useState } from "react";
import { Chess } from "chess.js";

export default function useComputerGame() {
  const [config, setConfig] = useState(null); // { color, level }
  const [chess, setChess] = useState(() => new Chess());
  const [version, setVersion] = useState(0);
  const [resigned, setResigned] = useState(false);
  const bump = () => setVersion(v => v + 1);
  const finished = resigned || chess.isGameOver();
  const thinking = Boolean(config) && !finished && chess.turn() !== config.color;

  useEffect(() => {
    if (!thinking) return;
    const worker = new Worker(new URL("../ai/engine.worker.js", import.meta.url), { type: "module" });
    const started = Date.now();
    let timer;
    worker.onmessage = ({ data }) => {
      timer = setTimeout(() => { chess.move(data); bump(); }, Math.max(0, 450 - (Date.now() - started)));
    };
    worker.postMessage({ sans: chess.history(), level: config.level });
    return () => { clearTimeout(timer); worker.terminate(); };
  }, [thinking, chess, version, config]);

  const start = (color, level) => {
    setChess(new Chess());
    setResigned(false);
    setConfig({ color: color === "random" ? (Math.random() < 0.5 ? "w" : "b") : color, level });
  };

  const move = m => {
    if (thinking || finished) return;
    chess.move(m);
    bump();
  };

  const canUndo = Boolean(config) && chess.history().length >= (config.color === "w" ? 1 : 2);
  const undo = () => {
    if (!canUndo) return;
    chess.undo();
    if (chess.turn() !== config.color) chess.undo();
    setResigned(false);
    bump();
  };

  let result = "";
  if (resigned) result = "You resigned. The computer wins.";
  else if (chess.isCheckmate()) result = chess.turn() === config?.color ? "Checkmate. The computer wins." : "Checkmate. You win!";
  else if (chess.isStalemate()) result = "Draw by stalemate.";
  else if (chess.isThreefoldRepetition()) result = "Draw by repetition.";
  else if (chess.isInsufficientMaterial()) result = "Draw: not enough pieces to checkmate.";
  else if (chess.isDraw()) result = "Draw by the fifty-move rule.";

  const loser = resigned ? config?.color : chess.isCheckmate() ? chess.turn() : null;
  const state = {
    winner: loser ? (loser === "w" ? "b" : "w") : null,
    fen: chess.fen(), turn: chess.turn(), history: chess.history(),
    verboseHistory: chess.history({ verbose: true }),
    started: true, finished, result, check: chess.isCheck(),
  };

  return { config, state, thinking, canUndo, start, move, undo,
    resign: () => setResigned(true), stop: () => setConfig(null) };
}
