import React, { useState, useEffect } from "react";
import { socket } from "./socket";
import "./App.css";

function App() {
  const [connected, setConnected] = useState(false);
  const [roomId, setRoomId] = useState("");
  const [name, setName] = useState("");
  const [joined, setJoined] = useState(false);

  const [gameState, setGameState] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => {
      setConnected(false);
      setJoined(false);
    });

    socket.on("room_state", (state) => {
      console.log("room_state", state);
    });

    socket.on("game_state", (state) => {
      setGameState(state);
      setError("");
    });

    socket.on("new_trick", (data) => {
      console.log("New trick started", data);
    });

    socket.on("error_message", (msg) => {
      setError(msg);
    });

    socket.on("room_full", () => {
      setError("Room is full (4 players).");
    });

    if (!socket.connected) {
      socket.connect();
    }

    return () => {
      socket.off("connect");
      socket.off("disconnect");
      socket.off("room_state");
      socket.off("game_state");
      socket.off("new_trick");
      socket.off("error_message");
      socket.off("room_full");
    };
  }, []);

  const handleJoin = () => {
    if (!name || !roomId) {
      setError("Please enter your name and room ID.");
      return;
    }
    socket.emit("join_room", { roomId, name });
    setJoined(true);
  };

  const handlePlayCard = (card) => {
    if (!roomId) return;
    socket.emit("play_card", { roomId, card });
  };

  const jitsiUrl = roomId
    ? `https://meet.jit.si/bridge-room-${encodeURIComponent(roomId)}`
    : null;

  if (!joined) {
    return (
      <div className="app-container">
        <h1>Online Bridge Table</h1>
        <p>Status: {connected ? "✅ Connected" : "⏳ Connecting..."}</p>
        {error && <p className="error">{error}</p>}
        <div className="join-form">
          <input
            type="text"
            placeholder="Your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <input
            type="text"
            placeholder="Room ID (e.g. family-table)"
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
          />
          <button onClick={handleJoin}>Join Table</button>
        </div>
        <p className="hint">
          Share the same Room ID with friends so you all sit at the same table.
        </p>
      </div>
    );
  }

  const yourSeat = gameState?.yourSeat;
  const yourHand = gameState?.yourHand || [];
  const trick = gameState?.trick;

  return (
    <div className="app-container">
      <header className="top-bar">
        <div>
          <h2>Room: {roomId}</h2>
          <p>You are playing as: <strong>{yourSeat || "Waiting…"}</strong></p>
        </div>
        <div>
          <p>Status: {connected ? "✅ Connected" : "❌ Disconnected"}</p>
          {error && <p className="error">{error}</p>}
        </div>
      </header>

      <div className="main-content">
        <div className="table-section">
          <TableView gameState={gameState} />
          <TrickView trick={trick} />
          <HandView hand={yourHand} onPlayCard={handlePlayCard} />
        </div>

        <div className="video-section">
          <h3>Video Call</h3>
          {jitsiUrl ? (
            <iframe
              title="Video"
              src={jitsiUrl}
              allow="camera; microphone; fullscreen; display-capture"
              style={{ width: "100%", height: "400px", border: "0" }}
            />
          ) : (
            <p>Join a room to start video.</p>
          )}
          <p className="hint">
            Use the controls in the video window to mute/unmute and turn camera on/off.
          </p>
        </div>
      </div>
    </div>
  );
}

function TableView({ gameState }) {
  const players = gameState?.players || {};

  const findPlayerBySeat = (seat) => {
    const entry = Object.entries(players).find(([, p]) => p.seat === seat);
    return entry ? entry[1].name : "Empty";
  };

  return (
    <div className="table-view">
      <div className="seat seat-n">
        <span>N: {findPlayerBySeat("N")}</span>
      </div>
      <div className="middle-row">
        <div className="seat seat-w">
          <span>W: {findPlayerBySeat("W")}</span>
        </div>
        <div className="table-center">Bridge Table</div>
        <div className="seat seat-e">
          <span>E: {findPlayerBySeat("E")}</span>
        </div>
      </div>
      <div className="seat seat-s">
        <span>S: {findPlayerBySeat("S")}</span>
      </div>
    </div>
  );
}

function TrickView({ trick }) {
  if (!trick) return <div className="trick-view">Waiting for game to start…</div>;

  const { cards, leadSeat, order, currentIndex } = trick;
  return (
    <div className="trick-view">
      <h3>Current Trick</h3>
      <p>Lead: {leadSeat} | Playing order: {order.join(" → ")} | Index: {currentIndex}</p>
      <div className="trick-cards">
        <div>N: {cards.N || "-"}</div>
        <div>E: {cards.E || "-"}</div>
        <div>S: {cards.S || "-"}</div>
        <div>W: {cards.W || "-"}</div>
      </div>
    </div>
  );
}

function HandView({ hand, onPlayCard }) {
  return (
    <div className="hand-view">
      <h3>Your Hand</h3>
      <div className="card-list">
        {hand.map((card) => (
          <button
            key={card}
            className="card-btn"
            onClick={() => onPlayCard(card)}
          >
            {card}
          </button>
        ))}
        {hand.length === 0 && <p>No cards (maybe round finished or not started yet).</p>}
      </div>
    </div>
  );
}

export default App;
