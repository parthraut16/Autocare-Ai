import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

export interface Expense {
  id: string;
  vehicle_id?: string;
  user_id: string;
  date: string;
  amount: number;
  category: 'Fuel' | 'Maintenance' | 'Insurance' | 'Tax/Registration' | 'Accessories' | 'Other';
  description?: string;
  invoice_url?: string;
  created_at: string;
}

const DEFAULT_MOCK_EXPENSES: Expense[] = [
  // RAV4 Logs
  {
    id: 'mock-exp-1',
    vehicle_id: 'mock-veh-2',
    user_id: 'mock-user-id-12345',
    date: '2026-01-02',
    amount: 850.00,
    category: 'Insurance',
    description: 'Allstate Premium Car Insurance Annual Payment',
    created_at: new Date('2026-01-02').toISOString(),
  },
  {
    id: 'mock-exp-2',
    vehicle_id: 'mock-veh-2',
    user_id: 'mock-user-id-12345',
    date: '2026-03-10',
    amount: 45.00,
    category: 'Tax/Registration',
    description: 'State Pollution Certificate & Emissions Testing',
    created_at: new Date('2026-03-10').toISOString(),
  },
  {
    id: 'mock-exp-3',
    vehicle_id: 'mock-veh-2',
    user_id: 'mock-user-id-12345',
    date: '2026-05-10',
    amount: 110.00,
    category: 'Maintenance',
    description: 'Service Log: Full synthetic oil change & cabin air filter replacement',
    created_at: new Date('2026-05-10').toISOString(),
  },
  {
    id: 'mock-exp-4',
    vehicle_id: 'mock-veh-2',
    user_id: 'mock-user-id-12345',
    date: '2026-01-15',
    amount: 245.50,
    category: 'Maintenance',
    description: 'Service Log: Rear brake pads and rotor resurfacing',
    created_at: new Date('2026-01-15').toISOString(),
  },
  {
    id: 'mock-exp-5',
    vehicle_id: 'mock-veh-2',
    user_id: 'mock-user-id-12345',
    date: '2026-06-28',
    amount: 62.00,
    category: 'Fuel',
    description: 'Fuel Fill-up: 42.5L at Shell Quick Station',
    created_at: new Date('2026-06-28').toISOString(),
  },
  {
    id: 'mock-exp-6',
    vehicle_id: 'mock-veh-2',
    user_id: 'mock-user-id-12345',
    date: '2026-06-12',
    amount: 64.50,
    category: 'Fuel',
    description: 'Fuel Fill-up: 44.2L at Chevron Downtown',
    created_at: new Date('2026-06-12').toISOString(),
  },
  // Tesla Logs
  {
    id: 'mock-exp-7',
    vehicle_id: 'mock-veh-1',
    user_id: 'mock-user-id-12345',
    date: '2026-06-25',
    amount: 32.50,
    category: 'Fuel', // Represent charging costs here
    description: 'Supercharger Fill-up: 68 kWh charge',
    created_at: new Date('2026-06-25').toISOString(),
  },
  {
    id: 'mock-exp-8',
    vehicle_id: 'mock-veh-1',
    user_id: 'mock-user-id-12345',
    date: '2026-06-01',
    amount: 120.00,
    category: 'Maintenance',
    description: 'Service Log: Brake caliper cleaning and cabin air filter replace',
    created_at: new Date('2026-06-01').toISOString(),
  },
  {
    id: 'mock-exp-9',
    vehicle_id: 'mock-veh-1',
    user_id: 'mock-user-id-12345',
    date: '2026-02-14',
    amount: 220.00,
    category: 'Tax/Registration',
    description: 'EV DMV Annual Road Tax and License Plate Renewal',
    created_at: new Date('2026-02-14').toISOString(),
  },
  {
    id: 'mock-exp-10',
    vehicle_id: 'mock-veh-1',
    user_id: 'mock-user-id-12345',
    date: '2025-12-20',
    amount: 450.00,
    category: 'Accessories',
    description: 'All-Weather Premium Rubber Trunk & Floor Liners',
    created_at: new Date('2025-12-20').toISOString(),
  }
];

