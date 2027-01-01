import '@fontsource-variable/archivo';
import './style.css';
import './figure.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createDemoApi } from './api/demo';
import { createSupabaseApi } from './api/supabase';
import { SUPABASE_KEY, SUPABASE_URL } from './config';
import { Root } from './Root';

const api = SUPABASE_URL && SUPABASE_KEY ? createSupabaseApi(SUPABASE_URL, SUPABASE_KEY) : createDemoApi();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root api={api} />
  </StrictMode>,
);

if (import.meta.env.MODE === 'production' && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
