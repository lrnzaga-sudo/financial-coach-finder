import { Routes, Route, Navigate } from "react-router-dom";
import Landing from "./pages/Landing.jsx";
import Directory from "./pages/Directory.jsx";
import CoachProfile from "./pages/CoachProfile.jsx";
import JoinAsCoach from "./pages/JoinAsCoach.jsx";
import AdminApplications from "./pages/AdminApplications.jsx";
import About from "./pages/About.jsx";
import Faq from "./pages/Faq.jsx";
import Blog from "./pages/Blog.jsx";
import Legal from "./pages/Legal.jsx";
import Saved from "./pages/Saved.jsx";
import Profile from "./pages/Profile.jsx";
import Auth from "./pages/Auth.jsx";
import Inquiries from "./pages/Inquiries.jsx";
import InquiryDetail from "./pages/InquiryDetail.jsx";
import RequireAuth from "./components/RequireAuth.jsx";
import CoachDashboard from "./pages/CoachDashboard.jsx";
import AdminCredentials from "./pages/AdminCredentials.jsx";

export default function App() {
  return (
    <div className="mx-auto min-h-dvh max-w-[430px] bg-lavender shadow-xl">
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/coaches" element={<Directory />} />
        <Route path="/coaches/:id" element={<CoachProfile />} />
        <Route path="/join" element={<JoinAsCoach />} />
        <Route path="/admin" element={<AdminApplications />} />
        <Route path="/about" element={<About />} />
        <Route path="/faq" element={<Faq />} />
        <Route path="/blog" element={<Blog />} />
        <Route path="/legal/:slug" element={<Legal />} />
        {/* Client account. Saved and Profile work signed out; inquiry history needs an account. */}
        <Route path="/saved" element={<Saved />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/login" element={<Auth mode="login" />} />
        <Route path="/signup" element={<Auth mode="signup" />} />
        <Route path="/inquiries" element={<RequireAuth><Inquiries /></RequireAuth>} />
        <Route path="/inquiries/:id" element={<RequireAuth><InquiryDetail /></RequireAuth>} />
        <Route path="/coach" element={<CoachDashboard />} />
        <Route path="/admin/credentials" element={<AdminCredentials />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}