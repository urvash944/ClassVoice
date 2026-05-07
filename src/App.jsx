import { BrowserRouter, Routes, Route } from "react-router-dom";
import HomePage       from "./pages/HomePage";
import JoinPage       from "./pages/JoinPage";
import AskPage        from "./pages/AskPage";
import AdminDashboard from "./pages/AdminDashboard";
import FeedbackPage   from "./pages/FeedbackPage";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/"           element={<HomePage />} />
        <Route path="/join"       element={<JoinPage />} />
        <Route path="/join/:code" element={<JoinPage />} />
        <Route path="/ask/:code"  element={<AskPage />} />
        <Route path="/feedback/:code" element={<FeedbackPage />} />
        <Route path="/admin/:code" element={<AdminDashboard />} />
      </Routes>
    </BrowserRouter>
  );
}