import React from 'react'
import ReactDOM from 'react-dom/client'
import './lib/posthog'
import { App } from './App'
import { SyntaxClerkProvider } from './lib/clerkSignIn'
import { initDesktopShell } from './lib/desktop'
import { TooltipProvider } from './components/ui/tooltip'
import { ErrorBoundary } from './components/ui/error-boundary'
import { UpdateCard } from './components/UpdateCard'
import { initTheme, setTheme } from './lib/theme'
import { setActiveBridge, startSyntaxBridge, trustedSyntaxOrigins } from './lib/syntaxBridge'
import { offerIntent } from './lib/syntaxIntent'
import { initLocale } from './lib/i18n'
import { installTranslateGuard } from './lib/translateGuard'
import './styles.css'

installTranslateGuard()
initDesktopShell()
initTheme()
/* Inside Syntax's layer, say Canvas is ready, follow Syntax's theme and take what it asked for
   (src/lib/syntaxBridge.ts, src/lib/syntaxIntent.ts). */
setActiveBridge(
  startSyntaxBridge({
    win: window,
    origins: trustedSyntaxOrigins(import.meta.env.VITE_SYNTAX_URL),
    onTheme: setTheme,
    onIntent: offerIntent,
  }),
)

/* `bun run local`'s sign-in link (src/lib/localSignIn.ts), redeemed before the app asks who is signed in. Only a
   dev server or a build made with VITE_LOCAL_SIGN_IN=true (`bun run local up --prod`) has it: in any other build
   the condition is false at build time, and the module is left out of the bundle. */
const localSignIn =
  import.meta.env.DEV || import.meta.env.VITE_LOCAL_SIGN_IN === 'true'
    ? import('./lib/localSignIn')
        .then((module) => module.redeemLocalSignIn())
        /* the app opens whatever came of it, signed out at worst */
        .catch(() => undefined)
    : undefined

/* the language is settled first, so the first paint already speaks it */
void Promise.all([initLocale(), localSignIn]).then(() =>
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <TooltipProvider>
        {/* the last resort: a failure no inner boundary caught */}
        <ErrorBoundary>
          {/* signs in with Syntax's Clerk application when this build has its key */}
          <SyntaxClerkProvider>
            <App />
          </SyntaxClerkProvider>
        </ErrorBoundary>
        <UpdateCard />
      </TooltipProvider>
    </React.StrictMode>,
  ),
)
