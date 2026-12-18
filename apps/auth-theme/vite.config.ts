import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { keycloakify } from "keycloakify/vite-plugin";
import { defineConfig } from "vite";

/** The sign-in pages and e-mails of the identity server, packaged as a theme JAR. */
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    keycloakify({
      themeName: "kubesec",
      accountThemeImplementation: "none",
      // The site's address, read from the server's environment when a page is shown:
      // the logo and "back to the site" lead there.
      environmentVariables: [{ name: "KUBESEC_WEB_URL", default: "" }],
      // One JAR for the server version kubesec-deploy runs (26.x).
      keycloakVersionTargets: { "22-to-25": false, "all-other-versions": "kubesec-auth-theme.jar" },
    }),
  ],
});
