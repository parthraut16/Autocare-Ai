import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

export interface FuelLog {
  id: string;
  vehicle_id: string;
  user_id: string;
  date: string;
  odometer: number;
  fuel_amount_liters: number;
  cost: number;
  full_tank: boolean;
  location?: string;
  created_at: string;
}

const DEFAULT_MOCK_FUEL_LOGS: FuelLog[] = [
  {
    id: 'mock-fuel-1',
    vehicle_id: 'mock-veh-2',
    user_id: 'mock-user-id-12345',
    date: '2026-06-28',
    odometer: 48675,
    fuel_amount_liters: 42.50,
    cost: 62.00,
    full_tank: true,
    location: 'Shell Quick Station',
    created_at: new Date('2026-06-28').toISOString(),
  },
  {
    id: 'mock-fuel-2',
    vehicle_id: 'mock-veh-2',
    user_id: 'mock-user-id-12345',
    date: '2026-06-12',
    odometer: 48010,
    fuel_amount_liters: 44.20,
    cost: 64.50,
    full_tank: true,
    location: 'Chevron Downtown',
    created_at: new Date('2026-06-12').toISOString(),
  },
  {
    id: 'mock-fuel-3',
    vehicle_id: 'mock-veh-2',
    user_id: 'mock-user-id-12345',
    date: '2026-05-27',
    odometer: 47340,
    fuel_amount_liters: 41.80,
    cost: 61.00,
    full_tank: true,
    location: 'Shell Highway Exit',
    created_at: new Date('2026-05-27').toISOString(),
  },
  {
    id: 'mock-fuel-4',
    vehicle_id: 'mock-veh-2',
    user_id: 'mock-user-id-12345',
    date: '2026-05-11',
    odometer: 46650,
    fuel_amount_liters: 45.00,
    cost: 65.70,
    full_tank: true,
    location: 'Chevron Downtown',
    created_at: new Date('2026-05-11').toISOString(),
  },
  {
    id: 'mock-fuel-5',
    vehicle_id: 'mock-veh-2',
    user_id: 'mock-user-id-12345',
    date: '2026-04-25',
    odometer: 45980,
    fuel_amount_liters: 40.50,
    cost: 59.00,
    full_tank: true,
    location: 'Exxon Expressway',
    created_at: new Date('2026-04-25').toISOString(),
  },
  {
    id: 'mock-fuel-6',
    vehicle_id: 'mock-veh-2',
    user_id: 'mock-user-id-12345',
    date: '2026-04-08',
    odometer: 45300,
    fuel_amount_liters: 43.00,
    cost: 62.80,
    full_tank: true,
    location: 'Chevron Downtown',
    created_at: new Date('2026-04-08').toISOString(),
  },
  {
    id: 'mock-fuel-7',
    vehicle_id: 'mock-veh-2',
    user_id: 'mock-user-id-12345',
    date: '2026-03-22',
    odometer: 44620,
    fuel_amount_liters: 42.00,
    cost: 61.30,
    full_tank: true,
    location: 'Shell Quick Station',
    created_at: new Date('2026-03-22').toISOString(),
  },
  {
    id: 'mock-fuel-8',
    vehicle_id: 'mock-veh-2',
    user_id: 'mock-user-id-12345',
    date: '2026-03-05',
    odometer: 43950,
    fuel_amount_liters: 44.50,
    cost: 65.00,
    full_tank: true,
    location: 'Exxon Expressway',
    created_at: new Date('2026-03-05').toISOString(),
  }
];

