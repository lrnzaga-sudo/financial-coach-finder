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
import RequireAdmin from "./components/RequireAdmin.jsx";
import AdminHome from "./pages/AdminHome.jsx";
import AdminActivity from "./pages/AdminActivity.jsx";
import AdminReports from "./pages/AdminReports.jsx";
import AdminReviews from "./pages/AdminReviews.jsx";
import AdminCoaches from "./pages/AdminCoaches.jsx";
import Bookings from "./pages/Bookings.jsx";
import ReminderCenter from "./components/booking/ReminderCenter.jsx";
import AdminOutbox from "./pages/AdminOutbox.jsx";
import Messages from "./pages/Messages.jsx";
import MessageThreadPage from "./pages/MessageThreadPage.jsx";
import Notifications from "./pages/Notifications.jsx";
import { ForgotPassword, ResetPassword } from "./pages/PasswordPages.jsx";
import VerifyEmail from "./pages/VerifyEmail.jsx";
import CoachOptions from "./pages/CoachOptions.jsx";
import AdminLogin from "./pages/AdminLogin.jsx";
import AdminBoundary from "./components/AdminBoundary.jsx";
import Search from "./pages/Search.jsx";

export default function App() {
  return (
    <div className="mx-auto min-h-dvh max-w-[430px] bg-lavender shadow-xl">
      <ReminderCenter />
      <AdminBoundary>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/coaches" element={<Directory />} />
          <Route path="/search" element={<Search />} />
          <Route path="/notifications" element={<RequireAuth><Notifications /></RequireAuth>} />
          <Route path="/coaches/:id" element={<CoachProfile />} />
          <Route path="/join" element={<JoinAsCoach />} />
          <Route path="/about" element={<About />} />
          <Route path="/faq" element={<Faq />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/legal/:slug" element={<Legal />} />
          {/* Client account. Saved and Profile work signed out; inquiry history needs an account. */}
          <Route path="/saved" element={<Saved />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/login" element={<Auth mode="login" />} />
          <Route path="/signup" element={<Auth mode="signup" />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/inquiries" element={<RequireAuth><Inquiries /></RequireAuth>} />
          <Route path="/inquiries/:id" element={<RequireAuth><InquiryDetail /></RequireAuth>} />
          <Route path="/coaches/:id/options" element={<CoachOptions />} />
          <Route path="/coach" element={<CoachDashboard />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin" element={<RequireAdmin><AdminHome /></RequireAdmin>} />
          <Route path="/admin/applications" element={<RequireAdmin><AdminApplications /></RequireAdmin>} />
          <Route path="/admin/credentials" element={<RequireAdmin><AdminCredentials /></RequireAdmin>} />
          <Route path="/admin/activity" element={<RequireAdmin><AdminActivity /></RequireAdmin>} />
          <Route path="/admin/reports" element={<RequireAdmin><AdminReports /></RequireAdmin>} />
          <Route path="/admin/reviews" element={<RequireAdmin><AdminReviews /></RequireAdmin>} />
          <Route path="/admin/coaches" element={<RequireAdmin><AdminCoaches /></RequireAdmin>} />
          <Route path="/bookings" element={<RequireAuth><Bookings /></RequireAuth>} />
          <Route path="/admin/outbox" element={<RequireAdmin><AdminOutbox /></RequireAdmin>} />
          <Route path="/messages" element={<RequireAuth><Messages /></RequireAuth>} />
          <Route path="/messages/:id" element={<RequireAuth><MessageThreadPage /></RequireAuth>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AdminBoundary>
    </div>
  );
}