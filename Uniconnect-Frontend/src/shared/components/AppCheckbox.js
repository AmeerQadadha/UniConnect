import { Check } from "lucide-react";

function AppCheckbox({ className = "", checked, disabled, ...props }) {
  return (
    <span className={`inline-grid h-5 w-5 shrink-0 place-items-center ${className}`}>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        className="peer sr-only"
        {...props}
      />
      <span className="grid h-5 w-5 place-items-center rounded-md border border-slate-300 bg-white text-transparent transition-all peer-checked:border-[#2563eb] peer-checked:bg-[#2563eb] peer-checked:text-white peer-focus-visible:ring-4 peer-focus-visible:ring-blue-500/20 peer-disabled:cursor-not-allowed peer-disabled:opacity-60 dark:border-[#334155] dark:bg-[#0f172a] dark:peer-checked:border-[#3b82f6] dark:peer-checked:bg-[#2563eb]">
        <Check size={14} strokeWidth={3} className="text-current" aria-hidden />
      </span>
    </span>
  );
}

export default AppCheckbox;