export function useFuelLogs(vehicleId?: string) {
  const { user, isMockMode } = useAuth();
  const [fuelLogs, setFuelLogs] = useState<FuelLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchFuelLogs = async () => {
    if (!user) return;
    setLoading(true);
    setError(null);

    if (isMockMode) {
      const stored = localStorage.getItem(`mock_fuel_logs_${user.id}`);
      let allLogs: FuelLog[] = [];
      if (stored) {
        allLogs = JSON.parse(stored);
      } else {
        localStorage.setItem(`mock_fuel_logs_${user.id}`, JSON.stringify(DEFAULT_MOCK_FUEL_LOGS));
        allLogs = DEFAULT_MOCK_FUEL_LOGS;
      }

      if (vehicleId) {
        setFuelLogs(allLogs.filter(f => f.vehicle_id === vehicleId));
      } else {
        setFuelLogs(allLogs);
      }
      setLoading(false);
      return;
    }

    if (!supabase) return;

    try {
      let query = supabase
        .from('fuel_logs')
        .select('*')
        .order('date', { ascending: false });

      if (vehicleId) {
        query = query.eq('vehicle_id', vehicleId);
      }

      const { data, error } = await query;
      if (error) throw error;
      setFuelLogs(data || []);
    } catch (err: any) {
      console.error('Error fetching fuel logs:', err);
      setError(err.message || 'Failed to fetch fuel logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFuelLogs();
  }, [user, vehicleId]);

  const addFuelLog = async (log: Omit<FuelLog, 'id' | 'user_id' | 'created_at'>) => {
    if (!user) return { data: null, error: new Error('User not logged in') };

    if (isMockMode) {
      const newLog: FuelLog = {
        ...log,
        id: `mock-fuel-${Date.now()}`,
        user_id: user.id,
        created_at: new Date().toISOString(),
      };

      const stored = localStorage.getItem(`mock_fuel_logs_${user.id}`);
      const allLogs: FuelLog[] = stored ? JSON.parse(stored) : DEFAULT_MOCK_FUEL_LOGS;
      const updated = [newLog, ...allLogs];
      localStorage.setItem(`mock_fuel_logs_${user.id}`, JSON.stringify(updated));

      // Update vehicle odometer
      updateVehicleOdometer(log.vehicle_id, log.odometer);

      // Create matching expense automatically
      addFuelExpense(log.vehicle_id, log.date, log.cost, log.fuel_amount_liters, log.location);

      fetchFuelLogs();
      return { data: newLog, error: null };
    }

    if (!supabase) return { data: null, error: new Error('Supabase not configured') };

    try {
      const { data, error } = await supabase
        .from('fuel_logs')
        .insert([log])
        .select()
        .single();

      if (error) throw error;

      // Automatically add expense
      await supabase.from('expenses').insert([{
        vehicle_id: log.vehicle_id,
        date: log.date,
        amount: log.cost,
        category: 'Fuel',
        description: `Fuel Fill-up: ${log.fuel_amount_liters}L`,
      }]);

      // Update vehicle odometer
      await supabase
        .from('vehicles')
        .update({ current_odometer: log.odometer })
        .eq('id', log.vehicle_id);

      setFuelLogs([data, ...fuelLogs]);
      return { data, error: null };
    } catch (err: any) {
      return { data: null, error: err };
    }
  };

  const updateFuelLog = async (
    id: string,
    updates: Partial<Omit<FuelLog, 'id' | 'user_id' | 'created_at'>>
  ) => {
    if (!user) return { data: null, error: new Error('User not logged in') };

    if (isMockMode) {
      const stored = localStorage.getItem(`mock_fuel_logs_${user.id}`);
      const allLogs: FuelLog[] = stored ? JSON.parse(stored) : DEFAULT_MOCK_FUEL_LOGS;
      const updated = allLogs.map((l) => (l.id === id ? { ...l, ...updates } : l));
      localStorage.setItem(`mock_fuel_logs_${user.id}`, JSON.stringify(updated));

      fetchFuelLogs();
      return { data: updated.find((l) => l.id === id) || null, error: null };
    }

    if (!supabase) return { data: null, error: new Error('Supabase not configured') };

    try {
      const { data, error } = await supabase
        .from('fuel_logs')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      setFuelLogs(fuelLogs.map((l) => (l.id === id ? data : l)));
      return { data, error: null };
    } catch (err: any) {
      return { data: null, error: err };
    }
  };

  const deleteFuelLog = async (id: string) => {
    if (!user) return { error: new Error('User not logged in') };

    if (isMockMode) {
      const stored = localStorage.getItem(`mock_fuel_logs_${user.id}`);
      const allLogs: FuelLog[] = stored ? JSON.parse(stored) : DEFAULT_MOCK_FUEL_LOGS;
      const updated = allLogs.filter((l) => l.id !== id);
      localStorage.setItem(`mock_fuel_logs_${user.id}`, JSON.stringify(updated));

      fetchFuelLogs();
      return { error: null };
    }

    if (!supabase) return { error: new Error('Supabase not configured') };

    try {
      const { error } = await supabase.from('fuel_logs').delete().eq('id', id);
      if (error) throw error;
      setFuelLogs(fuelLogs.filter((l) => l.id !== id));
      return { error: null };
    } catch (err: any) {
      return { error: err };
    }
  };

  const updateVehicleOdometer = (vehId: string, odo: number) => {
    const storedVeh = localStorage.getItem(`mock_vehicles_${user?.id}`);
    if (storedVeh) {
      const vehicles = JSON.parse(storedVeh);
      const updated = vehicles.map((v: any) => {
        if (v.id === vehId && odo > v.current_odometer) {
          return { ...v, current_odometer: odo, updated_at: new Date().toISOString() };
        }
        return v;
      });
      localStorage.setItem(`mock_vehicles_${user?.id}`, JSON.stringify(updated));
    }
  };

  const addFuelExpense = (vehId: string, date: string, cost: number, liters: number, location?: string) => {
    const storedExp = localStorage.getItem(`mock_expenses_${user?.id}`);
    const expenses = storedExp ? JSON.parse(storedExp) : [];
    const newExpense = {
      id: `mock-exp-fuel-${Date.now()}`,
      vehicle_id: vehId,
      user_id: user?.id,
      date,
      amount: cost,
      category: 'Fuel',
      description: `Fuel Fill-up: ${liters}L${location ? ' at ' + location : ''}`,
      created_at: new Date().toISOString()
    };
    localStorage.setItem(`mock_expenses_${user?.id}`, JSON.stringify([newExpense, ...expenses]));
  };

  return {
    fuelLogs,
    loading,
    error,
    addFuelLog,
    updateFuelLog,
    deleteFuelLog,
    refetch: fetchFuelLogs,
  };
}
export function calculateFuelEfficiency(logs: FuelLog[]): Array<{ date: string; kmPerLiter: number; costPerKm: number }> {
  // Sort logs by odometer ascending to calculate differences
  const sortedLogs = [...logs].sort((a, b) => a.odometer - b.odometer);
  const efficiencyData: Array<{ date: string; kmPerLiter: number; costPerKm: number }> = [];

  for (let i = 1; i < sortedLogs.length; i++) {
    const prev = sortedLogs[i - 1];
    const curr = sortedLogs[i];
    const kmTraveled = curr.odometer - prev.odometer;

    if (kmTraveled > 0 && curr.fuel_amount_liters > 0) {
      const kmPerLiter = kmTraveled / Number(curr.fuel_amount_liters);
      const costPerKm = Number(curr.cost) / kmTraveled;

      efficiencyData.push({
        date: curr.date,
        kmPerLiter: Number(kmPerLiter.toFixed(2)),
        costPerKm: Number(costPerKm.toFixed(2)),
      });
    }
  }

  // Return descending by date for displaying in charts
  return efficiencyData.reverse();
}
