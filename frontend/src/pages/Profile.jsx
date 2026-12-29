import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Bell, Bookmark, CalendarDays, Camera, ChevronDown, FileText, HelpCircle,
  Image as ImageIcon, Info, KeyRound, LifeBuoy, LogOut, Mail, MessageSquare,
  Pencil, Settings, ShieldCheck, UserRound, UserRoundPen,
} from "lucide-react";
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

const cardClass = "rounded-2xl border border-slate-200 bg-white px-4";
const rowClass = "flex min-h-[48px] w-full items-center gap-3 text-left text-sm text-slate-700 active:opacity-60";

function Section({ icon: Icon, title, children }) {
  return (
    <section className={`${cardClass} pb-2`}>
      <h2 className="flex items-center gap-2.5 border-b border-slate-100 py-4 font-semibold text-slate-900">
        <Icon size={19} aria-hidden="true" />
        {title}
      </h2>
      <div className="pt-1">{children}</div>
    </section>
  );
}

function Row({ to, label, detail, icon: Icon }) {
  return (
    <Link to={to} className={rowClass}>
      <Icon size={18} aria-hidden="true" className="shrink-0 text-slate-500" />
      <span className="min-w-0 flex-1">{label}</span>
      {detail && <span className="text-xs text-slate-400">{detail}</span>}
    </Link>
  );
}

function SupportSection() {
  return (
    <Section icon={LifeBuoy} title="Support">
      <Row to="/faq" label="Help and FAQs" icon={HelpCircle} />
      <Row to="/about" label="About us" icon={Info} />
      <Row to="/legal/privacy" label="Privacy policy" icon={ShieldCheck} />
      <Row to="/legal/terms" label="Terms of service" icon={FileText} />
    </Section>
  );
}

/** Edit name and email. */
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
  const emailChanged = form.email.trim().toLowerCase() !== user.email.toLowerCase();

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4 pb-4 pt-2">
      <TextField id="profile-name" label="Your name" autoComplete="name" value={form.name} onChange={update("name")} error={errors.name} />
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
      {apiEnabled && user.hasPassword && emailChanged && (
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
      {apiEnabled && !user.hasPassword && emailChanged && (
        <div className="space-y-2">
          <p className="text-sm text-slate-500">
            {form.googleCredential ? "Confirmed. You can save now." : "Confirm with Google to change your email."}
          </p>
          <GoogleButton onCredential={(googleCredential) => setForm((f) => ({ ...f, googleCredential }))} />
          {errors.googleCredential && <p role="alert" className="text-sm text-rose-600">{errors.googleCredential}</p>}
        </div>
      )}
      {formError && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-600">{formError}</p>}
      {saved && <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">Profile updated.</p>}
      <button
        type="submit"
        disabled={saving || unchanged}
        className="flex h-12 w-full items-center justify-center rounded-full bg-brand font-semibold text-white active:scale-95 disabled:opacity-60"
      >
        {saving ? "Saving..." : "Save changes"}
      </button>
    </form>
  );
}

/** Shrinks a photo to at most 1024px and saves it as JPEG. */
async function resizePhoto(file) {
  const image = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, 1024 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff"; // transparent areas would otherwise turn black
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error())), "image/jpeg", 0.85)
  );
  return new File([blob], "avatar.jpg", { type: "image/jpeg" });
}

const optionClass = "flex min-h-[52px] w-full items-center gap-3 rounded-xl px-3 text-left font-medium text-slate-800 active:bg-slate-100";

