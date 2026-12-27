
"use client";

import { useEffect, useMemo, useState } from "react";
import { Chess } from "chess.js";
import socket from "../lib/socket";
import useComputerGame from "../hooks/useComputerGame";
import ChessBoard from "./ChessBoard";
import ChessClock from "./ChessClock";
import MoveHistory from "./MoveHistory";
import Popup from "./Popup";

const GLYPHS = { p: "♟", n: "♞", b: "♝", r: "♜", q: "♛" };

export default function App() {
  const [connected, setConnected] = useState(socket.connected);
  const [code, setCode] = useState("");
  const [onlineColor, setOnlineColor] = useState("");
  const [online, setOnline] = useState(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [side, setSide] = useState("w");
  const [level, setLevel] = useState("medium");
  const [flipped, setFlipped] = useState(false);
  const [ask, setAsk] = useState(null);
  const [seen, setSeen] = useState(false);
  const ai = useComputerGame();

  useEffect(() => {
    const connect = () => setConnected(true);
    const disconnect = () => setConnected(false);

    socket.on("connect", connect);
    socket.on("disconnect", disconnect);
    socket.on("game:state", setOnline);
    socket.on("game:notice", setNotice);

    return () => {
      socket.off("connect", connect);
      socket.off("disconnect", disconnect);
      socket.off("game:state", setOnline);
      socket.off("game:notice", setNotice);
    };
  }, []);

  const vsComputer = Boolean(ai.config);
  const state = vsComputer ? ai.state : online;
  const myColor = vsComputer ? ai.config.color : onlineColor;
  const game = useMemo(() => new Chess(state?.fen), [state?.fen]);
  const active = Boolean(state?.started && !state?.finished);
  const bottom = flipped ? (myColor === "w" ? "b" : "w") : myColor;

  useEffect(() => {
    if (!state?.finished) setSeen(false);
    else setAsk(null);
  }, [state?.finished]);

  const enter = (event, ...args) => {
    setBusy(true);
    socket.emit(event, ...args, result => {
      setBusy(false);
      if (!result?.success)
        return setNotice(result?.message || "Could not enter the room.");
      setCode(result.roomCode);
      setOnlineColor(result.color);
      setNotice(
        result.color === "w"
          ? "Share the room code with your opponent."
          : "You joined the game."
      );
    });
  };

  const send = (event, payload) => {
    const done = result =>
      setNotice(result?.success ? "" : result?.message || "Action failed.");

    if (payload === undefined) socket.emit(event, done);
    else socket.emit(event, payload, done);
  };

  const exit = () => {
    if (vsComputer) ai.stop();
    else socket.emit("room:leave");

    setOnline(null);
    setOnlineColor("");
    setCode("");
    setNotice("");
    setFlipped(false);
    setAsk(null);
  };

  const leave = () => (active ? setAsk("leave") : exit());

  const questions = {
    resign: [
      "⚑",
      "Resign this game?",
      "Your opponent will be declared the winner.",
      "Yes, resign",
      () => (vsComputer ? ai.resign() : send("game:resign")),
    ],
    draw: [
      "½",
      "Offer a draw?",
      "The game ends only if your opponent accepts.",
      "Send offer",
      () => {
        socket.emit("game:draw-offer", r =>
          setNotice(
            r?.success ? "Draw offer sent." : r?.message || "Action failed."
          )
        );
      },
    ],
    leave: [
      "♞",
      "Leave this game?",
      vsComputer
        ? "This game will be lost."
        : "Your opponent will win, and you cannot rejoin.",
      "Leave game",
      exit,
    ],
  };

  const popup = () => {
    if (ask && active) {
      const [icon, title, message, yes, run] = questions[ask];

      return (
        <Popup
          key={ask}
          icon={icon}
          title={title}
          message={message}
          onClose={() => setAsk(null)}
          actions={[
            [
              yes,
              () => {
                setAsk(null);
                run();
              },
            ],
            ["Keep playing", () => setAsk(null)],
          ]}
        />
      );
    }

    if (
      !vsComputer &&
      active &&
      online?.drawOffer &&
      online.drawOffer !== socket.id
    ) {
      const answer = accept => send("game:draw-response", accept);

      return (
        <Popup
          key="offer"
          icon="½"
          title="Draw offered"
          message="Your opponent offers a draw. Do you accept?"
          onClose={() => answer(false)}
          actions={[
            ["Accept draw", () => answer(true)],
            ["Decline", () => answer(false)],
          ]}
        />
      );
    }

    if (myColor && state?.finished && !seen) {
      const won = state.winner === myColor;

      const [icon, title, message] = !state.winner
        ? ["🤝", "It’s a draw", "Well played by both sides."]
        : won
          ? ["🏆", "Congratulations, you won!", "A fine game. Enjoy the victory."]
          : ["♟", "Defeat", "Good fight. Review the moves and try again."];

      return (
        <Popup
          key="result"
          icon={icon}
          title={title}
          message={`${state.result} ${message}`}
          onClose={() => setSeen(true)}
          actions={[
            vsComputer
              ? ["Play again", () => ai.start(myColor, ai.config.level)]
              : ["Back to menu", exit],
            ["View board", () => setSeen(true)],
          ]}
        />
      );
    }

    return null;
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setNotice("Room code copied.");
    } catch {
      setNotice("Copy is unavailable in this browser.");
    }
  };

  const player = color => {
    const taken = (state?.verboseHistory || []).filter(
      m => m.color === color && m.captured
    );

    return (
      <div className="player-animated">
        <ChessClock
          color={color}
          label={
            color === myColor
              ? "You"
              : vsComputer
                ? "Computer"
                : "Opponent"
          }
          time={vsComputer ? null : state?.clock?.[color]}
          captured={taken.map(m => GLYPHS[m.captured]).sort().join("")}
          active={active && state.turn === color}
        />
      </div>
    );
  };

  const status = !state?.started
    ? "Waiting for your opponent"
    : state.finished
      ? state.result
      : ai.thinking && vsComputer
        ? "Computer is thinking…"
        : `${state.turn === myColor ? "Your move" : "Opponent to move"}${
            state.check ? " (check)" : ""
          }`;

  const choice = (value, current, set, text) => (
    <button
      type="button"
      className={`choice-button ${value === current ? "selected" : ""}`}
      aria-pressed={value === current}
      onClick={() => set(value)}
    >
      {text}
    </button>
  );

  return (
    <main className="app-shell">

      {/* HEADER */}
      <header className="topbar">
        <a href="#play" className="brand">
          <span className="brand-mark">♞</span>
          <span className="brand-info">
            <strong>IIAAYA CHESS</strong>
            <small>POWERED BY IIAAYA TECH LAB</small>
          </span>
        </a>

        <div className="connection">
          <span className={`connection-dot ${connected ? "online" : ""}`} />
          {connected ? "ONLINE PLAY READY" : "ONLINE PLAY UNAVAILABLE"}
        </div>
      </header>

      {!myColor ? (
        <section className="start">

          {/* HERO SECTION */}
          <div className="hero">
            <div className="hero-content">
              <span className="eyebrow">
                <span className="eyebrow-line" />
                WELCOME TO THE IIAAYA CHESS ARENA
              </span>

              <h1>
                THINK SMART.
                <br />
                <span>PLAY BOLD.</span>
                <br />
                WIN BIG<span className="gold-dot">.</span>
              </h1>

              <p>
                Discover a world of strategy, intelligence and competition.
                Challenge the computer, connect with friends and experience
                the timeless game of chess in a modern digital arena.
              </p>

              <div className="hero-actions">
                <a className="hero-link" href="#play">
                  EXPLORE GAMES <span>↗</span>
                </a>
                <span className="hero-note">FREE TO START PLAYING</span>
              </div>

              <div className="hero-stats">
                <div>
                  <strong>02</strong>
                  <span>GAME MODES</span>
                </div>
                <div>
                  <strong>∞</strong>
                  <span>STRATEGIES</span>
                </div>
                <div>
                  <strong>01</strong>
                  <span>YOUR NEXT MOVE</span>
                </div>
              </div>
            </div>

            {/* ANIMATED CHESS ATMOSPHERE */}
            <div className="hero-visual">
              <div className="hero-glow" />
              <div className="orbit orbit-one" />
              <div className="orbit orbit-two" />

              <span className="floating-piece piece-one">♞</span>
              <span className="floating-piece piece-two">♜</span>
              <span className="floating-piece piece-three">♛</span>
              <span className="floating-piece piece-four">♟</span>
              <span className="floating-piece piece-five">♝</span>

              <div className="hero-board-wrap">
                <div className="hero-board" aria-hidden="true">
                  {Array.from({ length: 64 }, (_, i) => (
                    <span
                      key={i}
                      className={(Math.floor(i / 8) + i) % 2 ? "d" : "l"}
                    >
                      {{
                        4: "♜",
                        6: "♚",
                        13: "♟",
                        14: "♟",
                        15: "♟",
                        53: "♙",
                        54: "♙",
                        55: "♙",
                        59: "♖",
                        62: "♔",
                      }[i]}
                    </span>
                  ))}
                </div>
              </div>

              <div className="board-caption">
                <span>♔</span>
                EVERY MOVE MATTERS
              </div>
            </div>
          </div>

          {/* GAME MODES */}
          <div className="section-heading" id="play">
            <div>
              <span className="eyebrow">CHOOSE YOUR EXPERIENCE</span>
              <h2>Enter the arena<span>.</span></h2>
              <p>Choose your opponent. Create your own winning strategy.</p>
            </div>
            <span className="mode-count">02 GAME MODES</span>
          </div>

          <div className="start-options">

            {/* COMPUTER GAME */}
            <div className="lobby-card animated-card">
              <div className="card-top">
                <div className="card-icon">♟</div>
                <span className="card-number">01 / SINGLE PLAYER</span>
              </div>

              <span className="card-label">ARTIFICIAL INTELLIGENCE</span>
              <h2>Challenge the Computer</h2>

              <p className="muted">
                Sharpen your skills and challenge computer opponents.
                Select your side and difficulty to begin your chess journey.
              </p>

              <div className="option-divider" />

              <p className="option-title">CHOOSE YOUR SIDE</p>
              <div className="segmented">
                {choice("w", side, setSide, "♔ White")}
                {choice("b", side, setSide, "♚ Black")}
                {choice("random", side, setSide, "Random")}
              </div>

              <p className="option-title">SELECT DIFFICULTY</p>
              <div className="segmented">
                {choice("easy", level, setLevel, "Easy")}
                {choice("medium", level, setLevel, "Medium")}
                {choice("hard", level, setLevel, "Hard")}
              </div>

              <button
                className="primary-button"
                onClick={() => {
                  setNotice("");
                  ai.start(side, level);
                }}
              >
                START PLAYING <span>→</span>
              </button>
            </div>

            {/* ONLINE GAME */}
            <div className="lobby-card online-card animated-card">
              <div className="card-top">
                <div className="card-icon">♞</div>
                <span className="card-number">02 / MULTIPLAYER</span>
              </div>

              <span className="card-label">REAL-TIME COMPETITION</span>
              <h2>Play With Friends</h2>

              <p className="muted">
                Create a private chess room, invite your friends and
                experience competitive online chess together.
              </p>

              <div className="option-divider" />

              <div className="online-status">
                <span className={`connection-dot ${connected ? "online" : ""}`} />
                {connected ? "MULTIPLAYER AVAILABLE" : "SERVER CONNECTION REQUIRED"}
              </div>

              <button
                className="primary-button"
                disabled={!connected || busy}
                onClick={() => enter("room:create")}
              >
                {busy ? "CREATING ROOM..." : "CREATE PRIVATE ROOM"}
                <span>→</span>
              </button>

              <div className="join-divider">
                <span>OR JOIN A FRIEND</span>
              </div>

              <form
                className="join-row"
                onSubmit={e => {
                  e.preventDefault();
                  if (connected && !busy && code.length === 6)
                    enter("room:join", code);
                }}
              >
                <input
                  id="room-code"
                  maxLength={6}
                  value={code}
                  placeholder="ENTER SIX-DIGIT CODE"
                  onChange={e =>
                    setCode(e.target.value.toUpperCase().trim())
                  }
                />

                <button
                  className="secondary-button"
                  disabled={!connected || busy || code.length !== 6}
                >
                  JOIN <span>→</span>
                </button>
              </form>

              {notice && (
                <p className="notice" role="status">
                  {notice}
                </p>
              )}
            </div>
          </div>

          {/* ABOUT THE GAME */}
          <div className="about">
            <section>
              <span className="about-icon">01</span>
              <h2>Private Multiplayer</h2>
              <ol>
                <li>Create a private chess room.</li>
                <li>Share your six-character room code.</li>
                <li>Invite a friend and start playing.</li>
              </ol>
            </section>

            <section>
              <span className="about-icon">02</span>
              <h2>Fair Gameplay</h2>
              <p>
                Every online move is checked by the server.
                Timed clocks, draw offers and resignation
                provide a structured multiplayer experience.
              </p>
            </section>

            <section>
              <span className="about-icon">03</span>
              <h2>Strategy and Competition</h2>
              <p>
                Improve your game, plan your moves and
                compete for checkmate. Every match is
                another opportunity to learn.
              </p>
            </section>
          </div>

          {/* FEATURES */}
          <section className="platform-section">

            <div className="platform-intro">
              <span className="eyebrow">THE IIAAYA CHESS EXPERIENCE</span>
              <h2>
                More than a game.
                <br />
                <span>A world of strategy.</span>
              </h2>
              <p>
                Experience chess through a modern digital platform
                designed to bring strategy, competition and
                technology together.
              </p>
            </div>

            <div className="feature-grid">

              <article className="feature-card">
                <div className="feature-icon">♟</div>
                <span>01 / INTELLIGENCE</span>
                <h3>Computer Opponents</h3>
                <p>
                  Challenge the computer with different difficulty
                  levels and develop your strategic thinking.
                </p>
              </article>

              <article className="feature-card">
                <div className="feature-icon">♞</div>
                <span>02 / CONNECTION</span>
                <h3>Real-Time Multiplayer</h3>
                <p>
                  Connect with friends using private room codes
                  and enjoy live online chess matches.
                </p>
              </article>

              <article className="feature-card">
                <div className="feature-icon">◷</div>
                <span>03 / PRECISION</span>
                <h3>Chess Clock</h3>
                <p>
                  Keep track of your playing time and make
                  every second count in online matches.
                </p>
              </article>

              <article className="feature-card">
                <div className="feature-icon">♜</div>
                <span>04 / ANALYSIS</span>
                <h3>Move History</h3>
                <p>
                  Follow previous moves and review the progression
                  of your current match.
                </p>
              </article>

              <article className="feature-card">
                <div className="feature-icon">♛</div>
                <span>05 / CONTROL</span>
                <h3>Game Management</h3>
                <p>
                  Use board orientation, undo, restart,
                  draw offers and resignation controls.
                </p>
              </article>

              <article className="feature-card">
                <div className="feature-icon">◇</div>
                <span>06 / ACCESSIBILITY</span>
                <h3>Responsive Experience</h3>
                <p>
                  Enjoy a clean and responsive interface
                  across desktop, tablet and mobile devices.
                </p>
              </article>

            </div>

            {/* CHESS VISUAL EXPERIENCE */}
            <div className="experience-section">
              <div className="experience-visual">
                <div className="experience-glow" />
                <div className="experience-ring" />
                <span className="experience-queen">♛</span>
                <span className="experience-knight">♞</span>
                <span className="experience-caption">
                  STRATEGY IS EVERYTHING
                </span>
              </div>

              <div className="experience-content">
                <span className="eyebrow">BUILT FOR CHESS ENTHUSIASTS</span>
                <h2>
                  Think ahead.
                  <br />
                  <span>Move with purpose.</span>
                </h2>

                <p>
                  Chess is more than moving pieces across a board.
                  It is a game of patience, creativity, concentration
                  and strategic thinking.
                </p>

                <p>
                  IIAAYA CHESS brings these elements into a
                  modern digital environment where every player
                  can challenge themselves and enjoy the game.
                </p>

                <a href="#play" className="text-link">
                  START YOUR JOURNEY <span>↗</span>
                </a>
              </div>
            </div>

            {/* HOW TO PLAY */}
            <div className="steps-section">
              <div className="section-heading">
                <div>
                  <span className="eyebrow">GET STARTED IN MINUTES</span>
                  <h2>Three steps. One game.</h2>
                </div>
              </div>

              <div className="steps-grid">
                <article className="step-card">
                  <span>01</span>
                  <h3>Choose Your Mode</h3>
                  <p>
                    Select computer gameplay or online multiplayer
                    depending on how you want to play.
                  </p>
                </article>

                <article className="step-card">
                  <span>02</span>
                  <h3>Set Up Your Match</h3>
                  <p>
                    Select your side and difficulty, or create
                    a private room and invite a friend.
                  </p>
                </article>

                <article className="step-card">
                  <span>03</span>
                  <h3>Make Your Move</h3>
                  <p>
                    Think strategically, play confidently
                    and enjoy every moment of the game.
                  </p>
                </article>
              </div>
            </div>

            {/* COMPANY PROMOTION */}
            <div className="company-section">

              <div className="company-logo">
                <span>♞</span>
                <div>
                  <strong>IIAAYA</strong>
                  <small>TECH LAB</small>
                </div>
              </div>

              <span className="eyebrow">THE COMPANY BEHIND THE EXPERIENCE</span>

              <h2>
                Technology meets
                <br />
                <span>creative thinking.</span>
              </h2>

              <p>
                IIAAYA TECH LAB is a software and technology
                company based in Patna, Bihar, India, focused
                on developing modern digital experiences and
                custom software solutions.
              </p>

              <p>
                From web applications to business software,
                we aim to transform ideas into practical
                digital products through thoughtful design,
                modern technologies and innovation.
              </p>

              <div className="company-services">

                <div>
                  <span>01</span>
                  <strong>Web Development</strong>
                  <small>
                    Modern websites and web applications.
                  </small>
                </div>

                <div>
                  <span>02</span>
                  <strong>Custom Software</strong>
                  <small>
                    Digital solutions for business needs.
                  </small>
                </div>

                <div>
                  <span>03</span>
                  <strong>AI & Technology</strong>
                  <small>
                    Intelligent and modern applications.
                  </small>
                </div>

                <div>
                  <span>04</span>
                  <strong>Application Development</strong>
                  <small>
                    Scalable digital product development.
                  </small>
                </div>

              </div>

              <div className="company-location">
                <span>⌖</span>
                Patna, Bihar, India
                <span className="location-divider">|</span>
                Building Digital Experiences
              </div>
            </div>

            {/* COMPANY CTA */}
            <div className="company-cta">
              <div className="cta-decoration">♔</div>

              <span className="eyebrow">HAVE AN IDEA? LET'S BUILD IT.</span>

              <h2>
                Your vision.
                <br />
                <span>Our technology.</span>
              </h2>

              <p>
                Looking for a modern website, custom software
                or a digital solution for your business?
                IIAAYA TECH LAB is ready to turn ideas into
                meaningful digital experiences.
              </p>

              <a
                href="mailto:contact@iiaaya.com"
                className="cta-button"
              >
                DISCUSS YOUR PROJECT <span>↗</span>
              </a>

              <small>IIAAYA TECH LAB · PATNA, INDIA</small>
            </div>

            {/* FINAL GAME CTA */}
            <div className="final-cta">
              <div className="cta-decoration">♛</div>

              <span className="eyebrow">YOUR NEXT MOVE STARTS NOW</span>

              <h2>
                Ready to enter
                <br />
                <span>the chess arena?</span>
              </h2>

              <p>
                Challenge the computer. Compete with friends.
                Discover your next winning strategy.
              </p>

              <a href="#play" className="cta-button">
                PLAY IIAAYA CHESS <span>→</span>
              </a>

              <small>POWERED BY IIAAYA TECH LAB</small>
            </div>

          </section>
        </section>
      ) : (
        <section className="game-layout game-entrance">
          <div className="board-section">
            <div className="game-heading">
              <div>
                <span className="eyebrow">IIAAYA CHESS / LIVE MATCH</span>
                <h2>{vsComputer ? "Computer Match" : "Online Match"}</h2>
              </div>

              <span className="live-indicator">
                <span className="connection-dot online" />
                {active ? "IN PROGRESS" : "GAME FINISHED"}
              </span>
            </div>

            {player(bottom === "w" ? "b" : "w")}

            <div className="board-entrance">
              <ChessBoard
                game={game}
                color={myColor}
                orientation={bottom}
                disabled={!active || state.turn !== myColor}
                onMove={vsComputer ? ai.move : move => send("game:move", move)}
                history={state?.verboseHistory}
              />
            </div>

            {player(bottom)}

            <div className="turn-status" role="status">
              <span className="status-icon">♟</span>
              <strong>{status}</strong>
            </div>
          </div>

          <aside className="sidebar sidebar-entrance">
            <div className="sidebar-heading">
              <span className="eyebrow">IIAAYA CHESS</span>
              <h2>Game controls</h2>
            </div>

            <MoveHistory history={state?.history} />

            <section className="panel controls-panel">
              <h3>GAME ACTIONS</h3>

              {!vsComputer && (
                <button className="control-button" onClick={copyCode}>
                  <span>▣</span>
                  Copy room code
                  <strong>{code}</strong>
                </button>
              )}

              <button
                className="control-button"
                onClick={() => setFlipped(f => !f)}
              >
                <span>↻</span>
                Flip board
              </button>

              {vsComputer ? (
                <>
                  <button
                    className="control-button"
                    disabled={!ai.canUndo}
                    onClick={ai.undo}
                  >
                    <span>↶</span>
                    Undo move
                  </button>

                  <button
                    className="control-button"
                    onClick={() => ai.start(myColor, ai.config.level)}
                  >
                    <span>⟳</span>
                    Restart
                  </button>
                </>
              ) : (
                <button
                  className="control-button"
                  disabled={!active}
                  onClick={() => setAsk("draw")}
                >
                  <span>½</span>
                  Offer draw
                </button>
              )}

              <button
                className="control-button resign-button"
                disabled={!active}
                onClick={() => setAsk("resign")}
              >
                <span>⚑</span>
                Resign game
              </button>

              <button className="control-button back-button" onClick={leave}>
                <span>←</span>
                Back to menu
              </button>
            </section>

            {notice && <div className="notice">{notice}</div>}
          </aside>
        </section>
      )}

      {popup()}

      <footer className="footer">
        <div className="footer-brand">
          <span>♞</span>
          <div>
            <strong>IIAAYA CHESS</strong>
            <small>POWERED BY IIAAYA TECH LAB</small>
          </div>
        </div>

        <p>
          A digital chess experience by IIAAYA TECH LAB.
          <br />
          Patna, Bihar, India.
        </p>

        <p>© 2026 IIAAYA TECH LAB. All rights reserved.</p>
      </footer>
    </main>
  );
}
