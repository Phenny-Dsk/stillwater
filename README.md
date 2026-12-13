# Stillwater solitaire

Klondike solitaire (Draw 3 or Draw 1) where every deal, including the daily deal, is checked by a built-in solver so it can always be won.

- Tap or drag to move cards, unlimited undo, solver-backed hints, endless play
- Detailed stats: streaks, times, moves, standard and Vegas scores, clean wins, charts
- **Play together** on two phones: race on an identical deal, or share 8 foundation piles with your own decks
- Installable (Add to Home Screen) and works offline after the first visit; multiplayer needs a connection

Everything is in `index.html`. `src/` holds the pieces it is built from (`app.html`, `solver.js`, `duo.js`).
Multiplayer uses [PeerJS](https://peerjs.com) (MIT), vendored as `peerjs.min.js`.