function AvatarPicker({ user }) {
  const { updateAvatar } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const dialog = useRef(null);
  const camera = useRef(null);
  const library = useRef(null);

  const save = async (file) => {
    setError("");
    setBusy(true);
    try {
      let photo = null;
      if (file) {
        photo = await resizePhoto(file).catch(() => {
          throw new Error("We couldn't read that image. Try a JPG or PNG.");
        });
      }
      await updateAvatar(photo);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const pick = (input) => {
    dialog.current.close();
    input.current.click();
  };

  const onFile = (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (file) save(file);
  };

  const picture = user.avatarUrl ? (
    <img src={user.avatarUrl} alt="" className="h-16 w-16 rounded-full object-cover" />
  ) : (
    <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand text-lg font-semibold text-white">
      {initials(user.name)}
    </span>
  );

  if (!apiEnabled) return <div className="shrink-0">{picture}</div>;

  return (
    <div className="flex shrink-0 flex-col items-center gap-1">
      <button
        type="button"
        onClick={() => dialog.current.showModal()}
        disabled={busy}
        aria-label="Change profile picture"
        aria-haspopup="dialog"
        className="relative rounded-full disabled:opacity-50"
      >
        {picture}
        <span className="absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700">
          <Pencil size={12} aria-hidden="true" />
        </span>
      </button>
      {error && <p role="alert" className="max-w-[8rem] text-center text-xs text-rose-600">{error}</p>}

      <input ref={camera} type="file" accept="image/*" capture="user" onChange={onFile} className="hidden" />
      <input ref={library} type="file" accept="image/jpeg,image/png,image/webp" onChange={onFile} className="hidden" />

      <dialog
        ref={dialog}
        aria-label="Profile picture"
        onClick={(e) => e.target === e.currentTarget && dialog.current.close()}
        className="mx-auto mb-0 mt-auto w-full max-w-md rounded-t-3xl bg-white p-0 backdrop:bg-slate-900/50"
      >
        <div className="space-y-1 p-4 pb-[calc(env(safe-area-inset-bottom)+16px)]">
          <h2 className="px-3 pb-2 font-semibold text-slate-900">Profile picture</h2>
          <button type="button" onClick={() => pick(camera)} className={optionClass}>
            <Camera size={20} aria-hidden="true" /> Take Photo
          </button>
          <button type="button" onClick={() => pick(library)} className={optionClass}>
            <ImageIcon size={20} aria-hidden="true" /> Choose from Library
          </button>
          {user.avatarUrl && (
            <button type="button" onClick={() => { dialog.current.close(); save(null); }} className={`${optionClass} !text-rose-600`}>
              Remove photo
            </button>
          )}
          <button type="button" onClick={() => dialog.current.close()} className="h-12 w-full rounded-full border border-slate-300 font-semibold text-slate-700">
            Cancel
          </button>
        </div>
      </dialog>
    </div>
  );
}

export default function Profile() {
  const navigate = useNavigate();
  const { user, isAuthenticated, logOut, deleteAccount } = useAuth();
  const { count: savedCount } = useFavorites();
  const { items: inquiries } = useInquiries();
  const [editing, setEditing] = useState(false);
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
          <section className={`${cardClass} py-6 text-center`}>
            <h2 className="text-xl font-semibold text-slate-900">Your account</h2>
            <p className="mt-2 text-sm text-slate-500">Create an account to keep your saved coaches and track every message you send.</p>
            <Link to={signupPath("/profile")} className="mt-5 flex h-12 w-full items-center justify-center rounded-full bg-brand font-semibold text-white active:scale-95">
              Create account
            </Link>
            <Link to={loginPath("/profile")} className="mt-3 flex h-12 w-full items-center justify-center rounded-full border border-brand font-semibold text-brand active:scale-95">
              Log in
            </Link>
          </section>
          <div className={`${cardClass} py-1`}>
            <Row to="/saved" label="Saved coaches" icon={Bookmark} detail={savedCount ? `${savedCount} on this device` : null} />
          </div>
          <SupportSection />
        </main>
        <BottomTabBar />
      </div>
    );
  }

  return (
    <div className="min-h-dvh pb-32">
      <PageHeader title="Profile" showBack={false} showMenu />

      <main className="space-y-4 px-5 pt-2">
        <div className="flex items-center gap-4 px-2 py-2">
          <AvatarPicker user={user} />
          <div className="min-w-0">
            <h2 className="truncate font-semibold text-slate-900">{user.name}</h2>
            <p className="truncate text-sm text-slate-500">{user.email}</p>
            {user.createdAt && <p className="text-xs text-slate-400">Member since {formatMonthYear(user.createdAt)}</p>}
          </div>
        </div>

        <Section icon={UserRound} title="Account">
          <button type="button" onClick={() => setEditing((v) => !v)} aria-expanded={editing} className={rowClass}>
            <UserRoundPen size={18} aria-hidden="true" className="shrink-0 text-slate-500" />
            <span className="flex-1">Edit profile</span>
            {editing && <ChevronDown size={18} aria-hidden="true" />}
          </button>
          {editing && <ProfileForm key={user.id} user={user} />}
          {apiEnabled && <Row to="/forgot-password" label={user.hasPassword ? "Change password" : "Set a password"} icon={KeyRound} />}
          <Row to="/bookings" label="My bookings" icon={CalendarDays} />
          <Row to="/messages" label="Messages" icon={MessageSquare} />
          <Row to="/inquiries" label="My inquiries" detail={inquiries.length ? `${inquiries.length} sent` : null} icon={Mail} />
          <Row to="/saved" label="Saved coaches" detail={savedCount ? `${savedCount} saved` : null} icon={Bookmark} />
        </Section>

        <Section icon={Settings} title="Settings">
          <Row to="/notifications" label="Notifications" icon={Bell} />
        </Section>

        <SupportSection />

        <div className={cardClass}>
          <button
            type="button"
            onClick={() => {
              logOut();
              navigate("/", { replace: true });
            }}
            className="flex min-h-[56px] w-full items-center gap-2.5 font-semibold text-rose-600 active:opacity-60"
          >
            <LogOut size={19} aria-hidden="true" />
            Log out
          </button>
        </div>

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
          <button type="button" onClick={() => setConfirmDelete(true)} className="min-h-[48px] w-full text-sm font-semibold text-rose-500">
            Delete account
          </button>
        )}
      </main>

      <BottomTabBar />
    </div>
  );
}