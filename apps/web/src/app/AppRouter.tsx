import { OrderPaymentPage } from '../features/chat/OrderPaymentPage';
import { OrderDetailsPage } from '../features/auth/OrderDetailsPage';
import { Route, Routes } from 'react-router-dom';
import { AccountPage, ForgotPasswordPage, LoginPage, RegisterPage, ResetPasswordPage, VerifyEmailPage } from '../features/auth/AuthPages';
import { ChatPage } from '../features/chat/ChatPage';
import { AdminDashboardRoute } from '../features/admin/AdminDashboardRoute';
import { LandingPage } from '../features/home/LandingPage';
import { HowItWorksPage } from '../features/home/HowItWorksPage';
import { NotFoundPage } from '../features/shared/NotFoundPage';
import { AppShell } from '../shared/layout/AppShell';

export function AppRouter() {
  return <Routes>
    <Route element={<AppShell />}>
      <Route index element={<LandingPage />} />
      <Route path="como-funciona" element={<HowItWorksPage />} />
      <Route path="entrar" element={<LoginPage />} />
      <Route path="criar-conta" element={<RegisterPage />} />
      <Route path="recuperar-palavra-passe" element={<ForgotPasswordPage />} />
      <Route path="repor-palavra-passe" element={<ResetPasswordPage />} />
      <Route path="verificar-email" element={<VerifyEmailPage />} />
      <Route path="conta" element={<AccountPage />} />
      <Route path="encomendas/:orderId" element={<OrderDetailsPage />} />
      <Route path="encomendas/:orderId/pagamento" element={<OrderPaymentPage />} />
      <Route path="assistente" element={<ChatPage />} />
      <Route path="painel" element={<AdminDashboardRoute />} />
      <Route path="*" element={<NotFoundPage />} />
    </Route>
  </Routes>;
}
