import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

export interface ServiceHistory {
  id: string;
  vehicle_id: string;
  user_id: string;
  service_date: string;
  odometer: number;
  service_type: 'Maintenance' | 'Repair' | 'Inspection' | 'Tuning';
  description: string;
  cost: number;
  invoice_url?: string;
  provider_name?: string;
  next_service_due_odometer?: number;
  next_service_due_date?: string;
  created_at: string;
}

const DEFAULT_MOCK_SERVICES: ServiceHistory[] = [
  // RAV4 Logs
  {
    id: 'mock-srv-1',
    vehicle_id: 'mock-veh-2',
    user_id: 'mock-user-id-12345',
    service_date: '2026-05-10',
    odometer: 47800,
    service_type: 'Maintenance',
    description: 'Full synthetic oil change & cabin air filter replacement',
    cost: 110.00,
    provider_name: 'Precision Auto Care & Lube',
    next_service_due_odometer: 55800,
    next_service_due_date: '2026-11-10',
    created_at: new Date('2026-05-10').toISOString(),
  },
  {
    id: 'mock-srv-2',
    vehicle_id: 'mock-veh-2',
    user_id: 'mock-user-id-12345',
    service_date: '2026-01-15',
    odometer: 42300,
    service_type: 'Repair',
    description: 'Rear brake pads and rotor resurfacing',
    cost: 245.50,
    provider_name: 'Toyota Service Hub',
    next_service_due_odometer: 60000,
    created_at: new Date('2026-01-15').toISOString(),
  },
  {
    id: 'mock-srv-3',
    vehicle_id: 'mock-veh-2',
    user_id: 'mock-user-id-12345',
    service_date: '2025-08-20',
    odometer: 36000,
    service_type: 'Inspection',
    description: 'Multi-point safety inspection & wheel alignment adjustment',
    cost: 150.00,
    provider_name: 'Toyota Service Hub',
    created_at: new Date('2025-08-20').toISOString(),
  },
  {
    id: 'mock-srv-4',
    vehicle_id: 'mock-veh-2',
    user_id: 'mock-user-id-12345',
    service_date: '2025-03-05',
    odometer: 29800,
    service_type: 'Tuning',
    description: 'Hybrid battery health diagnostics and engine spark plug replacement',
    cost: 180.00,
    provider_name: 'Green Energy Auto Specialists',
    created_at: new Date('2025-03-05').toISOString(),
  },
  // Tesla Logs
  {
    id: 'mock-srv-5',
    vehicle_id: 'mock-veh-1',
    user_id: 'mock-user-id-12345',
    service_date: '2026-06-01',
    odometer: 23800,
    service_type: 'Inspection',
    description: 'Brake caliper cleaning, brake fluid moisture test, and cabin air filter replace',
    cost: 120.00,
    provider_name: 'Tesla Service Center',
    next_service_due_date: '2027-06-01',
    created_at: new Date('2026-06-01').toISOString(),
  },
  {
    id: 'mock-srv-6',
    vehicle_id: 'mock-veh-1',
    user_id: 'mock-user-id-12345',
    service_date: '2025-11-12',
    odometer: 15200,
    service_type: 'Maintenance',
    description: 'Tire rotation, balancing, and windshield washer fluid top-off',
    cost: 75.00,
    provider_name: 'Tesla Service Center',
    created_at: new Date('2025-11-12').toISOString(),
  }
];

