import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

export interface Booking {
  id: string;
  user_id: string;
  vehicle_id?: string;
  service_type: 'Maintenance' | 'Repair' | 'Inspection' | 'Tuning' | 'General Checkup';
  booking_date: string;
  booking_time: string;
  status: 'Pending' | 'Confirmed' | 'Completed' | 'Cancelled';
  notes?: string;
  created_at: string;
  updated_at: string;
  profiles?: {
    full_name: string;
    phone: string;
  };
  vehicles?: {
    make: string;
    model: string;
    year: number;
    license_plate: string;
  };
}

const DEFAULT_MOCK_BOOKINGS: Booking[] = [
  {
    id: 'mock-bk-1',
    user_id: 'mock-user-id-12345',
    vehicle_id: 'mock-veh-2',
    service_type: 'Maintenance',
    booking_date: '2026-07-15',
    booking_time: '10:00 AM',
    status: 'Confirmed',
    notes: 'Regular engine diagnostics and fluids check.',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    vehicles: {
      make: 'Toyota',
      model: 'RAV4 Hybrid',
      year: 2021,
      license_plate: 'ECO-DRVR'
    },
    profiles: {
      full_name: 'Alex Rider',
      phone: '+1 (555) 019-9000'
    }
  },
  {
    id: 'mock-bk-2',
    user_id: 'mock-user-id-12345',
    vehicle_id: 'mock-veh-1',
    service_type: 'Inspection',
    booking_date: '2026-07-20',
    booking_time: '02:00 PM',
    status: 'Pending',
    notes: 'Brake calipers cleaning inspection.',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    vehicles: {
      make: 'Tesla',
      model: 'Model Y',
      year: 2023,
      license_plate: 'EV-CLEAN'
    },
    profiles: {
      full_name: 'Alex Rider',
      phone: '+1 (555) 019-9000'
    }
  }
];

