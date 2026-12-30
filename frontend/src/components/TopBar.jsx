import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import { Menu, Search } from "lucide-react";
import SideMenu from "./SideMenu.jsx";

const FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif';

export default function TopBar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  return (
    <>
      <header
        style={{ fontFamily: FONT }}
        className="sticky top-0 z-20 border-b border-slate-200 bg-lavender/95 px-5 pb-1 pt-[calc(env(safe-area-inset-top)+4px)] backdrop-blur"
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Open menu"
            aria-haspopup="dialog"
            aria-expanded={menuOpen}
            aria-controls="side-menu"
            onClick={() => setMenuOpen(true)}
            className="-ml-2 flex h-11 w-9 items-center justify-center rounded-full active:scale-95"
          >
            <Menu size={20} aria-hidden="true" />
          </button>
          <Link to="/search" aria-label="Search coaches" className="-ml-2 flex h-11 w-9 items-center justify-center rounded-full active:scale-95">
            <Search size={20} aria-hidden="true" />
          </Link>
          <Link to="/join" className="ml-auto inline-flex h-9 items-center rounded-full border border-brand-deep/30 px-3 text-xs font-semibold text-brand-deep active:scale-95">
            For Coaches
          </Link>
        </div>
      </header>

      <SideMenu open={menuOpen} onClose={closeMenu} side="left" />
    </>
  );
}