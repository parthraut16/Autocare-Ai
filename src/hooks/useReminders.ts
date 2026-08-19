import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

export interface MaintenanceReminder {
  id: string;
  vehicle_id: string;
  user_id: string;
  title: string;
  description?: string;
  category: 'Service' | 'Insurance' | 'Pollution' | 'Repair' | 'Other';
  due_date?: string;
  due_odometer?: number;
  status: 'Pending' | 'Completed' | 'Overdue';
  is_recurring: boolean;
  reminder_sent: boolean;
  created_at: string;
  updated_at: string;
}

const DEFAULT_MOCK_REMINDERS: MaintenanceReminder[] = [
  // RAV4 Logs
  {
    id: 'mock-rem-1',
    vehicle_id: 'mock-veh-2',
    user_id: 'mock-user-id-12345',
    title: 'Routine Oil & Filter Change',
    description: 'Scheduled servicing every 8,000 km. Make sure to check transmission fluid level as well.',
    category: 'Service',
    due_date: '2026-11-10',
    due_odometer: 55800,
    status: 'Pending',
    is_recurring: true,
    reminder_sent: false,
    created_at: new Date('2026-05-10').toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'mock-rem-2',
    vehicle_id: 'mock-veh-2',
    user_id: 'mock-user-id-12345',
    title: 'Pollution Certificate (PUC) Renewal',
    description: 'Emission compliance certification requires local testing center check-up.',
    category: 'Pollution',
    due_date: '2026-08-10', // soon!
    status: 'Pending',
    is_recurring: true,
    reminder_sent: false,
    created_at: new Date('2026-03-10').toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'mock-rem-3',
    vehicle_id: 'mock-veh-2',
    user_id: 'mock-user-id-12345',
    title: 'Renew Annual Insurance Policy',
    description: 'Review quotes and renew the comprehensive auto policy with Allstate.',
    category: 'Insurance',
    due_date: '2027-01-02',
    status: 'Pending',
    is_recurring: true,
    reminder_sent: false,
    created_at: new Date('2026-01-02').toISOString(),
    updated_at: new Date().toISOString(),
  },
  // Tesla Logs
  {
    id: 'mock-rem-4',
    vehicle_id: 'mock-veh-1',
    user_id: 'mock-user-id-12345',
    title: 'Brake Caliper Servicing',
    description: 'Annual brake slide-pins cleaning and lubrication (recommended for cold winter regions).',
    category: 'Service',
    due_date: '2026-06-01',
    status: 'Completed',
    is_recurring: true,
    reminder_sent: false,
    created_at: new Date('2025-11-12').toISOString(),
    updated_at: new Date('2026-06-01').toISOString(),
  },
  {
    id: 'mock-rem-5',
    vehicle_id: 'mock-veh-1',
    user_id: 'mock-user-id-12345',
    title: 'Tire Rotation & Tread Check',
    description: 'Rotate tires to optimize tread wear and ensure grip consistency.',
    category: 'Service',
    due_date: '2026-09-15',
    due_odometer: 32000,
    status: 'Pending',
    is_recurring: true,
    reminder_sent: false,
    created_at: new Date('2026-06-01').toISOString(),
    updated_at: new Date().toISOString(),
  }
];

