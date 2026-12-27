import { Chess } from "chess.js";
import { updateClock, clockSnapshot } from "./clockService.js";

export function createGame(initialTimeMs) {
  return {
    chess: new Chess(),
    players: { w: null, b: null },
    clock: { w: initialTimeMs, b: initialTimeMs },
    started: false,
    finished: false,
    result: "",
    lastTick: Date.now(),
    drawOffer: null
  };
}

export function finishIfNeeded(game) {
  if (game.chess.isCheckmate()) {
    game.finished = true;
    game.result = game.chess.turn() === "w"
      ? "Black wins by checkmate!"
      : "White wins by checkmate!";
  } else if (game.chess.isDraw()) {
    game.finished = true;
    game.result = game.chess.isStalemate() ? "Draw by stalemate."
      : game.chess.isThreefoldRepetition() ? "Draw by repetition."
      : game.chess.isInsufficientMaterial() ? "Draw: not enough pieces to checkmate."
      : "Draw by the fifty-move rule.";
  }
}

export function getGameState(game) {
  updateClock(game);
  return {
    fen: game.chess.fen(),
    turn: game.chess.turn(),
    history: game.chess.history(),
    verboseHistory: game.chess.history({ verbose: true }).map(move => ({
      san: move.san, from: move.from, to: move.to, color: move.color, captured: move.captured
    })),
    clock: clockSnapshot(game),
    started: game.started,
    finished: game.finished,
    result: game.result,
    winner: game.result.startsWith("White wins") ? "w" : game.result.startsWith("Black wins") ? "b" : null,
    check: game.chess.isCheck(),
    checkmate: game.chess.isCheckmate(),
    draw: game.chess.isDraw(),
    players: { white: Boolean(game.players.w), black: Boolean(game.players.b) },
    drawOffer: game.drawOffer
  };
}
