import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  collection, query, where, getDocs,
  doc, updateDoc, increment
} from "firebase/firestore";
import { db } from "../firebase/config";

export default function JoinPage() {
  const { code: urlCode } = useParams();
  const [code, setCode]   = useState(urlCode || "");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const hasJoinedRef = useRef(false); // Prevent double-join in Strict Mode

  // Auto-join if code is in URL (from QR scan)
  useEffect(() => { 
    if (urlCode && !hasJoinedRef.current) {
      hasJoinedRef.current = true;
      handleJoin(urlCode);
    }
  }, []);

  async function handleJoin(joinCode) {
    const c = (joinCode || code).toUpperCase().trim();
    if (!c) { setError("Please enter a session code."); return; }
    setLoading(true); setError("");

    const q = query(collection(db, "sessions"),
      where("sessionId", "==", c),
      where("isActive", "==", true));
    const snap = await getDocs(q);

    if (snap.empty) {
      setError("Session not found. Check your code and try again.");
      setLoading(false); return;
    }

    // Increment participant count
    await updateDoc(doc(db, "sessions", snap.docs[0].id), {
      participantsCount: increment(1)
    });

    navigate(`/ask/${c}`);
  }

  return (
    <div className="page">
      <div className="card" style={{ maxWidth: 400, width: "100%" }}>
        <h1 style={{ marginBottom: 6 }}>Join Session</h1>
        <p style={{ marginBottom: 24 }}>Enter the code your teacher shared.</p>

        <input
          className="input"
          placeholder="e.g. AX7K2M"
          value={code}
          onChange={e => setCode(e.target.value.toUpperCase())}
          maxLength={6}
          style={{ textAlign: "center", fontSize: 22, letterSpacing: 6,
            fontWeight: 700, marginBottom: 12 }}
        />

        {error && (
          <p style={{ color: "#C0392B", fontSize: 13, marginBottom: 12 }}>{error}</p>
        )}

        <button className="btn btn-primary" onClick={() => handleJoin()}
          disabled={loading}>
          {loading ? "Joining..." : "Join →"}
        </button>
      </div>
    </div>
  );
}