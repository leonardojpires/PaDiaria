import { apiUrl } from '../../shared/api/api-url';
﻿import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { NotFoundPage } from '../shared/NotFoundPage';
import { PaymentModal } from './PaymentModal';

export function OrderPaymentPage() {
  const { orderId } = useParams();
  const { user, isLoading } = useAuth();
  const [available, setAvailable] = useState<boolean | null>(null);
  const id = Number(orderId);
  useEffect(() => {
    if (!user || !Number.isSafeInteger(id) || id < 1) return;
    let active = true;
    fetch(apiUrl('/orders/' + id), { credentials: 'include' })
      .then(response => { if (active) setAvailable(response.ok); })
      .catch(() => { if (active) setAvailable(false); });
    return () => { active = false; };
  }, [id, user]);
  if (isLoading || (user && available === null)) return <p>A carregar...</p>;
  if (!user || !Number.isSafeInteger(id) || id < 1 || !available) return <NotFoundPage />;
  return <PaymentModal orderId={id} flavour={'Encomenda nº ' + id} fillings="" frosting="" onClose={() => window.location.assign('/conta')} />;
}

