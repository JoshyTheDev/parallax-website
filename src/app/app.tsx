import { useEffect } from "react";
import { HomeRoute } from "./routes/home";
import { InstallationRoute } from "./routes/installation";
import { PrivacyRoute } from "./routes/privacy";
import { DataRoute } from "./routes/data";
import { AccessibilityRoute } from "./routes/accessibility";
import { NotFoundRoute } from "./routes/not-found";
import { ToastProvider } from "@/components/toast/toast-provider";

export function App() {
  useEffect(() => {
    document.documentElement.dataset.appMounted = "true";
    return () => {
      delete document.documentElement.dataset.appMounted;
    };
  }, []);

  const page = document.documentElement.dataset.page;
  const Route =
    page === "install"
      ? InstallationRoute
      : page === "privacy"
        ? PrivacyRoute
        : page === "data"
          ? DataRoute
          : page === "accessibility"
            ? AccessibilityRoute
            : page === "not-found"
              ? NotFoundRoute
              : HomeRoute;

  return (
    <ToastProvider>
      <Route />
    </ToastProvider>
  );
}
