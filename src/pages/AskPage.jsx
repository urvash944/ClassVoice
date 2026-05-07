import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  collection, addDoc, serverTimestamp,
  query, where, onSnapshot
} from "firebase/firestore";
import { db } from "../firebase/config";
import ReactionBar from "../features/ReactionBar";

export default function AskPage() {
  const { code } = useParams();
  const navigate = useNavigate();
  const [text, setText]           = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading]     = useState(false);
  const [questions, setQuestions] = useState([]);
  const [error, setError]         = useState("");

  useEffect(() => {
    const q = query(
      collection(db, "questions"),
      where("sessionId", "==", code)
    );
    const unsub = onSnapshot(q, snap => {
      console.log("Questions snapshot received:", snap.docs.length);
      const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      // Sort by createdAt in JavaScript to avoid needing composite index
      docs.sort((a, b) => {
        const aTime = a.createdAt?.toMillis?.() || 0;
        const bTime = b.createdAt?.toMillis?.() || 0;
        return aTime - bTime;
      });
      setQuestions(docs);
    }, err => {
      console.error("Error fetching questions:", err);
      setError("Error loading questions: " + err.message);
    });
    return () => unsub();
  }, [code]);

  async function submitQuestion() {
    if (!text.trim())            { setError("Please write a question first."); return; }
    if (text.trim().length < 5) { setError("Question is too short."); return; }
    setLoading(true); setError("");

    try {
      const result = await addDoc(collection(db, "questions"), {
        sessionId: code,
        text:      text.trim(),
        status:    "pending",
        upvotes:   0,
        reactions: { "👍": 0, "🔥": 0, "❤️": 0 },
        createdAt: serverTimestamp(),
      });
      console.log("Question submitted successfully:", result.id);
      setText("");
      setSubmitted(true);
    } catch (err) {
      console.error("Error submitting question:", err);
      setError("Failed to submit question: " + err.message);
    }
    setLoading(false);
  }

  // Sort live feed by total reactions (most reacted first) then by time
  function totalReactions(q) {
    const r = q.reactions || {};
    return Object.values(r).reduce((a, b) => a + b, 0);
  }

  const pending  = questions.filter(q => q.status === "pending");
  const answered = questions.filter(q => q.status === "answered");

  const sortedFeed = [...questions].sort((a, b) => {
    if (a.status !== b.status) return a.status === "pending" ? -1 : 1;
    return totalReactions(b) - totalReactions(a);
  });

  return (
    <div className="page" style={{ justifyContent: "flex-start", paddingTop: 36 }}>
      <div style={{ maxWidth: 480, width: "100%" }}>

        {/* Header */}
        <div className="card" style={{ marginBottom: 16, textAlign: "center" }}>
          <div style={{ fontSize: 36, marginBottom: 6 }}>🙋</div>
          <h1 style={{ marginBottom: 4 }}>Ask Anonymously</h1>
          <p>Session <strong style={{ color: "var(--accent)", letterSpacing: 3 }}>{code}</strong></p>

          <div className="stat-row" style={{ marginTop: 16 }}>
            <div className="stat-box">
              <div className="num">{questions.length}</div>
              <div className="lbl">Total</div>
            </div>
            <div className="stat-box">
              <div className="num" style={{ color: "#E65100" }}>{pending.length}</div>
              <div className="lbl">Pending</div>
            </div>
            <div className="stat-box">
              <div className="num" style={{ color: "#2E7D32" }}>{answered.length}</div>
              <div className="lbl">Answered</div>
            </div>
          </div>

          <button 
            className="btn btn-outline" 
            style={{ 
              marginTop: 16,
              width: "auto", 
              padding: "8px 14px", 
              fontSize: 13,
              borderColor: "#2196F3",
              color: "#2196F3"
            }}
            onClick={() => navigate(`/feedback/${code}`)}
          >
            💬 Leave Feedback
          </button>
        </div>

        {/* Ask box */}
        <div className="card" style={{ marginBottom: 16 }}>
          {submitted ? (
            <div style={{ textAlign: "center", padding: "8px 0" }}>
              <div style={{ fontSize: 40, marginBottom: 8 }}>✅</div>
              <h2>Question sent!</h2>
              <p style={{ marginBottom: 16 }}>Your teacher will see it live.</p>
              <button className="btn btn-secondary" onClick={() => setSubmitted(false)}>
                Ask another
              </button>
            </div>
          ) : (
            <>
              <h2 style={{ marginBottom: 14 }}>Your question</h2>
              <textarea
                className="input"
                placeholder="Type your question... (completely anonymous)"
                value={text}
                onChange={e => { setText(e.target.value); setError(""); }}
                maxLength={300}
              />
              <div style={{ fontSize: 12, opacity: 0.5, textAlign: "right",
                marginTop: 4, marginBottom: 12 }}>
                {text.length}/300
              </div>
              {error && (
                <p style={{ color: "#C0392B", fontSize: 13, marginBottom: 10 }}>{error}</p>
              )}
              <button className="btn btn-primary" onClick={submitQuestion} disabled={loading}>
                {loading ? "Sending..." : "Send Question →"}
              </button>
            </>
          )}
        </div>

        {/* Live feed — sorted by reactions */}
        {questions.length > 0 && (
          <div className="card">
            <h2 style={{ marginBottom: 4 }}>Live feed</h2>
            <p style={{ fontSize: 12, marginBottom: 16 }}>
              React to questions you also want answered 👇
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {sortedFeed.map(q => (
                <div key={q.id} style={{
                  background:   "var(--secondary)",
                  borderRadius: "var(--radius-sm)",
                  padding:      "12px 14px",
                  opacity:      q.status === "answered" ? 0.6 : 1,
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between",
                    alignItems: "flex-start", gap: 10, marginBottom: 4 }}>
                    <p style={{ opacity: 1, fontSize: 14, flex: 1 }}>{q.text}</p>
                    <span className={`badge badge-${q.status}`}>{q.status}</span>
                  </div>
                  {/* Reaction bar — disabled on answered questions */}
                  {q.status === "pending" && <ReactionBar question={q} />}
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}