export function useReminders(vehicleId?: string) {
  const { user, isMockMode } = useAuth();
  const [reminders, setReminders] = useState<MaintenanceReminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchReminders = async () => {
    if (!user) return;
    setLoading(true);
    setError(null);

    if (isMockMode) {
      const stored = localStorage.getItem(`mock_reminders_${user.id}`);
      let allReminders: MaintenanceReminder[] = [];
      if (stored) {
        allReminders = JSON.parse(stored);
      } else {
        localStorage.setItem(`mock_reminders_${user.id}`, JSON.stringify(DEFAULT_MOCK_REMINDERS));
        allReminders = DEFAULT_MOCK_REMINDERS;
      }

      // Check for overdue status based on current date
      const todayStr = new Date().toISOString().split('T')[0];
      allReminders = allReminders.map(rem => {
        if (rem.status === 'Pending' && rem.due_date && rem.due_date < todayStr) {
          return { ...rem, status: 'Overdue' };
        }
        return rem;
      });

      if (vehicleId) {
        setReminders(allReminders.filter(r => r.vehicle_id === vehicleId));
      } else {
        setReminders(allReminders);
      }
      setLoading(false);
      return;
    }

    if (!supabase) return;

    try {
      let query = supabase
        .from('maintenance_reminders')
        .select('*')
        .order('due_date', { ascending: true });

      if (vehicleId) {
        query = query.eq('vehicle_id', vehicleId);
      }

      const { data, error } = await query;
      if (error) throw error;
      
      // Map database rows to calculate overdue status dynamically
      const todayStr = new Date().toISOString().split('T')[0];
      const mapped = (data || []).map((rem: any) => {
        if (rem.status === 'Pending' && rem.due_date && rem.due_date < todayStr) {
          return { ...rem, status: 'Overdue' as const };
        }
        return rem;
      });

      setReminders(mapped);
    } catch (err: any) {
      console.error('Error fetching reminders:', err);
      setError(err.message || 'Failed to fetch reminders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReminders();
  }, [user, vehicleId]);

  const addReminder = async (reminder: Omit<MaintenanceReminder, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
    if (!user) return { data: null, error: new Error('User not logged in') };

    if (isMockMode) {
      const newReminder: MaintenanceReminder = {
        ...reminder,
        id: `mock-rem-${Date.now()}`,
        user_id: user.id,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const stored = localStorage.getItem(`mock_reminders_${user.id}`);
      const allReminders: MaintenanceReminder[] = stored ? JSON.parse(stored) : DEFAULT_MOCK_REMINDERS;
      const updated = [newReminder, ...allReminders];
      localStorage.setItem(`mock_reminders_${user.id}`, JSON.stringify(updated));

      fetchReminders();
      return { data: newReminder, error: null };
    }

    if (!supabase) return { data: null, error: new Error('Supabase not configured') };

    try {
      const { data, error } = await supabase
        .from('maintenance_reminders')
        .insert([reminder])
        .select()
        .single();

      if (error) throw error;
      setReminders([...reminders, data]);
      return { data, error: null };
    } catch (err: any) {
      return { data: null, error: err };
    }
  };

  const updateReminder = async (
    id: string,
    updates: Partial<Omit<MaintenanceReminder, 'id' | 'user_id' | 'created_at' | 'updated_at'>>
  ) => {
    if (!user) return { data: null, error: new Error('User not logged in') };

    if (isMockMode) {
      const stored = localStorage.getItem(`mock_reminders_${user.id}`);
      const allReminders: MaintenanceReminder[] = stored ? JSON.parse(stored) : DEFAULT_MOCK_REMINDERS;
      const updated = allReminders.map((r) =>
        r.id === id ? { ...r, ...updates, updated_at: new Date().toISOString() } : r
      );
      localStorage.setItem(`mock_reminders_${user.id}`, JSON.stringify(updated));

      fetchReminders();
      return { data: updated.find((r) => r.id === id) || null, error: null };
    }

    if (!supabase) return { data: null, error: new Error('Supabase not configured') };

    try {
      const { data, error } = await supabase
        .from('maintenance_reminders')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      setReminders(reminders.map((r) => (r.id === id ? data : r)));
      return { data, error: null };
    } catch (err: any) {
      return { data: null, error: err };
    }
  };

  const deleteReminder = async (id: string) => {
    if (!user) return { error: new Error('User not logged in') };

    if (isMockMode) {
      const stored = localStorage.getItem(`mock_reminders_${user.id}`);
      const allReminders: MaintenanceReminder[] = stored ? JSON.parse(stored) : DEFAULT_MOCK_REMINDERS;
      const updated = allReminders.filter((r) => r.id !== id);
      localStorage.setItem(`mock_reminders_${user.id}`, JSON.stringify(updated));

      fetchReminders();
      return { error: null };
    }

    if (!supabase) return { error: new Error('Supabase not configured') };

    try {
      const { error } = await supabase.from('maintenance_reminders').delete().eq('id', id);
      if (error) throw error;
      setReminders(reminders.filter((r) => r.id !== id));
      return { error: null };
    } catch (err: any) {
      return { error: err };
    }
  };

  const toggleReminderStatus = async (id: string, currentStatus: 'Pending' | 'Completed' | 'Overdue') => {
    const nextStatus = currentStatus === 'Completed' ? 'Pending' : 'Completed';
    return updateReminder(id, { status: nextStatus });
  };

  return {
    reminders,
    loading,
    error,
    addReminder,
    updateReminder,
    deleteReminder,
    toggleReminderStatus,
    refetch: fetchReminders,
  };
}
