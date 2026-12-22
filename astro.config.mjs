// @ts-check
import { defineConfig } from 'astro/config';

// SITE_URL et BASE_PATH sont fournis automatiquement par le workflow GitHub Pages.
// En local, le site est servi à la racine.
export default defineConfig({
  site: process.env.SITE_URL || 'http://localhost:4321',
  base: process.env.BASE_PATH || '/',
  // Politique de sécurité du contenu : seuls les scripts, styles, polices et images du site sont acceptés.
  markdown: { syntaxHighlight: false }, // non utilisé ; incompatible avec cette politique
  security: {
    csp: {
      directives: ["default-src 'self'", "img-src 'self' data:", "font-src 'self'", "connect-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'"],
    },
  },
  devToolbar: { enabled: false }, // masque la barre d'outils d'Astro en local
  trailingSlash: 'always',
  build: { format: 'directory' },
});
