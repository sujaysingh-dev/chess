import { Chess } from "chess.js";

const VALUE = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
const LEVELS = {
  easy: { depth: 1, time: 500, noise: 140 },
  medium: { depth: 2, time: 1500, noise: 20 },
  hard: { depth: 4, time: 4000, noise: 0 },
};
const MATE = 100000;
let deadline = 0;

function evaluate(chess) {
  const board = chess.board();
  const material = board.flat().reduce((sum, p) => sum + (p && p.type !== "p" ? VALUE[p.type] : 0), 0);
  const endgame = material < 2600;
  let score = 0;
  board.forEach((row, r) => row.forEach((p, f) => {
    if (!p) return;
    const center = 7 - Math.abs(3.5 - f) - Math.abs(3.5 - r);
    const advance = p.color === "w" ? 6 - r : r - 1;
    let bonus = 0;
    if (p.type === "p") bonus = advance * (endgame ? 18 : 6) + (f > 1 && f < 6 ? advance * 4 : 0);
    else if (p.type === "n" || p.type === "b") bonus = center * 8;
    else if (p.type === "q") bonus = center * 2;
    else if (p.type === "r") bonus = advance === 5 ? 20 : 0;
    else bonus = endgame ? center * 10 : (p.color === "w" ? r - 7 : -r) * 20 - center * 5;
    score += (p.color === chess.turn() ? 1 : -1) * (VALUE[p.type] + bonus);
  }));
  return score;
}

const priority = m => (m.captured ? 10 * VALUE[m.captured] - VALUE[m.piece] / 10 : 0) + (m.promotion ? 800 : 0);
const ordered = chess => chess.moves({ verbose: true }).sort((a, b) => priority(b) - priority(a));

function search(chess, depth, alpha, beta, ply) {
  if (Date.now() > deadline) throw new Error("timeout");
  const moves = ordered(chess);
  if (!moves.length) return chess.isCheck() ? ply - MATE : 0;
  if (chess.isInsufficientMaterial() || chess.isThreefoldRepetition()) return 0;

  // At the horizon, keep following captures so the computer does not stop mid-exchange.
  let list = moves;
  if (depth <= 0) {
    const stand = evaluate(chess);
    if (stand >= beta || depth <= -3) return stand;
    alpha = Math.max(alpha, stand);
    list = moves.filter(m => m.captured || m.promotion);
  }
  for (const move of list) {
    chess.move(move);
    let score;
    try { score = -search(chess, depth - 1, -beta, -alpha, ply + 1); }
    finally { chess.undo(); }
    if (score >= beta) return score;
    alpha = Math.max(alpha, score);
  }
  return alpha;
}

self.onmessage = ({ data: { sans, level } }) => {
  const chess = new Chess();
  sans.forEach(san => chess.move(san));
  const { depth, time, noise } = LEVELS[level];
  const moves = ordered(chess);
  let best = moves[0];
  deadline = Date.now() + time;

  // Iterative deepening: keep the answer from the last depth that finished in time.
  try {
    for (let d = 1; d <= depth; d++) {
      let top = -Infinity;
      let choice = best;
      for (const move of moves) {
        chess.move(move);
        let score;
        try { score = -search(chess, d - 1, -Infinity, noise ? Infinity : -top, 1); }
        finally { chess.undo(); }
        score += Math.random() * noise;
        if (score > top) { top = score; choice = move; }
      }
      best = choice;
      moves.sort((a, b) => (b === best) - (a === best));
    }
  } catch (error) {
    if (error.message !== "timeout") throw error;
  }
  self.postMessage({ from: best.from, to: best.to, promotion: best.promotion });
};
