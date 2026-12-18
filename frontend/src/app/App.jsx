import { BrowserRouter } from 'react-router-dom';
import { AppProviders } from './providers.jsx';
import { AppRoutes } from './routes.jsx';

export function App({ queryClient }) {
  return (
    <AppProviders queryClient={queryClient}>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AppProviders>
  );
}

export default App;
