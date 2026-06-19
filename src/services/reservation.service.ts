import { api } from './api';

export interface Reservation {
  id: number;
  table_id: number;
  customer_name: string;
  customer_phone: string;
  reservation_time: string;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  created_at: string;
  tables?: {
    id: number;
    table_number: string;
    capacity: number;
  };
}

export const reservationService = {
  getReservations: async (status?: string): Promise<Reservation[]> => {
    const params: any = {};
    if (status) params.status = status;
    const response = await api.get('/api/reservations', { params });
    return response.data.data || [];
  },

  getReservationById: async (id: number): Promise<Reservation> => {
    const response = await api.get(`/api/reservations/${id}`);
    return response.data.data;
  },

  createReservation: async (data: {
    table_id: number;
    customer_name: string;
    customer_phone: string;
    reservation_time: string;
    status?: string;
  }): Promise<Reservation> => {
    const response = await api.post('/api/reservations', data);
    return response.data.data;
  },

  updateReservation: async (
    id: number,
    data: Partial<{
      table_id: number;
      customer_name: string;
      customer_phone: string;
      reservation_time: string;
      status: string;
    }>
  ): Promise<Reservation> => {
    const response = await api.put(`/api/reservations/${id}`, data);
    return response.data.data;
  },

  deleteReservation: async (id: number): Promise<void> => {
    await api.delete(`/api/reservations/${id}`);
  },
};
