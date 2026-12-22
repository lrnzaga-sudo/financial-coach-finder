import { Link } from "react-router-dom";
import { initials } from "../../lib/format.js";
import { timeAgo } from "../../lib/timeAgo.js";

function Avatar({ name, photo }) {
  return photo ? (
    <img src={photo} alt="" className="h-12 w-12 shrink-0 rounded-2xl bg-slate-200 object-cover" />
  ) : (
    <span
      aria-hidden="true"
      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-lavender text-sm font-semibold text-brand"
    >
      {initials(name)}
    </span>
  );
}

/** Pass `hrefFor` to render links, or `onOpen` to render buttons. */
export default function ConversationList({ conversations, viewer, hrefFor, onOpen }) {
  const cls =
    "flex w-full items-center gap-3 rounded-3xl bg-white p-4 text-left shadow-sm transition active:scale-[0.99]";

  return (
    <ul className="space-y-3">
      {conversations.map((c) => {
        const name = viewer === "client" ? c.coachName : c.clientName;
        const photo = viewer === "client" ? c.coachPhoto : null;
        const body = (
          <>
            <Avatar name={name} photo={photo} />
            <span className="min-w-0 flex-1">
              <span className="flex items-center justify-between gap-2">
                <span className={`truncate text-slate-900 ${c.unread ? "font-bold" : "font-semibold"}`}>{name}</span>
                <span className="shrink-0 text-xs text-slate-400">{timeAgo(c.lastMessageAt)}</span>
              </span>
              <span
                className={`mt-0.5 flex items-center gap-2 text-sm ${
                  c.unread ? "font-medium text-slate-900" : "text-slate-500"
                }`}
              >
                <span className="min-w-0 flex-1 truncate">
                  {c.lastSender === viewer ? "You: " : ""}
                  {c.lastPreview}
                </span>
                {c.unread > 0 && (
                  <span
                    aria-label={`${c.unread} unread`}
                    className="flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[11px] font-bold text-white"
                  >
                    {c.unread}
                  </span>
                )}
              </span>
            </span>
          </>
        );

        return (
          <li key={c.id}>
            {hrefFor ? (
              <Link to={hrefFor(c)} className={cls}>
                {body}
              </Link>
            ) : (
              <button type="button" onClick={() => onOpen(c.id)} className={cls}>
                {body}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}