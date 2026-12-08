import { Navigate, Route, Routes } from 'react-router-dom';
import { PriceRulesPage } from './pages/PriceRulesPage';

export function App() {
  return (
    <Routes>
      <Route path="/sales/settings/price-rules" element={<PriceRulesPage />} />
      <Route path="*" element={<Navigate to="/sales/settings/price-rules" replace />} />
    </Routes>
  );
}
