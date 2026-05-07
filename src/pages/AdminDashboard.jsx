import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import ReactionBar from "../features/ReactionBar";
import {
  collection, query, where, onSnapshot, doc, updateDoc, getDocs, addDoc, serverTimestamp
} from "firebase/firestore";
import { db } from "../firebase/config";
import QRDisplay from "../features/QRDisplay";
import { generateSessionCode } from "../utils/sessionUtils";

export default function AdminDashboard() {
  const { code } = useParams();
  const navigate = useNavigate();
  const [questions, setQuestions]       = useState([]);
  const [participants, setParticipants] = useState(0);
  const [sessionDocId, setSessionDocId] = useState(null);
  const [showQR, setShowQR]             = useState(false);
  const [currentQ, setCurrentQ]         = useState(null);
  const [feedback, setFeedback]         = useState([]);

  // Fetch session doc ID + participants (real-time)
  useEffect(() => {
    const q = query(collection(db, "sessions"),
      where("sessionId", "==", code));
    const unsub = onSnapshot(q, snap => {
      if (!snap.empty) {
        const d = snap.docs[0];
        setSessionDocId(d.id);
        setParticipants(d.data().participantsCount || 0);
      }
    });
    return () => unsub();
  }, [code]);

  // Helper: calculate total reactions for a question
  function totalReactions(q) {
    const r = q.reactions || {};
    return Object.values(r).reduce((a, b) => a + b, 0);
  }

  // Real-time question listener
  useEffect(() => {
    const q = query(
      collection(db, "questions"),
      where("sessionId", "==", code)
    );
    const unsub = onSnapshot(q, snap => {
      console.log("Admin: Questions snapshot received:", snap.docs.length);
      const all = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      // Sort by createdAt in JavaScript to avoid needing composite index
      all.sort((a, b) => {
        const aTime = a.createdAt?.toMillis?.() || 0;
        const bTime = b.createdAt?.toMillis?.() || 0;
        return aTime - bTime;
      });
      setQuestions(all);
      // Auto-set current question to first pending if none selected
      setCurrentQ(prev => {
        const pending = all.filter(q => q.status === "pending");
        // Sort pending by most reactions first (teacher sees hottest questions first)
        pending.sort((a, b) => totalReactions(b) - totalReactions(a));
        
        if (!prev || prev.status === "answered") {
          console.log("Admin: Moving to next pending question:", pending[0]?.id);
          return pending[0] || null;
        }
        // Refresh the current question data
        const refreshed = all.find(q => q.id === prev.id);
        if (refreshed && refreshed.status === "pending") {
          return refreshed; // Keep current if still pending
        }
        return pending[0] || null; // Move to next pending
      });
    }, err => {
      console.error("Admin: Error fetching questions:", err);
    });
    return () => unsub();
  }, [code]);

  // Real-time feedback listener
  useEffect(() => {
    const q = query(
      collection(db, "feedback"),
      where("sessionId", "==", code)
    );
    const unsub = onSnapshot(q, snap => {
      console.log("Admin: Feedback snapshot received:", snap.docs.length);
      const all = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      // Sort by newest first
      all.sort((a, b) => {
        const aTime = a.createdAt?.toMillis?.() || 0;
        const bTime = b.createdAt?.toMillis?.() || 0;
        return bTime - aTime;
      });
      setFeedback(all);
    }, err => {
      console.error("Admin: Error fetching feedback:", err);
    });
    return () => unsub();
  }, [code]);

  async function markAnswered() {
    if (!currentQ) return;
    await updateDoc(doc(db, "questions", currentQ.id), { status: "answered" });
    // currentQ will auto-advance via the onSnapshot listener above
  }

  async function generateNewSession() {
    try {
      const newCode = generateSessionCode();
      console.log("Generating new session with code:", newCode);
      await addDoc(collection(db, "sessions"), {
        sessionId:         newCode,
        createdAt:         serverTimestamp(),
        isActive:          true,
        participantsCount: 0,
      });
      console.log("New session created:", newCode);
      navigate(`/admin/${newCode}`);
    } catch (error) {
      console.error("Error creating new session:", error);
      alert("Failed to create new session. Try again.");
    }
  }

  async function endSession() {
    if (!sessionDocId) return;
    if (!confirm("End this session? Students won't be able to submit new questions.")) return;
    await updateDoc(doc(db, "sessions", sessionDocId), { isActive: false });
    alert("Session ended.");
  }

  // Sort pending by most reactions first (teacher sees hottest questions first)
  const pending = questions
    .filter(q => q.status === "pending")
    .sort((a, b) => totalReactions(b) - totalReactions(a));
  const answered = questions.filter(q => q.status === "answered");

  return (
    <div className="page" style={{ justifyContent: "flex-start", paddingTop: 28 }}>
      <div style={{ maxWidth: 560, width: "100%" }}>

        {/* Header bar */}
        <div className="card" style={{ marginBottom: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between",
            alignItems: "center", flexWrap: "wrap", gap: 10 }}>
            <div>
              <h1 style={{ marginBottom: 2 }}>Admin Dashboard</h1>
              <p style={{ fontSize: 13 }}>
                Session:{" "}
                <strong style={{ color: "var(--accent)",
                  letterSpacing: 3 }}>{code}</strong>
              </p>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button className="btn btn-secondary"
                style={{ width: "auto", padding: "8px 14px", fontSize: 13 }}
                onClick={() => setShowQR(v => !v)}>
                {showQR ? "Hide QR" : "Show QR"}
              </button>
              <button className="btn btn-secondary"
                style={{ width: "auto", padding: "8px 14px", fontSize: 13 }}
                onClick={generateNewSession}>
                ⊕ New Session
              </button>
              <button className="btn btn-outline"
                style={{ width: "auto", padding: "8px 14px", fontSize: 13,
                  borderColor: "#C0392B", color: "#C0392B" }}
                onClick={endSession}>
                End Session
              </button>
            </div>
          </div>

          {/* QR Code */}
          {showQR && <QRDisplay code={code} />}

          {/* Stats */}
          <div className="stat-row">
            <div className="stat-box">
              <div className="num" style={{ color: "var(--accent)" }}>
                {participants}
              </div>
              <div className="lbl">👥 Students</div>
            </div>
            <div className="stat-box">
              <div className="num">{questions.length}</div>
              <div className="lbl">Total Qs</div>
            </div>
            <div className="stat-box">
              <div className="num" style={{ color: "#E65100" }}>
                {pending.length}
              </div>
              <div className="lbl">Pending</div>
            </div>
            <div className="stat-box">
              <div className="num" style={{ color: "#2E7D32" }}>
                {answered.length}
              </div>
              <div className="lbl">Answered</div>
            </div>
          </div>
        </div>

        {/* Current question spotlight */}
        <div className="card" style={{ marginBottom: 16 }}>
          <h2 style={{ marginBottom: 14 }}>
            Now answering
            {pending.length > 0 &&
              <span style={{ fontSize: 13, fontWeight: 400,
                opacity: 0.6, marginLeft: 8 }}>
                ({pending.length} remaining)
              </span>
            }
          </h2>

          {currentQ ? (
            <>
              <div style={{
  background:   "var(--secondary)",
  borderRadius: "var(--radius-sm)",
  padding:      "18px 16px",
  marginBottom: 16,
  borderLeft:   "4px solid var(--accent)",
}}>
  <p style={{ fontSize: 18, fontWeight: 500, lineHeight: 1.5,
    opacity: 1, marginBottom: 0 }}>
    {currentQ.text}
  </p>
  <ReactionBar question={currentQ} compact={true} />
</div>
              <button className="btn btn-primary" onClick={markAnswered}>
                ✓ Mark Answered → Next Question
              </button>
            </>
          ) : (
            <div style={{ textAlign: "center", padding: "24px 0",
              opacity: 0.5 }}>
              <div style={{ fontSize: 36, marginBottom: 8 }}>🎉</div>
              <p>All questions answered!</p>
            </div>
          )}
        </div>

        {/* Pending queue */}
        {pending.length > 0 && (
          <div className="card" style={{ marginBottom: 16 }}>
            <h2 style={{ marginBottom: 14 }}>
              Queue
              <span style={{ fontSize: 13, fontWeight: 400,
                opacity: 0.6, marginLeft: 8 }}>
                (oldest first)
              </span>
            </h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {pending.map((q, i) => (
                <div key={q.id} style={{
                  background: i === 0
                    ? "var(--secondary)"
                    : "var(--bg)",
                  borderRadius: "var(--radius-sm)",
                  padding: "12px 14px",
                  display: "flex",
                  gap: 10,
                  alignItems: "flex-start",
                  border: i === 0
                    ? "1.5px solid var(--accent)"
                    : "1.5px solid transparent",
                }}>
                  <span style={{ fontWeight: 700, opacity: 0.4,
                    fontSize: 13, minWidth: 20 }}>
                    {i + 1}
                  </span>
                <div style={{ flex: 1 }}>
  <p style={{ opacity: 1, fontSize: 14, marginBottom: 2 }}>{q.text}</p>
  <ReactionBar question={q} compact={true} />
</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Answered log */}
        {answered.length > 0 && (
          <div className="card">
            <h2 style={{ marginBottom: 14 }}>Answered</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {answered.map(q => (
                <div key={q.id} style={{
                  background: "var(--bg)",
                  borderRadius: "var(--radius-sm)",
                  padding: "10px 14px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  gap: 10,
                  opacity: 0.7,
                }}>
                  <p style={{ fontSize: 14, flex: 1 }}>{q.text}</p>
                  <span className="badge badge-answered">✓</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Feedback section */}
        <div className="card">
          <h2 style={{ marginBottom: 14 }}>
            Feedback
            {feedback.length > 0 && 
              <span style={{ fontSize: 13, fontWeight: 400, opacity: 0.6, marginLeft: 8 }}>
                ({feedback.length})
              </span>
            }
          </h2>

          {feedback.length > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {feedback.map(fb => (
                <div key={fb.id} style={{
                  background: "var(--secondary)",
                  borderRadius: "var(--radius-sm)",
                  padding: "14px 16px",
                  borderLeft: "4px solid #FFC107",
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                    <span style={{ fontSize: 16 }}>
                      {'⭐'.repeat(fb.rating)}
                    </span>
                    <span style={{ fontSize: 12, opacity: 0.6 }}>
                      {fb.rating}/5 stars
                    </span>
                  </div>
                  <p style={{ fontSize: 14, lineHeight: 1.5, marginBottom: 0, wordWrap: "break-word" }}>
                    {fb.comment}
                  </p>
                  <p style={{ fontSize: 11, opacity: 0.5, marginTop: 8 }}>
                    {fb.createdAt?.toDate?.()?.toLocaleString?.() || 'Just now'}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ textAlign: "center", padding: "20px 0", opacity: 0.5 }}>
              <p style={{ fontSize: 14 }}>No feedback yet. Students can leave feedback on the ask page.</p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}