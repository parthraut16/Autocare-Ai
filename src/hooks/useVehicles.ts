import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

export interface Vehicle {
  id: string;
  user_id: string;
  make: string;
  model: string;
  year: number;
  license_plate: string;
  vin: string;
  current_odometer: number;
  primary_color: string;
  created_at: string;
  updated_at: string;
}

const DEFAULT_MOCK_VEHICLES: Vehicle[] = [
  {
    id: 'mock-veh-1',
    user_id: 'mock-user-id-12345',
    make: 'Tesla',
    model: 'Model Y',
    year: 2023,
    license_plate: 'EV-CLEAN',
    vin: '5YJ3E1EB8LFXXXXXX',
    current_odometer: 24500,
    primary_color: 'Deep Blue Metallic',
    created_at: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'mock-veh-2',
    user_id: 'mock-user-id-12345',
    make: 'Toyota',
    model: 'RAV4 Hybrid',
    year: 2021,
    license_plate: 'ECO-DRVR',
    vin: 'JTMBWRRF2MDXXXXXX',
    current_odometer: 48675,
    primary_color: 'Magnetic Gray Metallic',
    created_at: new Date(Date.now() - 730 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date().toISOString(),
  }
];

export function useVehicles() {
  const { user, isMockMode } = useAuth();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchVehicles = async () => {
    if (!user) return;
    setLoading(true);
    setError(null);

    if (isMockMode) {
      const stored = localStorage.getItem(`mock_vehicles_${user.id}`);
      if (stored) {
        setVehicles(JSON.parse(stored));
      } else {
        localStorage.setItem(`mock_vehicles_${user.id}`, JSON.stringify(DEFAULT_MOCK_VEHICLES));
        setVehicles(DEFAULT_MOCK_VEHICLES);
      }
      setLoading(false);
      return;
    }

    if (!supabase) return;

    try {
      const { data, error } = await supabase
        .from('vehicles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setVehicles(data || []);
    } catch (err: any) {
      console.error('Error fetching vehicles:', err);
      setError(err.message || 'Failed to fetch vehicles');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVehicles();
  }, [user]);

  const addVehicle = async (vehicle: Omit<Vehicle, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
    if (!user) return { data: null, error: new Error('User not logged in') };

    if (isMockMode) {
      const newVehicle: Vehicle = {
        ...vehicle,
        id: `mock-veh-${Date.now()}`,
        user_id: user.id,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      const updated = [newVehicle, ...vehicles];
      localStorage.setItem(`mock_vehicles_${user.id}`, JSON.stringify(updated));
      setVehicles(updated);
      return { data: newVehicle, error: null };
    }

    if (!supabase) return { data: null, error: new Error('Supabase not configured') };

    try {
      const { data, error } = await supabase
        .from('vehicles')
        .insert([vehicle])
        .select()
        .single();

      if (error) throw error;
      setVehicles([data, ...vehicles]);
      return { data, error: null };
    } catch (err: any) {
      return { data: null, error: err };
    }
  };

  const updateVehicle = async (
    id: string,
    updates: Partial<Omit<Vehicle, 'id' | 'user_id' | 'created_at' | 'updated_at'>>
  ) => {
    if (!user) return { data: null, error: new Error('User not logged in') };

    if (isMockMode) {
      const updated = vehicles.map((v) => {
        if (v.id === id) {
          return { ...v, ...updates, updated_at: new Date().toISOString() };
        }
        return v;
      });
      localStorage.setItem(`mock_vehicles_${user.id}`, JSON.stringify(updated));
      setVehicles(updated);
      return { data: updated.find((v) => v.id === id) || null, error: null };
    }

    if (!supabase) return { data: null, error: new Error('Supabase not configured') };

    try {
      const { data, error } = await supabase
        .from('vehicles')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      setVehicles(vehicles.map((v) => (v.id === id ? data : v)));
      return { data, error: null };
    } catch (err: any) {
      return { data: null, error: err };
    }
  };

  const deleteVehicle = async (id: string) => {
    if (!user) return { error: new Error('User not logged in') };

    if (isMockMode) {
      const updated = vehicles.filter((v) => v.id !== id);
      localStorage.setItem(`mock_vehicles_${user.id}`, JSON.stringify(updated));
      setVehicles(updated);
      return { error: null };
    }

    if (!supabase) return { error: new Error('Supabase not configured') };

    try {
      const { error } = await supabase.from('vehicles').delete().eq('id', id);
      if (error) throw error;
      setVehicles(vehicles.filter((v) => v.id !== id));
      return { error: null };
    } catch (err: any) {
      return { error: err };
    }
  };

  return {
    vehicles,
    loading,
    error,
    addVehicle,
    updateVehicle,
    deleteVehicle,
    refetch: fetchVehicles,
  };
}
