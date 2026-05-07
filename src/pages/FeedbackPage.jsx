import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { collection, addDoc, serverTimestamp, query, where, getDocs } from "firebase/firestore";
import { db } from "../firebase/config";

export default function FeedbackPage() {
  const { code } = useParams();
  const navigate = useNavigate();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmitFeedback(e) {
    e.preventDefault();
    if (!comment.trim()) {
      setError("Please write some feedback!");
      return;
    }

    setLoading(true);
    setError("");

    try {
      // Verify session exists
      const sessionQuery = query(collection(db, "sessions"), where("sessionId", "==", code));
      const sessionSnap = await getDocs(sessionQuery);
      
      if (sessionSnap.empty) {
        setError("Session not found.");
        setLoading(false);
        return;
      }

      // Submit feedback
      await addDoc(collection(db, "feedback"), {
        sessionId: code,
        rating: rating,
        comment: comment.trim(),
        createdAt: serverTimestamp(),
      });

      console.log("Feedback submitted for session:", code);
      setSubmitted(true);

      // Redirect after 2 seconds
      setTimeout(() => {
        navigate("/");
      }, 2000);
    } catch (err) {
      console.error("Error submitting feedback:", err);
      setError("Failed to submit feedback. Try again.");
      setLoading(false);
    }
  }

  if (submitted) {
    return (
      <div className="page">
        <div className="card" style={{ maxWidth: 400, width: "100%", textAlign: "center" }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>✅</div>
          <h1 style={{ marginBottom: 8 }}>Thank You!</h1>
          <p style={{ marginBottom: 12, fontSize: 14 }}>
            Your feedback has been recorded. The teacher will see it soon.
          </p>
          <p style={{ fontSize: 12, opacity: 0.6 }}>Redirecting to home...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="card" style={{ maxWidth: 500, width: "100%" }}>
        <h1 style={{ marginBottom: 8 }}>Session Feedback</h1>
        <p style={{ marginBottom: 20, fontSize: 14, opacity: 0.7 }}>
          Help us improve! Share your thoughts about today's session.
        </p>

        <form onSubmit={handleSubmitFeedback}>
          {/* Rating */}
          <div style={{ marginBottom: 20 }}>
            <label style={{ display: "block", marginBottom: 10, fontWeight: 500 }}>
              How would you rate this session?
            </label>
            <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  style={{
                    fontSize: 32,
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    opacity: star <= rating ? 1 : 0.3,
                    transform: star <= rating ? "scale(1.1)" : "scale(1)",
                    transition: "all 0.2s",
                  }}
                >
                  ⭐
                </button>
              ))}
            </div>
            <p style={{ textAlign: "center", fontSize: 12, marginTop: 8, opacity: 0.6 }}>
              {rating} out of 5 stars
            </p>
          </div>

          {/* Comment */}
          <div style={{ marginBottom: 20 }}>
            <label style={{ display: "block", marginBottom: 8, fontWeight: 500 }}>
              Your Feedback
            </label>
            <textarea
              className="input"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="What did you like? What could be improved?"
              maxLength={500}
              style={{
                minHeight: 120,
                fontFamily: "inherit",
                padding: 12,
                fontSize: 14,
                resize: "vertical",
              }}
            />
            <p style={{ fontSize: 12, opacity: 0.5, marginTop: 6 }}>
              {comment.length}/500 characters
            </p>
          </div>

          {error && (
            <div
              style={{
                backgroundColor: "#ffebee",
                color: "#c62828",
                padding: 12,
                borderRadius: 8,
                marginBottom: 16,
                fontSize: 13,
              }}
            >
              {error}
            </div>
          )}

          <button className="btn btn-primary" type="submit" disabled={loading}>
            {loading ? "Submitting..." : "Submit Feedback"}
          </button>
        </form>
      </div>
    </div>
  );
}
