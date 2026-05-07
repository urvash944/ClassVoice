import { doc, updateDoc, increment } from "firebase/firestore";
import { db } from "../firebase/config";

const EMOJIS = ["👍", "🔥", "❤️"];

// sessionStorageKey tracks which questions THIS student already reacted to
function getReacted() {
  try { return JSON.parse(sessionStorage.getItem("cv_reacted") || "{}"); }
  catch { return {}; }
}
function setReacted(obj) {
  sessionStorage.setItem("cv_reacted", JSON.stringify(obj));
}

export default function ReactionBar({ question, compact = false }) {
  const reactions = question.reactions || { "👍": 0, "🔥": 0, "❤️": 0 };
  const reacted   = getReacted();
  const myEmoji   = reacted[question.id]; // which emoji this student picked

  async function handleReact(emoji) {
    // One reaction per question per session (toggle off not allowed — keeps it simple)
    if (myEmoji) return;

    // Optimistic UI — update sessionStorage immediately
    const updated = { ...getReacted(), [question.id]: emoji };
    setReacted(updated);

    // Write to Firestore using dot notation for nested field increment
    await updateDoc(doc(db, "questions", question.id), {
      [`reactions.${emoji}`]: increment(1)
    });
  }

  const totalReactions = Object.values(reactions).reduce((a, b) => a + b, 0);

  return (
    <div style={{
      display: "flex",
      gap: compact ? 6 : 8,
      alignItems: "center",
      flexWrap: "wrap",
      marginTop: compact ? 6 : 10,
    }}>
      {EMOJIS.map(emoji => {
        const count    = reactions[emoji] || 0;
        const isMyPick = myEmoji === emoji;
        const hasReacted = !!myEmoji;

        return (
          <button
            key={emoji}
            onClick={() => handleReact(emoji)}
            title={hasReacted ? (isMyPick ? "Your reaction" : "Already reacted") : `React with ${emoji}`}
            style={{
              display:       "inline-flex",
              alignItems:    "center",
              gap:           4,
              padding:       compact ? "3px 9px" : "5px 12px",
              borderRadius:  20,
              border:        isMyPick
                               ? "1.5px solid var(--accent)"
                               : "1.5px solid var(--primary)",
              background:    isMyPick
                               ? "var(--secondary)"
                               : "transparent",
              cursor:        hasReacted ? "default" : "pointer",
              fontSize:      compact ? 13 : 14,
              fontWeight:    600,
              color:         "var(--text)",
              opacity:       hasReacted && !isMyPick ? 0.5 : 1,
              transition:    "all 0.15s",
              transform:     isMyPick ? "scale(1.08)" : "scale(1)",
            }}
          >
            <span style={{ fontSize: compact ? 14 : 16 }}>{emoji}</span>
            {count > 0 && (
              <span style={{ fontSize: compact ? 11 : 13, opacity: 0.85 }}>
                {count}
              </span>
            )}
          </button>
        );
      })}

      {/* Total heat indicator — only show if there's activity */}
      {totalReactions >= 3 && !compact && (
        <span style={{
          fontSize: 12,
          opacity: 0.45,
          marginLeft: 4,
        }}>
          {totalReactions} reactions
        </span>
      )}
    </div>
  );
}