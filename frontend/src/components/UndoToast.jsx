/** Bottom snackbar with an Undo action. Sits above the tab bar. */
export default function UndoToast({ message, onUndo }) {
  return (
    <div
      role="status"
      className="fixed bottom-24 left-1/2 z-40 flex w-[calc(100%-40px)] max-w-[390px] -translate-x-1/2 items-center justify-between gap-3 rounded-2xl bg-slate-900 px-4 py-2 text-sm text-white shadow-lg"
    >
      <span className="min-w-0 truncate">{message}</span>
      <button
        type="button"
        onClick={onUndo}
        className="min-h-[44px] shrink-0 px-2 font-semibold text-violet-200 active:scale-95"
      >
        Undo
      </button>
    </div>
  );
}
