import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { AppStateProvider } from './providers/AppStateProvider'
import { KidsModeProvider } from './contexts/KidsModeContext'

createRoot(document.getElementById("root")!).render(
  <KidsModeProvider>
    <AppStateProvider>
      <App />
    </AppStateProvider>
  </KidsModeProvider>
);
