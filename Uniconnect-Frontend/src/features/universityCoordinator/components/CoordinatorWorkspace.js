export function WorkspacePanel({ children, className = "", id }) {
  return (
    <section
      id={id}
      className={`rounded-3xl border border-slate-200 bg-white/80 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/40 sm:p-6 ${className}`}
    >
      {children}
    </section>
  );
}

export function WorkspacePanelHeader({ eyebrow = "Workspace", title, description, descriptionSingleLine = false }) {
  return (
    <div className="border-b border-slate-200 pb-5 dark:border-slate-800">
      <p className="m-0 text-[11px] font-bold uppercase tracking-[0.16em] text-blue-600 dark:text-blue-400">
        {eyebrow}
      </p>
      <h2 className="m-0 mt-2 text-2xl font-bold tracking-tight text-slate-950 dark:text-slate-50 sm:text-[1.75rem]">
        {title}
      </h2>
      {description ? (
        <p
          className={`m-0 mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400 ${
            descriptionSingleLine ? "whitespace-nowrap" : "max-w-2xl"
          }`}
        >
          {description}
        </p>
      ) : null}
    </div>
  );
}

export function WorkspaceFilterSelect({ label, value, onChange, options, id, className = "" }) {
  const selectId = id || `workspace-filter-${String(label || "filter").toLowerCase().replace(/\s+/g, "-")}`;

  return (
    <label
      htmlFor={selectId}
      className={`flex flex-wrap items-center gap-3 text-sm font-semibold text-slate-700 dark:text-slate-200 ${className}`}
    >
      {label}
      <select
        id={selectId}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="ui-select min-w-[180px]"
        aria-label={label}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function WorkspaceListHeader({ label, count }) {
  return (
    <div className="mt-5 flex items-center justify-between gap-3">
      <p className="m-0 text-sm font-bold uppercase tracking-[0.12em] text-slate-700 dark:text-slate-200">
        {label}
      </p>
      {count != null ? (
        <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200">
          {count} result{count === 1 ? "" : "s"}
        </span>
      ) : null}
    </div>
  );
}

export function WorkspaceRecordCard({ children, className = "" }) {
  return (
    <article
      className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/60 sm:p-5 ${className}`}
    >
      {children}
    </article>
  );
}

export function WorkspaceRecordKicker({ children }) {
  return (
    <p className="m-0 text-[11px] font-bold uppercase tracking-[0.14em] text-blue-600 dark:text-blue-400">
      {children}
    </p>
  );
}

export function WorkspaceRecordTitle({ children, as: Tag = "h3", className = "" }) {
  return (
    <Tag className={`m-0 mt-2 text-lg font-bold tracking-tight text-slate-950 dark:text-slate-50 ${className}`}>
      {children}
    </Tag>
  );
}

export function WorkspaceRecordSubtitle({ children, className = "" }) {
  return (
    <p className={`m-0 mt-1 text-sm font-semibold text-slate-600 dark:text-slate-300 ${className}`}>
      {children}
    </p>
  );
}

export function WorkspaceRecordMeta({ children, className = "" }) {
  return (
    <p className={`m-0 mt-1 text-sm text-slate-500 dark:text-slate-400 ${className}`}>
      {children}
    </p>
  );
}