export function useBookings() {
  const { user, profile, isMockMode } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchBookings = async () => {
    if (!user) return;
    setLoading(true);
    setError(null);

    if (isMockMode) {
      const stored = localStorage.getItem('mock_bookings_global');
      let allBookings: Booking[] = [];
      if (stored) {
        allBookings = JSON.parse(stored);
      } else {
        localStorage.setItem('mock_bookings_global', JSON.stringify(DEFAULT_MOCK_BOOKINGS));
        allBookings = DEFAULT_MOCK_BOOKINGS;
      }

      if (profile?.is_admin) {
        setBookings(allBookings);
      } else {
        setBookings(allBookings.filter(b => b.user_id === user.id));
      }
      setLoading(false);
      return;
    }

    if (!supabase) return;

    try {
      let query = supabase
        .from('bookings')
        .select(`
          *,
          profiles (full_name, phone),
          vehicles (make, model, year, license_plate)
        `)
        .order('booking_date', { ascending: true });

      // If NOT admin, filter queries by user_id to respect RLS
      if (!profile?.is_admin) {
        query = query.eq('user_id', user.id);
      }

      const { data, error } = await query;
      if (error) throw error;
      setBookings(data || []);
    } catch (err: any) {
      console.error('Error fetching bookings:', err);
      setError(err.message || 'Failed to fetch bookings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, [user, profile]);

  const addBooking = async (booking: {
    vehicle_id?: string;
    service_type: Booking['service_type'];
    booking_date: string;
    booking_time: string;
    notes?: string;
  }) => {
    if (!user) return { data: null, error: new Error('User not logged in') };

    if (isMockMode) {
      // Get vehicle specs for mock listing
      let vehicleDetails = undefined;
      if (booking.vehicle_id) {
        const storedVeh = localStorage.getItem(`mock_vehicles_${user.id}`);
        const vehiclesList = storedVeh ? JSON.parse(storedVeh) : [];
        const matchedVeh = vehiclesList.find((v: any) => v.id === booking.vehicle_id);
        if (matchedVeh) {
          vehicleDetails = {
            make: matchedVeh.make,
            model: matchedVeh.model,
            year: matchedVeh.year,
            license_plate: matchedVeh.license_plate
          };
        }
      }

      const newBooking: Booking = {
        ...booking,
        id: `mock-bk-${Date.now()}`,
        user_id: user.id,
        status: 'Pending',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        profiles: {
          full_name: profile?.full_name || 'Valued Driver',
          phone: profile?.phone || ''
        },
        vehicles: vehicleDetails
      };

      const stored = localStorage.getItem('mock_bookings_global');
      const allBookings = stored ? JSON.parse(stored) : DEFAULT_MOCK_BOOKINGS;
      const updated = [...allBookings, newBooking];
      localStorage.setItem('mock_bookings_global', JSON.stringify(updated));

      // Update local state
      if (profile?.is_admin) {
        setBookings(updated);
      } else {
        setBookings(updated.filter(b => b.user_id === user.id));
      }

      return { data: newBooking, error: null };
    }

    if (!supabase) return { data: null, error: new Error('Supabase client uninitialized') };

    try {
      const { data, error } = await supabase
        .from('bookings')
        .insert([{ ...booking, user_id: user.id }])
        .select(`
          *,
          profiles (full_name, phone),
          vehicles (make, model, year, license_plate)
        `)
        .single();

      if (error) throw error;
      setBookings([...bookings, data]);
      return { data, error: null };
    } catch (err: any) {
      return { data: null, error: err };
    }
  };

  const updateBookingStatus = async (
    id: string,
    status: Booking['status']
  ) => {
    if (!user) return { data: null, error: new Error('User not logged in') };

    if (isMockMode) {
      const stored = localStorage.getItem('mock_bookings_global');
      const allBookings: Booking[] = stored ? JSON.parse(stored) : DEFAULT_MOCK_BOOKINGS;
      const updated = allBookings.map((b) => 
        b.id === id ? { ...b, status, updated_at: new Date().toISOString() } : b
      );
      localStorage.setItem('mock_bookings_global', JSON.stringify(updated));

      if (profile?.is_admin) {
        setBookings(updated);
      } else {
        setBookings(updated.filter(b => b.user_id === user.id));
      }
      return { data: updated.find(b => b.id === id) || null, error: null };
    }

    if (!supabase) return { data: null, error: new Error('Supabase client uninitialized') };

    try {
      const { data, error } = await supabase
        .from('bookings')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select(`
          *,
          profiles (full_name, phone),
          vehicles (make, model, year, license_plate)
        `)
        .single();

      if (error) throw error;
      setBookings(bookings.map((b) => (b.id === id ? data : b)));
      return { data, error: null };
    } catch (err: any) {
      return { data: null, error: err };
    }
  };

  const deleteBooking = async (id: string) => {
    if (!user) return { error: new Error('User not logged in') };

    if (isMockMode) {
      const stored = localStorage.getItem('mock_bookings_global');
      const allBookings: Booking[] = stored ? JSON.parse(stored) : DEFAULT_MOCK_BOOKINGS;
      const updated = allBookings.filter((b) => b.id !== id);
      localStorage.setItem('mock_bookings_global', JSON.stringify(updated));

      if (profile?.is_admin) {
        setBookings(updated);
      } else {
        setBookings(updated.filter(b => b.user_id === user.id));
      }
      return { error: null };
    }

    if (!supabase) return { error: new Error('Supabase client uninitialized') };

    try {
      const { error } = await supabase.from('bookings').delete().eq('id', id);
      if (error) throw error;
      setBookings(bookings.filter((b) => b.id !== id));
      return { error: null };
    } catch (err: any) {
      return { error: err };
    }
  };

  return {
    bookings,
    loading,
    error,
    addBooking,
    updateBookingStatus,
    deleteBooking,
    refetch: fetchBookings,
  };
}
