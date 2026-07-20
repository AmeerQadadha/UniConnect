import { Link2 } from "lucide-react";
import { useEffect, useState } from "react";

function GlobalLinkLoader({ active = true, label = "Loading", delayMs = 700 }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!active) {
      setVisible(false);
      return undefined;
    }
    const t = window.setTimeout(() => {
      setVisible(true);
    }, delayMs);
    return () => window.clearTimeout(t);
  }, [active, delayMs]);

  if (!visible) return null;

  return (
    <div className="fixed left-1/2 top-4 z-50 -translate-x-1/2 rounded-full border border-slate-200 bg-white/95 px-4 py-2 shadow-[0_12px_40px_rgba(15,23,42,0.16)] backdrop-blur dark:border-slate-700 dark:bg-slate-900/95">
      <Link2
        size={20}
        strokeWidth={2.4}
        className="animate-spin text-[#0f1449] dark:text-slate-100"
        aria-label={label}
      />
    </div>
  );
}

export default GlobalLinkLoader;
