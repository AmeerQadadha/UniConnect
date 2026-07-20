import { Link } from "react-router-dom";
import { FileQuestion, Home } from "lucide-react";

function ErrorPage() {
  return (
    <section className="flex items-center justify-center py-20">
      <div className="text-center bg-white dark:bg-slate-800 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700 p-12 max-w-md w-full">
        <FileQuestion size={56} strokeWidth={1.75} className="text-brand-text dark:text-accent mx-auto mb-2" />
        <h1 className="text-6xl font-bold text-brand-text dark:text-slate-100 my-2">404</h1>
        <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-200 mb-1">Page Not Found</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
          The page you are looking for does not exist or has been moved.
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

export default ErrorPage;
