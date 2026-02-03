import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { AppStateProvider } from './providers/AppStateProvider'
import { KidsModeProvider } from './contexts/KidsModeContext'
import { StoriesProvider } from './contexts/StoriesContext'
import { MessagesProvider } from './contexts/MessagesContext'

createRoot(document.getElementById("root")!).render(
  <KidsModeProvider>
    <AppStateProvider>
      <StoriesProvider>
        <MessagesProvider>
          <App />
        </MessagesProvider>
      </StoriesProvider>
    </AppStateProvider>
  </KidsModeProvider>
);