export function useExpenses(vehicleId?: string) {
  const { user, isMockMode } = useAuth();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchExpenses = async () => {
    if (!user) return;
    setLoading(true);
    setError(null);

    if (isMockMode) {
      const stored = localStorage.getItem(`mock_expenses_${user.id}`);
      let allExpenses: Expense[] = [];
      if (stored) {
        allExpenses = JSON.parse(stored);
      } else {
        localStorage.setItem(`mock_expenses_${user.id}`, JSON.stringify(DEFAULT_MOCK_EXPENSES));
        allExpenses = DEFAULT_MOCK_EXPENSES;
      }

      if (vehicleId) {
        setExpenses(allExpenses.filter(e => e.vehicle_id === vehicleId));
      } else {
        setExpenses(allExpenses);
      }
      setLoading(false);
      return;
    }

    if (!supabase) return;

    try {
      let query = supabase
        .from('expenses')
        .select('*')
        .order('date', { ascending: false });

      if (vehicleId) {
        query = query.eq('vehicle_id', vehicleId);
      }

      const { data, error } = await query;
      if (error) throw error;
      setExpenses(data || []);
    } catch (err: any) {
      console.error('Error fetching expenses:', err);
      setError(err.message || 'Failed to fetch expenses');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExpenses();
  }, [user, vehicleId]);

  const addExpense = async (expense: Omit<Expense, 'id' | 'user_id' | 'created_at'>) => {
    if (!user) return { data: null, error: new Error('User not logged in') };

    if (isMockMode) {
      const newExpense: Expense = {
        ...expense,
        id: `mock-exp-${Date.now()}`,
        user_id: user.id,
        created_at: new Date().toISOString(),
      };

      const stored = localStorage.getItem(`mock_expenses_${user.id}`);
      const allExpenses: Expense[] = stored ? JSON.parse(stored) : DEFAULT_MOCK_EXPENSES;
      const updated = [newExpense, ...allExpenses];
      localStorage.setItem(`mock_expenses_${user.id}`, JSON.stringify(updated));

      fetchExpenses();
      return { data: newExpense, error: null };
    }

    if (!supabase) return { data: null, error: new Error('Supabase not configured') };

    try {
      const { data, error } = await supabase
        .from('expenses')
        .insert([expense])
        .select()
        .single();

      if (error) throw error;
      setExpenses([data, ...expenses]);
      return { data, error: null };
    } catch (err: any) {
      return { data: null, error: err };
    }
  };

  const updateExpense = async (
    id: string,
    updates: Partial<Omit<Expense, 'id' | 'user_id' | 'created_at'>>
  ) => {
    if (!user) return { data: null, error: new Error('User not logged in') };

    if (isMockMode) {
      const stored = localStorage.getItem(`mock_expenses_${user.id}`);
      const allExpenses: Expense[] = stored ? JSON.parse(stored) : DEFAULT_MOCK_EXPENSES;
      const updated = allExpenses.map((e) => (e.id === id ? { ...e, ...updates } : e));
      localStorage.setItem(`mock_expenses_${user.id}`, JSON.stringify(updated));

      fetchExpenses();
      return { data: updated.find((e) => e.id === id) || null, error: null };
    }

    if (!supabase) return { data: null, error: new Error('Supabase not configured') };

    try {
      const { data, error } = await supabase
        .from('expenses')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      setExpenses(expenses.map((e) => (e.id === id ? data : e)));
      return { data, error: null };
    } catch (err: any) {
      return { data: null, error: err };
    }
  };

  const deleteExpense = async (id: string) => {
    if (!user) return { error: new Error('User not logged in') };

    if (isMockMode) {
      const stored = localStorage.getItem(`mock_expenses_${user.id}`);
      const allExpenses: Expense[] = stored ? JSON.parse(stored) : DEFAULT_MOCK_EXPENSES;
      const updated = allExpenses.filter((e) => e.id !== id);
      localStorage.setItem(`mock_expenses_${user.id}`, JSON.stringify(updated));

      fetchExpenses();
      return { error: null };
    }

    if (!supabase) return { error: new Error('Supabase not configured') };

    try {
      const { error } = await supabase.from('expenses').delete().eq('id', id);
      if (error) throw error;
      setExpenses(expenses.filter((e) => e.id !== id));
      return { error: null };
    } catch (err: any) {
      return { error: err };
    }
  };

  return {
    expenses,
    loading,
    error,
    addExpense,
    updateExpense,
    deleteExpense,
    refetch: fetchExpenses,
  };
}
