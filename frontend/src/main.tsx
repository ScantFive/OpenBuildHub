import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { App } from './App';
import { setupStore } from './app/store';
import { initialAuthState, readStoredToken } from './features/auth/authSlice';
import './styles/global.css';

// токен из прошлой сессии доступен сразу, проверка идёт в фоне
const store = setupStore({ auth: { ...initialAuthState, token: readStoredToken() } });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </StrictMode>,
);
