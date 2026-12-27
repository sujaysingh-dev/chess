"use client";
import { useLayoutEffect, useMemo, useRef, useState } from "react";

// Cburnett SVG chess set hosted by Wikimedia Commons.
// White = light (lt), Black = dark (dt).
const pieceImages = {
  wk: "https://upload.wikimedia.org/wikipedia/commons/4/42/Chess_klt45.svg",
  wq: "https://upload.wikimedia.org/wikipedia/commons/1/15/Chess_qlt45.svg",
  wr: "https://upload.wikimedia.org/wikipedia/commons/7/72/Chess_rlt45.svg",
  wb: "https://upload.wikimedia.org/wikipedia/commons/b/b1/Chess_blt45.svg",
  wn: "https://upload.wikimedia.org/wikipedia/commons/7/70/Chess_nlt45.svg",
  wp: "https://upload.wikimedia.org/wikipedia/commons/4/45/Chess_plt45.svg",
  bk: "https://upload.wikimedia.org/wikipedia/commons/f/f0/Chess_kdt45.svg",
  bq: "https://upload.wikimedia.org/wikipedia/commons/4/47/Chess_qdt45.svg",
  br: "https://upload.wikimedia.org/wikipedia/commons/f/ff/Chess_rdt45.svg",
  bb: "https://upload.wikimedia.org/wikipedia/commons/9/98/Chess_bdt45.svg",
  bn: "https://upload.wikimedia.org/wikipedia/commons/e/ef/Chess_ndt45.svg",
  bp: "https://upload.wikimedia.org/wikipedia/commons/c/c7/Chess_pdt45.svg",
};

export default function ChessBoard({ game, color, orientation = color, disabled, onMove, history = [] }) {
  const [selected, setSelected] = useState(null);
  const [promotion, setPromotion] = useState(null);
  const boardRef = useRef(null);
  const files = orientation === "b" ? "hgfedcba" : "abcdefgh";
  const ranks = orientation === "b" ? [1, 2, 3, 4, 5, 6, 7, 8] : [8, 7, 6, 5, 4, 3, 2, 1];
  const lastMove = history.at(-1);
  const moveKey = lastMove ? `${lastMove.from}-${lastMove.to}-${history.length}` : "";
  const lastMoveKeyRef = useRef(moveKey);
  const lengthRef = useRef(history.length);

  // Animate the moved SVG itself from the centre of its old square to its new one.
  // A small alternating roll gives the piece a tactile, chess-clock feel.
  useLayoutEffect(() => {
    if (!moveKey || lastMoveKeyRef.current === moveKey) return;
    lastMoveKeyRef.current = moveKey;
    const undone = history.length < lengthRef.current;
    lengthRef.current = history.length;
    setSelected(null);
    setPromotion(null);
    if (undone) return;

    const board = boardRef.current;
    if (!board) return;
    const destination = board.querySelector(`[data-square="${lastMove.to}"] .piece-image`);
    if (!destination) return;

    const boardRect = board.getBoundingClientRect();
    const squareSize = boardRect.width / 8;
    const fromColumn = files.indexOf(lastMove.from[0]);
    const toColumn = files.indexOf(lastMove.to[0]);
    const fromRow = ranks.indexOf(Number(lastMove.from[1]));
    const toRow = ranks.indexOf(Number(lastMove.to[1]));
    if (fromColumn < 0 || toColumn < 0 || fromRow < 0 || toRow < 0) return;

    const deltaX = (fromColumn - toColumn) * squareSize;
    const deltaY = (fromRow - toRow) * squareSize;
    const roll = deltaX === 0
      ? (history.length % 2 ? 8 : -8)
      : deltaX < 0 ? 10 : -10;
    const lift = Math.min(18, Math.max(7, Math.hypot(deltaX, deltaY) * 0.045));

    destination.getAnimations().forEach(animation => animation.cancel());
    const animation = destination.animate(
      [
        { transform: `translate3d(${deltaX}px, ${deltaY}px, 0) rotate(0deg) scale(.96)`, offset: 0 },
        { transform: `translate3d(${deltaX * .52}px, ${deltaY * .52 - lift}px, 0) rotate(${roll}deg) scale(1.08)`, offset: .48 },
        { transform: "translate3d(0, 0, 0) rotate(0deg) scale(1)", offset: 1 },
      ],
      { duration: 520, easing: "cubic-bezier(.2, .78, .22, 1)", fill: "both" }
    );
    animation.onfinish = () => animation.cancel();
  }, [moveKey, lastMove, files, ranks, history.length]);

  const targets = useMemo(() => {
    if (!selected || disabled) return [];
    return game.moves({ square: selected, verbose: true });
  }, [game, selected, disabled]);

  const clickSquare = (square) => {
    if (disabled) return;
    const piece = game.get(square);
    if (!selected) {
      if (piece?.color === color) setSelected(square);
      return;
    }
    if (piece?.color === color) {
      setSelected(square === selected ? null : square);
      return;
    }
    const move = targets.find((item) => item.to === square);
    if (!move) {
      setSelected(null);
      return;
    }
    if (move.promotion) setPromotion({ from: selected, to: square });
    else {
      onMove({ from: selected, to: square, promotion: "q" });
      setSelected(null);
    }
  };

  const choosePromotion = (piece) => {
    onMove({ ...promotion, promotion: piece });
    setPromotion(null);
    setSelected(null);
  };

  return (
    <div className="board-wrap">
      <div className="board-frame">
        <div className="chess-board" ref={boardRef}>
          {ranks.flatMap((rank, row) => files.split("").map((file, column) => {
            const square = `${file}${rank}`;
            const piece = game.get(square);
            const target = targets.find((move) => move.to === square);
            const isLastMove = lastMove && (lastMove.from === square || lastMove.to === square);
            const image = piece ? pieceImages[piece.color + piece.type] : null;
            return (
              <button
                type="button"
                key={square}
                data-square={square}
                aria-label={square}
                className={`square ${(row + column) % 2 ? "light" : "dark"} ${selected === square ? "selected" : ""} ${isLastMove ? "last-move" : ""} ${piece?.type === "k" && piece.color === game.turn() && game.isCheck() ? "in-check" : ""}`}
                onClick={() => clickSquare(square)}
              >
                {image && (
                  <img
                    className={`piece-image ${piece.color === "w" ? "white-piece" : "black-piece"}`}
                    src={image}
                    alt={`${piece.color === "w" ? "White" : "Black"} ${piece.type}`}
                    draggable="false"
                  />
                )}
                {target && <span className={target.captured ? "target capture-target" : "target"} />}
                {column === 0 && <small className="rank-coordinate">{rank}</small>}
                {row === 7 && <small className="file-coordinate">{file}</small>}
              </button>
            );
          }))}
        </div>
      </div>
      {promotion && (
        <div className="modal-backdrop">
          <div className="promotion-dialog">
            <h3>Promote pawn</h3>
            <div className="promotion-choices">
              {["q", "r", "b", "n"].map((type) => (
                <button key={type} onClick={() => choosePromotion(type)}>
                  <img src={pieceImages[color + type]} alt={`${type} promotion`} />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
