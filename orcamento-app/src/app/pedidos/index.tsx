import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { AppCard } from '@/components/app-card';
import { AppHeader } from '@/components/app-header';
import { AppScreen } from '@/components/app-screen';
import { StatusBadge } from '@/components/status-badge';
import { AppColors } from '@/constants/app-theme';
import { listOrders } from '@/services/orders';
import { createPayment, listPayments, simulatePayment } from '@/services/payments';
import { useFocusEffect } from 'expo-router';
import type { Order as OrderType } from '@/types/order';
import { formatCurrency } from '@/utils/format';

export default function OrdersScreen() {
  const [ordersList, setOrdersList] = useState<OrderType[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const data = await listOrders();
      setOrdersList(data);
    } catch (err) {
      console.warn('Erro ao carregar pedidos da Order API:', err);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(useCallback(() => {
    fetchOrders();
    return undefined;
  }, []));

  const markAsPaid = async (order: OrderType) => {
    setActionLoading(order.id);
    setMessage('');
    try {
      const existing = (await listPayments(order.id)).find((payment) => payment.status === 'PENDENTE' || payment.status === 'PENDING');
      const payment = existing || await createPayment({ order_id: order.id, amount: order.total, payment_method: 'Pix' });
      await simulatePayment(payment.id);
      setMessage(`Pedido #${order.number} marcado como pago.`);
      await fetchOrders();
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : 'Não foi possível marcar o pedido como pago.');
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <AppScreen header={<AppHeader back title="Pedidos" subtitle={`${ordersList.length} compras registradas`} />}>
      <View style={styles.page}>
        {message ? <Text style={styles.message}>{message}</Text> : null}
        {loading && ordersList.length === 0 ? (
          <ActivityIndicator color={AppColors.primary} size="large" style={{ marginVertical: 20 }} />
        ) : null}

        {ordersList.map((order) => (
          <AppCard key={order.id}>
            <View style={styles.top}>
              <View>
                <Text style={styles.number}>Pedido #{order.number}</Text>
                <Text style={styles.client}>{order.clientName}</Text>
              </View>
              <StatusBadge status={order.status} />
            </View>
            <View style={styles.bottom}>
              <Text style={styles.total}>{formatCurrency(order.total)}</Text>
              <Text style={styles.date}>{order.createdAt}</Text>
            </View>
            {order.status !== 'PAID' && order.status !== 'PAGO' && order.status !== 'DELIVERED' && order.status !== 'ENTREGUE' ? (
              <Pressable onPress={() => void markAsPaid(order)} style={styles.payButton}>
                <Text style={styles.payButtonText}>{actionLoading === order.id ? 'Processando...' : 'Marcar como pago'}</Text>
              </Pressable>
            ) : null}
          </AppCard>
        ))}

        {!loading && ordersList.length === 0 ? (
          <Text style={styles.empty}>Nenhum pedido encontrado.</Text>
        ) : null}
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  page: { gap: 12 },
  top: { flexDirection: 'row', justifyContent: 'space-between' },
  number: { color: AppColors.primaryDark, fontSize: 14, fontWeight: '800' },
  client: { color: AppColors.muted, fontSize: 12, marginTop: 4 },
  bottom: { alignItems: 'center', borderTopColor: AppColors.line, borderTopWidth: 1, flexDirection: 'row', justifyContent: 'space-between', marginTop: 13, paddingTop: 11 },
  total: { color: AppColors.ink, fontSize: 15, fontWeight: '800' },
  date: { color: AppColors.muted, fontSize: 12 },
  empty: { color: AppColors.muted, fontSize: 13, textAlign: 'center', marginVertical: 20 },
  message: { color: AppColors.primaryDark, fontSize: 13, fontWeight: '600' },
  payButton: { backgroundColor: AppColors.primary, borderRadius: 8, marginTop: 10, padding: 10 },
  payButtonText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700', textAlign: 'center' },
});
