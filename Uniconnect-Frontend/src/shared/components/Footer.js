import { Link, useLocation } from "react-router-dom";
import { isAuthPath, isOnboardingPath } from "../../config/roles";

function Footer() {
  const location = useLocation();
  const isAuthPage = isAuthPath(location.pathname);
  const onOnboardingPage = isOnboardingPath(location.pathname);

  if (isAuthPage || onOnboardingPage) return null;

  return (
    <footer className="mt-auto shrink-0 pt-8 border-t border-slate-200 dark:border-slate-700 flex flex-col md:flex-row justify-between items-center gap-4 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest pb-8">
      <p className="m-0">&copy; 2026 UniConnect Internship Portal.</p>
      <div className="flex flex-wrap justify-center gap-x-8 gap-y-3">
        <Link to="/contact-support" className="hover:text-slate-600 dark:hover:text-slate-300 transition-colors no-underline">Contact Support</Link>
      </div>
    </footer>
  );
}

export default Footer;
