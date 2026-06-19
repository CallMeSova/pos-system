import { api } from './api';

export interface Order {
  id: number;
  table_id: number;
  user_id: number | null;
  total_amount: number;
  status: 'pending' | 'cooking' | 'served' | 'completed' | 'cancelled';
  created_at: string;
  tables?: {
    table_number: string;
  };
}

export interface OrderItem {
  id: number;
  order_id: number;
  menu_item_id: number;
  quantity: number;
  price: number;
  special_instructions: string | null;
  menu_items?: {
    name: string;
    price: number;
  };
}

export interface Payment {
  id: number;
  order_id: number;
  amount: number;
  payment_method: 'cash' | 'credit_card' | 'promptpay';
  status: 'pending' | 'completed' | 'failed';
  paid_at: string;
}

export const orderService = {
  getOrders: async (status?: string, tableId?: number): Promise<Order[]> => {
    const params: any = {};
    if (status) params.status = status;
    if (tableId) params.table_id = tableId;
    const response = await api.get('/api/orders', { params });
    return response.data.data || [];
  },

  getOrderById: async (id: number): Promise<Order> => {
    const response = await api.get(`/api/orders/${id}`);
    return response.data.data;
  },

  createOrder: async (tableId: number, userId: number | null = null): Promise<Order> => {
    const response = await api.post('/api/orders', { table_id: tableId, user_id: userId });
    return response.data.data;
  },

  updateOrderStatus: async (id: number, status: Order['status'], totalAmount?: number): Promise<Order> => {
    const body: any = { status };
    if (totalAmount !== undefined) body.total_amount = totalAmount;
    const response = await api.put(`/api/orders/${id}`, body);
    return response.data.data;
  },

  deleteOrder: async (id: number): Promise<void> => {
    await api.delete(`/api/orders/${id}`);
  },

  getOrderItems: async (orderId: number): Promise<OrderItem[]> => {
    const response = await api.get('/api/order-items', { params: { order_id: orderId } });
    return response.data.data || [];
  },

  createOrderItem: async (
    orderId: number,
    menuItemId: number,
    quantity: number,
    price: number,
    specialInstructions: string | null = null
  ): Promise<OrderItem> => {
    const response = await api.post('/api/order-items', {
      order_id: orderId,
      menu_item_id: menuItemId,
      quantity,
      price,
      special_instructions: specialInstructions,
    });
    return response.data.data;
  },

  updateOrderItem: async (
    id: number,
    quantity: number,
    specialInstructions: string | null = null
  ): Promise<OrderItem> => {
    const response = await api.put(`/api/order-items/${id}`, {
      quantity,
      special_instructions: specialInstructions,
    });
    return response.data.data;
  },

  deleteOrderItem: async (id: number): Promise<void> => {
    await api.delete(`/api/order-items/${id}`);
  },

  // Payments
  createPayment: async (
    orderId: number,
    amount: number,
    paymentMethod: Payment['payment_method']
  ): Promise<Payment> => {
    const response = await api.post('/api/payments', {
      order_id: orderId,
      amount,
      payment_method: paymentMethod,
    });
    return response.data.data;
  },

  updatePaymentStatus: async (id: number, status: Payment['status']): Promise<Payment> => {
    const response = await api.put(`/api/payments/${id}`, { status });
    return response.data.data;
  }
};
