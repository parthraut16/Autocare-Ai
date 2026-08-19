import { useState } from 'react';
import { useBookings } from '../hooks/useBookings';
import { useAuth } from '../context/AuthContext';
import { ShieldCheck, Calendar, Clock, Check, X, AlertOctagon, User, Phone, Car, Search, Filter } from 'lucide-react';

export default function AdminPanel() {
  const { profile } = useAuth();
  const { bookings, loading, error, updateBookingStatus } = useBookings();

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Pending' | 'Confirmed' | 'Completed' | 'Cancelled'>('All');

  // Verify Admin role
  if (!profile?.is_admin) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto space-y-4">
        <div className="p-4 bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-full">
          <AlertOctagon className="w-10 h-10" />
        </div>
        <div className="space-y-1">
          <h2 className="text-xl font-extrabold text-foreground">Access Denied</h2>
          <p className="text-xs text-muted-foreground">
            Your account does not possess administrator permissions. Please contact security or login as an administrator to access the service bookings registry.
          </p>
        </div>
      </div>
    );
  }

  // Calculate statistics
  const totalBookings = bookings.length;
  const pendingBookings = bookings.filter(b => b.status === 'Pending').length;
  const confirmedBookings = bookings.filter(b => b.status === 'Confirmed').length;
  const completedBookings = bookings.filter(b => b.status === 'Completed').length;

  // Filtered Bookings
  const filteredBookings = bookings.filter(b => {
    // Status filter
    if (statusFilter !== 'All' && b.status !== statusFilter) return false;

    // Search query matches customer name, make, model or license plate
    const q = searchTerm.toLowerCase();
    const customerName = b.profiles?.full_name?.toLowerCase() || '';
    const phone = b.profiles?.phone?.toLowerCase() || '';
    const make = b.vehicles?.make?.toLowerCase() || '';
    const model = b.vehicles?.model?.toLowerCase() || '';
    const plate = b.vehicles?.license_plate?.toLowerCase() || '';

    return customerName.includes(q) || phone.includes(q) || make.includes(q) || model.includes(q) || plate.includes(q);
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Pending':
        return 'text-amber-500 bg-amber-500/10 border-amber-500/20';
      case 'Confirmed':
        return 'text-blue-500 bg-blue-500/10 border-blue-500/20';
      case 'Completed':
        return 'text-green-500 bg-green-500/10 border-green-500/20';
      case 'Cancelled':
        return 'text-rose-500 bg-rose-500/10 border-rose-500/20';
      default:
        return 'text-slate-500 bg-slate-500/10 border-slate-500/20';
    }
  };

  return (
    <div className="space-y-8 text-left max-w-7xl mx-auto">
      {/* Title */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
            <ShieldCheck className="w-7 h-7 text-primary" /> Admin Command Dashboard
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">Approve, update, and manage vehicle service bookings across the organization</p>
        </div>
      </div>

      {/* KPI Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Requests', val: totalBookings, color: 'text-foreground', bg: 'from-slate-500/5 to-slate-500/10 border-border' },
          { label: 'Pending Approval', val: pendingBookings, color: 'text-amber-500', bg: 'from-amber-500/5 to-amber-500/10 border-amber-500/20' },
          { label: 'Confirmed Appointments', val: confirmedBookings, color: 'text-blue-500', bg: 'from-blue-500/5 to-blue-500/10 border-blue-500/20' },
          { label: 'Completed Jobs', val: completedBookings, color: 'text-green-500', bg: 'from-green-500/5 to-green-500/10 border-green-500/20' },
        ].map((kpi, idx) => (
          <div key={idx} className={`p-5 rounded-2xl border bg-gradient-to-br ${kpi.bg} shadow-xs`}>
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{kpi.label}</span>
            <div className={`text-3xl font-black mt-2 ${kpi.color}`}>{kpi.val}</div>
          </div>
        ))}
      </div>

      {/* Manage bookings */}
      <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-4">
        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-4 justify-between items-center pb-2 border-b border-border/40">
          <h3 className="font-extrabold text-base text-foreground flex items-center gap-2 mr-auto">
            <Calendar className="w-5 h-5 text-indigo-500" /> Active Schedule Registry
          </h3>

          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            {/* Search */}
            <div className="relative w-full md:w-60">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search name, phone, plate..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground"
              />
            </div>

            {/* Filter Dropdown */}
            <div className="flex items-center gap-2 border border-border rounded-xl px-3 py-2 bg-slate-50 dark:bg-slate-900 text-xs w-full md:w-auto">
              <Filter className="w-4 h-4 text-muted-foreground" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="bg-transparent border-0 font-bold focus:ring-0 focus:outline-none text-foreground py-0"
              >
                <option value="All">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Confirmed">Confirmed</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
          </div>
        </div>

        {/* Bookings table */}
        {error && (
          <div className="p-4 bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-xl text-xs">
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-20 text-center flex flex-col items-center justify-center gap-3">
            <Clock className="w-8 h-8 animate-spin text-muted-foreground" />
            <span className="text-xs text-muted-foreground font-semibold">Syncing bookings catalog...</span>
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="py-20 text-center border border-dashed border-border rounded-2xl bg-secondary/15 flex flex-col items-center justify-center space-y-2">
            <Calendar className="w-8 h-8 text-muted-foreground" />
            <div className="space-y-0.5">
              <span className="font-bold text-xs block text-foreground">No Records Found</span>
              <span className="text-2xs text-muted-foreground block">No booked appointments match the search or filter criteria.</span>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-border text-muted-foreground font-bold uppercase tracking-wider text-[10px] pb-3">
                  <th className="pb-3 pr-2">Date & Time</th>
                  <th className="pb-3 px-2">Customer Info</th>
                  <th className="pb-3 px-2">Vehicle Details</th>
                  <th className="pb-3 px-2">Service Type</th>
                  <th className="pb-3 px-2">Status</th>
                  <th className="pb-3 px-2">Customer Notes</th>
                  <th className="pb-3 pl-2 text-right">Administrative Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredBookings.map((bk) => (
                  <tr key={bk.id} className="border-b border-border/40 hover:bg-secondary/15 transition-colors">
                    <td className="py-3.5 pr-2 font-bold text-foreground">
                      <span className="block">{bk.booking_date}</span>
                      <span className="text-muted-foreground text-[10px] font-medium block mt-0.5">{bk.booking_time}</span>
                    </td>
                    <td className="py-3.5 px-2 text-foreground">
                      <div className="flex flex-col">
                        <span className="font-bold flex items-center gap-1">
                          <User className="w-3.5 h-3.5 text-muted-foreground" /> {bk.profiles?.full_name || 'Anonymous User'}
                        </span>
                        {bk.profiles?.phone && (
                          <span className="text-[10px] text-muted-foreground font-medium flex items-center gap-1 mt-0.5">
                            <Phone className="w-3 h-3 text-muted-foreground" /> {bk.profiles.phone}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-2 text-foreground font-medium">
                      {bk.vehicles ? (
                        <div className="flex flex-col">
                          <span className="font-bold flex items-center gap-1">
                            <Car className="w-3.5 h-3.5 text-muted-foreground" /> {bk.vehicles.year} {bk.vehicles.make} {bk.vehicles.model}
                          </span>
                          <span className="text-[10px] uppercase font-mono font-semibold text-muted-foreground mt-0.5">Plate: {bk.vehicles.license_plate}</span>
                        </div>
                      ) : (
                        <span className="text-muted-foreground italic">General / No Vehicle</span>
                      )}
                    </td>
                    <td className="py-3.5 px-2">
                      <span className="font-bold text-foreground">{bk.service_type}</span>
                    </td>
                    <td className="py-3.5 px-2">
                      <span className={`px-2.5 py-1 rounded-full text-3xs font-black uppercase border ${getStatusColor(bk.status)}`}>
                        {bk.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-2 max-w-[180px] truncate text-muted-foreground font-medium" title={bk.notes}>
                      {bk.notes || <span className="italic opacity-60">No custom notes</span>}
                    </td>
                    <td className="py-3.5 pl-2 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {bk.status === 'Pending' && (
                          <button
                            onClick={() => updateBookingStatus(bk.id, 'Confirmed')}
                            className="p-1.5 rounded-lg bg-blue-500/10 text-blue-500 hover:bg-blue-500 hover:text-white transition-all"
                            title="Confirm Booking"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                        )}
                        {bk.status === 'Confirmed' && (
                          <button
                            onClick={() => updateBookingStatus(bk.id, 'Completed')}
                            className="p-1.5 rounded-lg bg-green-500/10 text-green-500 hover:bg-green-500 hover:text-white transition-all"
                            title="Mark Completed"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                        )}
                        {bk.status !== 'Completed' && bk.status !== 'Cancelled' && (
                          <button
                            onClick={() => updateBookingStatus(bk.id, 'Cancelled')}
                            className="p-1.5 rounded-lg bg-rose-500/10 text-rose-500 hover:bg-rose-500 hover:text-white transition-all"
                            title="Cancel Booking"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                        {(bk.status === 'Completed' || bk.status === 'Cancelled') && (
                          <span className="text-2xs text-muted-foreground italic font-medium pr-2">Archived</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
