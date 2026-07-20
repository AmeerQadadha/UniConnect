import { ArrowLeft } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { MotionLink } from "../motion";
import { PageHeader } from "./LedgerUI";

function PageShell({ icon, title, subtitle, backTo, backLabel, action, dateTimeExtra, children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const shouldShowBack = Boolean(backTo);
  const handleBackClick = (event) => {
    event.preventDefault();
    if (window.history.length > 1) {
      navigate(-1);
      return;
    }
    if (backTo) {
      navigate(backTo);
    }
  };
  const studentLedgerRoute =
    location.pathname.startsWith("/student") ||
    location.pathname.startsWith("/internships") ||
    location.pathname.startsWith("/uni-coordinator") ||
    location.pathname === "/dashboard/uni-coordinator" ||
    location.pathname === "/dashboard/company" ||
    (location.pathname.startsWith("/company") && !location.pathname.startsWith("/company/profile")) ||
    location.pathname === "/dashboard/intern-coordinator" ||
    (location.pathname.startsWith("/intern-coordinator") && !location.pathname.startsWith("/intern-coordinator/profile"));

  const maxWidthClass = studentLedgerRoute ? "max-w-[1080px]" : "max-w-5xl";

  return (
    <section className={`mx-auto w-full ${maxWidthClass} space-y-10 text-slate-950 dark:text-slate-50`}>
      {shouldShowBack && (
        <MotionLink
          to={backTo || "/"}
          variant="back"
          className="inline-flex w-fit items-center gap-2 text-sm font-semibold text-slate-500 no-underline transition-colors hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
          onClick={handleBackClick}
        >
          <ArrowLeft size={16} strokeWidth={2} />
          {backLabel || "Back"}
        </MotionLink>
      )}
      <PageHeader title={title} icon={icon} subtitle={subtitle} action={action} dateTimeExtra={dateTimeExtra} />
      {children}
    </section>
  );
}

export default PageShell;
