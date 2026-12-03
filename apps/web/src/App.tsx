import { AccessibilityStatementPage } from "./pages/AccessibilityStatementPage";
import { HomePage } from "./pages/HomePage";
import "./styles.css";

export default function App() {
  if (window.location.pathname === "/accessibilite") {
    return <AccessibilityStatementPage />;
  }

  return <HomePage />;
}
