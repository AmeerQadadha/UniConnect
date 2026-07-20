import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { DarkModeProvider } from "./shared/Context";
import "./styles/global.css";
import App from "./App";

(function syncThemeFromStorage() {
  let theme = "light";
  try {
    const stored = localStorage.getItem("uniConnectTheme");
    if (stored === "dark" || stored === "navy") theme = "dark";
    else if (stored === "light" || stored === "white") theme = "light";
    else if (window.matchMedia?.("(prefers-color-scheme: dark)").matches) theme = "dark";
    localStorage.setItem("uniConnectTheme", theme);
    localStorage.setItem("uniConnectAccent", "blue");
  } catch {
    /* ignore */
  }
  document.documentElement.setAttribute("data-theme", theme);
  document.documentElement.setAttribute("data-accent", "blue");
  document.documentElement.classList.toggle("dark", theme === "dark");
})();

const root = ReactDOM.createRoot(document.getElementById("root"));

root.render(
  <React.StrictMode>
    <BrowserRouter>
      <DarkModeProvider>
        <App />
      </DarkModeProvider>
    </BrowserRouter>
  </React.StrictMode>
);
