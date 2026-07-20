import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import Header from "./shared/components/Header";
import Footer from "./shared/components/Footer";
import Sidebar from "./shared/components/Sidebar";
import GlobalLinkLoader from "./shared/components/GlobalLinkLoader";
import { AppRoutes } from "./app/routes/AppRoutes";
import { useAuthSession } from "./shared/hooks/useAuthSession";
import { isAuthPath, isOnboardingPath } from "./config/roles";
import { subscribeGlobalLoading } from "./shared/utils/globalLoader";

const SIDEBAR_COLLAPSED_KEY = "uniConnectSidebarCollapsed";

function App() {
  const location = useLocation();
  const { role } = useAuthSession();
  const [networkLoading, setNetworkLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === "1";
    } catch {
      return false;
    }
  });
  const onAuthPage = isAuthPath(location.pathname);
  const onOnboardingPage = isOnboardingPath(location.pathname);
  const showChrome = Boolean(role) && !onAuthPage && !onOnboardingPage;

  const handleSidebarCollapsedChange = (nextCollapsed) => {
    setSidebarCollapsed(nextCollapsed);
    try {
      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, nextCollapsed ? "1" : "0");
    } catch {
      // Local storage can be unavailable in private/restricted contexts.
    }
  };

  useEffect(() => {
    let started = false;
    const unsubscribe = subscribeGlobalLoading((isLoading) => {
      setNetworkLoading(isLoading);
      if (isLoading) {
        started = true;
      } else if (started) {
        // First batch of page-load requests finished after a refresh.
        setInitialLoading(false);
      }
    });
    // Fallback: clear the initial spinner even if this page fires no requests.
    const fallback = window.setTimeout(() => {
      if (!started) setInitialLoading(false);
    }, 1500);
    return () => {
      unsubscribe();
      window.clearTimeout(fallback);
    };
  }, []);

  const routesBlock = <AppRoutes />;

  if (!showChrome) {
    return (
      <div className="min-h-screen bg-page font-sans">
        <GlobalLinkLoader active={networkLoading || initialLoading} delayMs={initialLoading ? 0 : 700} label="Loading" />
        {!onAuthPage && !onOnboardingPage && <Header />}
        {routesBlock}
      </div>
    );
  }

  return (
    <div className="flex h-screen min-h-0 overflow-hidden bg-page font-sans">
      <GlobalLinkLoader active={networkLoading || initialLoading} delayMs={initialLoading ? 0 : 700} label="Loading" />
      <Sidebar collapsed={sidebarCollapsed} onCollapsedChange={handleSidebarCollapsedChange} />
      <main className={`flex min-h-0 flex-1 flex-col overflow-y-auto transition-[margin] duration-300 ease-out max-md:ml-0 ${sidebarCollapsed ? "ml-20" : "ml-64"}`}>
        <Header />
        <div className="flex flex-1 flex-col p-8 pb-6 w-full min-w-0 max-sm:p-4 max-sm:pb-4">
          {routesBlock}
          <Footer />
        </div>
      </main>
    </div>
  );
}

export default App;
