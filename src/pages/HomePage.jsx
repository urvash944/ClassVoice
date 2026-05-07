import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase/config";
import { generateSessionCode } from "../utils/sessionUtils";

export default function HomePage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function createSession() {
    try {
      setError("");
      console.log("Creating session...");
      setLoading(true);
      const code = generateSessionCode();
      console.log("Generated code:", code);
      
      // Add timeout to prevent infinite hanging
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Timeout: Firestore database not responding. Make sure your Firestore database is created.")), 10000)
      );
      
      const createPromise = addDoc(collection(db, "sessions"), {
        sessionId:         code,
        createdAt:         serverTimestamp(),
        isActive:          true,
        participantsCount: 0,
      });
      
      const docRef = await Promise.race([createPromise, timeoutPromise]);
      console.log("Session created with doc ID:", docRef.id);
      
      console.log("Navigating to /admin/" + code);
      navigate(`/admin/${code}`);
    } catch (error) {
      const errorMsg = error.message || String(error);
      console.error("Error creating session:", error);
      
      // Check if database doesn't exist
      if (errorMsg.includes("not found") || errorMsg.includes("FAILED_PRECONDITION") || errorMsg.includes("Timeout") || errorMsg.includes("not responding")) {
        setError("⚠️ Firestore database not initialized. Visit: https://console.firebase.google.com/project/classvoice-e11e6/firestore → Click 'Create Database' → 'Start in test mode' → 'Create'. Then refresh this page.");
      } else {
        setError(errorMsg);
      }
      setLoading(false);
    }
  }

  return (
    <div className="page">
      <div className="card" style={{ maxWidth: 400, width: "100%", textAlign: "center" }}>
        <div style={{ fontSize: 48, marginBottom: 12 }}>🎓</div>
        <h1 style={{ marginBottom: 8 }}>ClassVoice</h1>
        <p style={{ marginBottom: 28 }}>Anonymous Q&amp;A for your classroom — live, simple, honest.</p>
        
        {error && (
          <div style={{ 
            backgroundColor: "#ffebee", 
            color: "#c62828", 
            padding: 12, 
            borderRadius: 8,
            marginBottom: 12,
            fontSize: 13,
            textAlign: "left"
          }}>
            <strong>Error:</strong> {error}
          </div>
        )}
        
        <button className="btn btn-primary" onClick={createSession} disabled={loading}
          style={{ marginBottom: 12 }}>
          {loading ? "Creating..." : "✦ Start a Session (Teacher)"}
        </button>
        <button className="btn btn-secondary" onClick={() => navigate("/join")}>
          Join a Session (Student)
        </button>
      </div>
    </div>
  );
}