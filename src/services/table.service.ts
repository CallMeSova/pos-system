import { api } from './api';

export interface Table {
  id: number;
  table_number: string;
  capacity: number;
  status: 'available' | 'occupied' | 'reserved';
}

export const tableService = {
  getTables: async (): Promise<Table[]> => {
    const response = await api.get('/api/tables');
    return response.data.data || [];
  },

  getTableById: async (id: number): Promise<Table> => {
    const response = await api.get(`/api/tables/${id}`);
    return response.data.data;
  },

  updateTableStatus: async (id: number, status: Table['status']): Promise<Table> => {
    const response = await api.put(`/api/tables/${id}`, { status });
    return response.data.data;
  }
};
