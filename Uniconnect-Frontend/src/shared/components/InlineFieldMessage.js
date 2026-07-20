/**
 * Field- or action-adjacent feedback. Use directly under inputs or beside action buttons —
 * not at the top/bottom of full pages.
 *
 * @param {{ message?: string|null, type?: "error"|"success", id?: string, className?: string, size?: "sm"|"md" }} props
 */
export function InlineFieldMessage({ message, type = "error", id, className = "", size = "md" }) {
  if (!message) return null;
  const isError = type === "error";
  const sizeClass = size === "sm" ? "text-xs" : "text-sm";
  return (
    <p
      id={id}
      className={`m-0 mt-1.5 font-medium ${sizeClass} ${
        isError ? "text-red-600 dark:text-red-400" : "text-emerald-600 dark:text-emerald-400"
      } ${className}`}
      role={isError ? "alert" : "status"}
    >
      {message}
    </p>
  );
}

/**
 * Action row with optional inline feedback left of buttons.
 */
export function ActionFeedbackRow({ message, type = "error", children, className = "" }) {
  return (
    <div className={`flex flex-wrap items-center justify-end gap-x-3 gap-y-2 ${className}`}>
      <InlineFieldMessage message={message} type={type} className="mr-auto mt-0" />
      {children}
    </div>
  );
}
