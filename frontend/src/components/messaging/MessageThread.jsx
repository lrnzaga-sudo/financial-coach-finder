import { useEffect, useRef, useState } from "react";
import { Send, ShieldAlert } from "lucide-react";
import { MESSAGE_MAX } from "../../services/messagesService.js";
import { browserTimeZone, dateKeyInZone, formatLongDate, formatTime } from "../../lib/timezone.js";

/** viewer: "client" | "coach". Shows the thread, marks it read while open, and hosts the composer. */
export default function MessageThread({ conversation, messages, viewer, unread, onSend, onRead }) {
  const tz = browserTimeZone();
  const bottomRef = useRef(null);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const other = viewer === "client" ? conversation.coachName : conversation.clientName;

  useEffect(() => {
    if (unread > 0) onRead();
  }, [unread, onRead]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  const submit = async (e) => {
    e.preventDefault();
    if (sending || !text.trim()) return;
    setSending(true);
    try {
      await onSend(text);
      setText("");
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  let lastDay = null;

  return (
    <div className="flex flex-1 flex-col bg-white">
      <div role="log" aria-label={`Conversation with ${other}`} aria-live="polite" className="flex-1 space-y-3 px-5 py-4">
        <p className="flex items-start gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-xs text-amber-800">
          <ShieldAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
          Never share passwords, PINs, or full card or bank account numbers in chat.
        </p>

        {messages.length === 0 && (
          <p className="py-8 text-center text-sm text-slate-500">Say hello to {other}. They'll be notified.</p>
        )}

        {messages.map((m) => {
          const ms = Date.parse(m.createdAt);
          const day = dateKeyInZone(ms, tz);
          const showDay = day !== lastDay;
          lastDay = day;
          const mine = m.senderRole === viewer;

          return (
            <div key={m.id}>
              {showDay && <p className="my-2 text-center text-xs text-slate-400">{formatLongDate(ms, tz)}</p>}
              <div className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
                <div
                  className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-sm ${
                    mine ? "rounded-tr-md bg-brand text-white" : "rounded-tl-md bg-lavender text-slate-900"
                  }`}
                >
                  {m.text}
                </div>
                <span className="mt-1 text-xs text-slate-400">{formatTime(ms, tz)}</span>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={submit}
        noValidate
        className="sticky bottom-0 border-t border-slate-100 bg-white px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+12px)]"
      >
        <label htmlFor="msg-input" className="sr-only">
          Message
        </label>
        <div className="flex items-end gap-2">
          <textarea
            id="msg-input"
            rows={2}
            value={text}
            maxLength={MESSAGE_MAX}
            onChange={(e) => {
              setText(e.target.value);
              setError("");
            }}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") submit(e);
            }}
            placeholder="Write a message..."
            className="max-h-32 min-h-[48px] flex-1 resize-none rounded-2xl border border-transparent bg-lavender px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/30"
          />
          <button
            type="submit"
            disabled={sending || !text.trim()}
            aria-label="Send message"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand text-white shadow-lg shadow-brand/30 transition active:scale-95 disabled:opacity-50"
          >
            <Send size={20} aria-hidden="true" />
          </button>
        </div>
        {error && (
          <p role="alert" className="mt-2 text-xs text-rose-500">
            {error}
          </p>
        )}
        {text.length > MESSAGE_MAX - 200 && (
          <p className="mt-1 text-xs text-slate-400">{MESSAGE_MAX - text.length} characters left</p>
        )}
      </form>
    </div>
  );
}