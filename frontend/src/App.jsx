import { Routes, Route, Navigate } from "react-router-dom";
import Landing from "./pages/Landing.jsx";
import Directory from "./pages/Directory.jsx";
import CoachProfilePlaceholder from "./pages/CoachProfilePlaceholder.jsx";
import BottomTabBar from "./components/BottomTabBar.jsx";

/* Saved and Profile tabs are outside this two-feature scope,
   so they show a simple "coming soon" screen. */
function ComingSoon({ title }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 pb-32 text-center">
      <h1 className="text-2xl font-semibold text-slate-900">{title}</h1>
      <p className="mt-2 text-slate-500">This section is coming soon.</p>
      <BottomTabBar />
    </main>
  );
}

export default function App() {
  return (
    // Centered phone-width frame; on wider screens it sits on a neutral background.
    <div className="mx-auto min-h-dvh max-w-[430px] bg-lavender shadow-xl">
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/coaches" element={<Directory />} />
        <Route path="/coaches/:id" element={<CoachProfilePlaceholder />} />
        <Route path="/saved" element={<ComingSoon title="Saved coaches" />} />
        <Route path="/profile" element={<ComingSoon title="Your profile" />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}