export function useServices(vehicleId?: string) {
  const { user, isMockMode } = useAuth();
  const [services, setServices] = useState<ServiceHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchServices = async () => {
    if (!user) return;
    setLoading(true);
    setError(null);

    if (isMockMode) {
      const stored = localStorage.getItem(`mock_services_${user.id}`);
      let allServices: ServiceHistory[] = [];
      if (stored) {
        allServices = JSON.parse(stored);
      } else {
        localStorage.setItem(`mock_services_${user.id}`, JSON.stringify(DEFAULT_MOCK_SERVICES));
        allServices = DEFAULT_MOCK_SERVICES;
      }
      
      // Filter by vehicle if specified
      if (vehicleId) {
        setServices(allServices.filter(s => s.vehicle_id === vehicleId));
      } else {
        setServices(allServices);
      }
      setLoading(false);
      return;
    }

    if (!supabase) return;

    try {
      let query = supabase
        .from('service_history')
        .select('*')
        .order('service_date', { ascending: false });

      if (vehicleId) {
        query = query.eq('vehicle_id', vehicleId);
      }

      const { data, error } = await query;
      if (error) throw error;
      setServices(data || []);
    } catch (err: any) {
      console.error('Error fetching service history:', err);
      setError(err.message || 'Failed to fetch service history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, [user, vehicleId]);

  const addService = async (service: Omit<ServiceHistory, 'id' | 'user_id' | 'created_at'>) => {
    if (!user) return { data: null, error: new Error('User not logged in') };

    if (isMockMode) {
      const newService: ServiceHistory = {
        ...service,
        id: `mock-srv-${Date.now()}`,
        user_id: user.id,
        created_at: new Date().toISOString(),
      };
      
      const stored = localStorage.getItem(`mock_services_${user.id}`);
      const allServices: ServiceHistory[] = stored ? JSON.parse(stored) : DEFAULT_MOCK_SERVICES;
      const updated = [newService, ...allServices];
      localStorage.setItem(`mock_services_${user.id}`, JSON.stringify(updated));
      
      // Also update vehicle odometer if this service odometer is higher!
      updateVehicleOdometer(service.vehicle_id, service.odometer);

      // Create a matching general expense automatically!
      addServiceExpense(service.vehicle_id, service.service_date, service.cost, service.description, service.invoice_url);

      fetchServices(); // Refresh local list
      return { data: newService, error: null };
    }

    if (!supabase) return { data: null, error: new Error('Supabase not configured') };

    try {
      const { data, error } = await supabase
        .from('service_history')
        .insert([service])
        .select()
        .single();

      if (error) throw error;
      
      // Automatically add expense in Supabase
      await supabase.from('expenses').insert([{
        vehicle_id: service.vehicle_id,
        date: service.service_date,
        amount: service.cost,
        category: 'Maintenance',
        description: `Service Log: ${service.description}`,
        invoice_url: service.invoice_url
      }]);

      // Update vehicle odometer
      await supabase
        .from('vehicles')
        .update({ current_odometer: service.odometer })
        .eq('id', service.vehicle_id);

      setServices([data, ...services]);
      return { data, error: null };
    } catch (err: any) {
      return { data: null, error: err };
    }
  };

  const updateService = async (
    id: string,
    updates: Partial<Omit<ServiceHistory, 'id' | 'user_id' | 'created_at'>>
  ) => {
    if (!user) return { data: null, error: new Error('User not logged in') };

    if (isMockMode) {
      const stored = localStorage.getItem(`mock_services_${user.id}`);
      const allServices: ServiceHistory[] = stored ? JSON.parse(stored) : DEFAULT_MOCK_SERVICES;
      const updated = allServices.map((s) => (s.id === id ? { ...s, ...updates } : s));
      localStorage.setItem(`mock_services_${user.id}`, JSON.stringify(updated));
      
      fetchServices();
      return { data: updated.find((s) => s.id === id) || null, error: null };
    }

    if (!supabase) return { data: null, error: new Error('Supabase not configured') };

    try {
      const { data, error } = await supabase
        .from('service_history')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      setServices(services.map((s) => (s.id === id ? data : s)));
      return { data, error: null };
    } catch (err: any) {
      return { data: null, error: err };
    }
  };

  const deleteService = async (id: string) => {
    if (!user) return { error: new Error('User not logged in') };

    if (isMockMode) {
      const stored = localStorage.getItem(`mock_services_${user.id}`);
      const allServices: ServiceHistory[] = stored ? JSON.parse(stored) : DEFAULT_MOCK_SERVICES;
      const updated = allServices.filter((s) => s.id !== id);
      localStorage.setItem(`mock_services_${user.id}`, JSON.stringify(updated));
      
      fetchServices();
      return { error: null };
    }

    if (!supabase) return { error: new Error('Supabase not configured') };

    try {
      const { error } = await supabase.from('service_history').delete().eq('id', id);
      if (error) throw error;
      setServices(services.filter((s) => s.id !== id));
      return { error: null };
    } catch (err: any) {
      return { error: err };
    }
  };

  // Helper function to update vehicle odometer in mock mode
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

  // Helper to add associated expense
  const addServiceExpense = (vehId: string, date: string, cost: number, desc: string, invUrl?: string) => {
    const storedExp = localStorage.getItem(`mock_expenses_${user?.id}`);
    const expenses = storedExp ? JSON.parse(storedExp) : [];
    const newExpense = {
      id: `mock-exp-service-${Date.now()}`,
      vehicle_id: vehId,
      user_id: user?.id,
      date,
      amount: cost,
      category: 'Maintenance',
      description: `Service Log: ${desc}`,
      invoice_url: invUrl,
      created_at: new Date().toISOString()
    };
    localStorage.setItem(`mock_expenses_${user?.id}`, JSON.stringify([newExpense, ...expenses]));
  };

  return {
    services,
    loading,
    error,
    addService,
    updateService,
    deleteService,
    refetch: fetchServices,
  };
}
