import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bookmark, ChevronRight, LogOut, MessageSquareText, CalendarDays } from "lucide-react";
import { useAuth } from "../hooks/useAuth.js";
import { useFavorites } from "../hooks/useFavorites.js";
import { useInquiries } from "../hooks/useInquiries.js";
import { formatMonthYear, initials } from "../lib/format.js";
import { loginPath, signupPath } from "../lib/nav.js";
import { apiEnabled } from "../services/apiClient.js";
import { validateName, validateEmail } from "../lib/validation.js";
import PageHeader from "../components/PageHeader.jsx";
import TextField from "../components/TextField.jsx";
import ConfirmPanel from "../components/ConfirmPanel.jsx";
import BottomTabBar from "../components/BottomTabBar.jsx";
import GoogleButton from "../components/GoogleButton.jsx";

function NavRow({ to, icon: Icon, title, detail }) {
  return (
    <Link
      to={to}
      className="flex min-h-[56px] items-center gap-3 rounded-2xl bg-white p-4 shadow-sm transition active:scale-[0.98]"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand">
        <Icon size={20} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-slate-900">{title}</span>
        <span className="block text-sm text-slate-500">{detail}</span>
      </span>
      <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-slate-400" />
    </Link>
  );
}

/** Edit name and email. Remounted (key) when the signed-in user changes. */
function ProfileForm({ user }) {
  const { updateProfile } = useAuth();
  const [form, setForm] = useState({ name: user.name, email: user.email, currentPassword: "", googleCredential: "" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const update = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setSaved(false);
    if (errors[field]) setErrors((err) => ({ ...err, [field]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    const found = {};
    const nameError = validateName(form.name);
    if (nameError) found.name = nameError;
    const emailError = validateEmail(form.email);
    if (emailError) found.email = emailError;
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      await updateProfile(form);
      setSaved(true);
    } catch (err) {
      if (err.field) setErrors((prev) => ({ ...prev, [err.field]: err.message }));
      else setFormError(err.message || "We couldn't save your changes. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const unchanged = form.name.trim() === user.name && form.email.trim().toLowerCase() === user.email;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4 rounded-2xl bg-white p-5 shadow-sm">
      <h2 className="font-semibold text-slate-900">Account details</h2>
      <TextField
        id="profile-name"
        label="Your name"
        autoComplete="name"
        value={form.name}
        onChange={update("name")}
        error={errors.name}
      />
      <TextField
        id="profile-email"
        label="Email"
        type="email"
        inputMode="email"
        autoComplete="email"
        value={form.email}
        onChange={update("email")}
        error={errors.email}
        help="Coach replies are sent to the email you use on each inquiry."
      />
      {apiEnabled && user.hasPassword && form.email.trim().toLowerCase() !== user.email.toLowerCase() && (
        <TextField
          id="profile-current-password"
          label="Current password"
          type="password"
          autoComplete="current-password"
          value={form.currentPassword}
          onChange={update("currentPassword")}
          error={errors.currentPassword}
          help="Needed to change your email."
        />
      )}

      {apiEnabled && !user.hasPassword && form.email.trim().toLowerCase() !== user.email.toLowerCase() && (
        <div className="space-y-2">
          <p className="text-sm text-slate-500">
            {form.googleCredential ? "Confirmed. You can save now." : "Confirm with Google to change your email."}
          </p>
          <GoogleButton onCredential={(googleCredential) => setForm((f) => ({ ...f, googleCredential }))} />
          {errors.googleCredential && <p role="alert" className="text-sm text-rose-600">{errors.googleCredential}</p>}
        </div>
      )}

      {formError && (
        <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-600">
          {formError}
        </p>
      )}
      {saved && (
        <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          Profile updated.
        </p>
      )}

      <button
        type="submit"
        disabled={saving || unchanged}
        className="flex h-12 w-full items-center justify-center rounded-full bg-brand font-semibold text-white shadow-lg shadow-brand/30 transition active:scale-95 disabled:opacity-60"
      >
        {saving ? "Saving..." : "Save changes"}
      </button>
    </form>
  );
}

export default function Profile() {
  const navigate = useNavigate();
  const { user, isAuthenticated, logOut, deleteAccount } = useAuth();
  const { count: savedCount } = useFavorites();
  const { items: inquiries } = useInquiries();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deleteCredential, setDeleteCredential] = useState("");

  const handleDelete = async () => {
    if (apiEnabled && (user.hasPassword ? !deletePassword : !deleteCredential)) {
      setDeleteError(user.hasPassword ? "Enter your password to delete your account." : "Confirm with Google first.");
      return;
    }
    setDeleting(true);
    setDeleteError("");
    try {
      await deleteAccount(deletePassword, deleteCredential);
      navigate("/", { replace: true });
    } catch (err) {
      setDeleting(false);
      setDeleteError(err.message || "We couldn't delete your account. Please try again.");
    }
  };

  // Signed out: invite the visitor to sign in.
  if (!isAuthenticated) {
    return (
      <div className="min-h-dvh pb-32">
        <PageHeader title="Profile" showBack={false} showMenu />
        <main className="space-y-4 px-5 pt-2">
          <section className="rounded-3xl bg-white p-6 text-center shadow-sm">
            <h2 className="text-xl font-semibold text-slate-900">Your account</h2>
            <p className="mt-2 text-sm text-slate-500">
              Create an account to keep your saved coaches and track every message you send.
            </p>
            <Link
              to={signupPath("/profile")}
              className="mt-5 flex h-12 w-full items-center justify-center rounded-full bg-brand font-semibold text-white shadow-lg shadow-brand/30 active:scale-95"
            >
              Create account
            </Link>
            <Link
              to={loginPath("/profile")}
              className="mt-3 flex h-12 w-full items-center justify-center rounded-full border border-brand font-semibold text-brand active:scale-95"
            >
              Log in
            </Link>
          </section>
          <NavRow
            to="/saved"
            icon={Bookmark}
            title="Saved coaches"
            detail={savedCount ? `${savedCount} saved on this device` : "Nothing saved yet"}
          />
        </main>
        <BottomTabBar />
      </div>
    );
  }

  const replied = inquiries.filter((i) => i.status === "replied").length;
  const inquiryDetail = inquiries.length
    ? `${inquiries.length} sent${replied ? `, ${replied} replied` : ""}`
    : "No messages yet";

  return (
    <div className="min-h-dvh pb-32">
      <PageHeader title="Profile" showBack={false} showMenu />

      <main className="space-y-4 px-5 pt-2">
        <section className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-sm">
          <span
            aria-hidden="true"
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand text-lg font-semibold text-white"
          >
            {initials(user.name)}
          </span>
          <div className="min-w-0">
            <h2 className="truncate font-semibold text-slate-900">{user.name}</h2>
            <p className="truncate text-sm text-slate-500">{user.email}</p>
            {user.createdAt && (
              <p className="text-xs text-slate-400">Member since {formatMonthYear(user.createdAt)}</p>
            )}
          </div>
        </section>

        <NavRow
          to="/saved"
          icon={Bookmark}
          title="Saved coaches"
          detail={savedCount ? `${savedCount} saved` : "Nothing saved yet"}
        />
        <NavRow to="/inquiries" icon={MessageSquareText} title="My inquiries" detail={inquiryDetail} />
        <NavRow to="/bookings" icon={CalendarDays} title="My bookings" detail="Upcoming and past sessions" />

        <ProfileForm key={user.id} user={user} />

        <button
          type="button"
          onClick={() => {
            logOut();
            navigate("/", { replace: true });
          }}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-full border border-slate-300 bg-white font-semibold text-slate-700 active:scale-95"
        >
          <LogOut size={18} aria-hidden="true" />
          Log out
        </button>

        {confirmDelete ? (
          <>
            {apiEnabled && !user.hasPassword && (
              <div className="space-y-2">
                <p className="text-sm text-slate-500">
                  {deleteCredential ? "Confirmed. You can delete now." : "Confirm with Google to delete your account."}
                </p>
                <GoogleButton onCredential={(c) => { setDeleteCredential(c); setDeleteError(""); }} />
                {deleteError && <p role="alert" className="text-sm text-rose-600">{deleteError}</p>}
              </div>
            )}
            {apiEnabled && user.hasPassword && (
              <TextField
                id="delete-password"
                label="Confirm with your password"
                type="password"
                autoComplete="current-password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                error={deleteError}
              />
            )}
            <ConfirmPanel
            title="Delete your account?"
            message="Your saved coaches and inquiry history are permanently removed from this account."
            confirmLabel="Delete account"
            busy={deleting}
            onConfirm={handleDelete}
            onCancel={() => setConfirmDelete(false)}
          />
          </>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="flex h-12 w-full items-center justify-center rounded-full text-sm font-semibold text-rose-500 active:scale-95"
          >
            Delete account
          </button>
        )}
      </main>

      <BottomTabBar />
    </div>
  );
}