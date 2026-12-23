import { useCallback, useState } from "react";
import { createPortal } from "react-dom";
import { Menu } from "lucide-react";
import SideMenu from "./SideMenu.jsx";

/** Hamburger button that opens the side menu. It keeps its own state, so any header can drop it in. */
export default function MenuButton() {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <button
        type="button"
        aria-label="Open menu"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="side-menu"
        onClick={() => setOpen(true)}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white shadow-sm active:scale-95"
      >
        <Menu size={20} aria-hidden="true" />
      </button>
      {/* Rendered on <body>: a blurred sticky header would otherwise trap the fixed menu inside itself. */}
      {createPortal(<SideMenu open={open} onClose={close} />, document.body)}
    </>
  );
}