"use client";
import dynamic from "next/dynamic";

// The game uses sockets and Web Workers, so it renders only in the browser.
const ChessApp = dynamic(() => import("../components/ChessApp"), {
  ssr: false,
  // Sent in the server HTML, so search engines can read it before the game loads.
  loading: () => (
    <main className="app-shell">
      <h1>Play chess online free with friends or the computer</h1>
      <p>Create a private room, share the code and play live, or practise against the computer. No sign-up needed.</p>
      <p>Made by iiaaya tech lab, a software company in Patna, Bihar.</p>
    </main>
  ),
});

export default function Page() {
  return <ChessApp />;
}
