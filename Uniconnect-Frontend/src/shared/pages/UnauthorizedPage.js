import { Link } from "react-router-dom";
import { ShieldX, Home } from "lucide-react";

function UnauthorizedPage() {
  return (
    <section className="flex items-center justify-center py-20">
      <div className="text-center bg-white dark:bg-slate-800 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700 p-12 max-w-md w-full">
        <ShieldX size={56} strokeWidth={1.75} className="text-red-600 dark:text-red-400 mx-auto mb-2" />
        <h1 className="text-5xl font-bold text-red-600 dark:text-red-400 my-2">403</h1>
        <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-200 mb-1">Access Denied</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
          You don't have permission to view this page.
        </p>
        <Link
          className="inline-flex items-center gap-2 bg-brand hover:bg-brand-hover text-white font-semibold py-3 px-6 rounded-xl transition-colors text-sm no-underline"
          to="/"
        >
          <Home size={20} strokeWidth={2} />
          Back to Home
        </Link>
      </div>
    </section>
  );
}

export default UnauthorizedPage;
