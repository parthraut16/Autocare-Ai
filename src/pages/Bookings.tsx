import React, { useState } from 'react';
import { useBookings } from '../hooks/useBookings';
import { useVehicles } from '../hooks/useVehicles';
import { Calendar, Clock, AlertCircle, CheckCircle, FileText, Trash2, ShieldAlert } from 'lucide-react';

export default function Bookings() {
  const { bookings, loading, error, addBooking, updateBookingStatus } = useBookings();
  const { vehicles } = useVehicles();

  // Form states
  const [vehicleId, setVehicleId] = useState('');
  const [serviceType, setServiceType] = useState<'Maintenance' | 'Repair' | 'Inspection' | 'Tuning' | 'General Checkup'>('General Checkup');
  const [bookingDate, setBookingDate] = useState('');
  const [bookingTime, setBookingTime] = useState('09:00 AM');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const timeSlots = [
    '09:00 AM',
    '10:00 AM',
    '11:00 AM',
    '12:00 PM',
    '01:00 PM',
    '02:00 PM',
    '03:00 PM',
    '04:00 PM',
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSuccessMsg(null);

    if (!bookingDate) {
      setFormError('Please select a preferred date for the appointment.');
      return;
    }

    const todayStr = new Date().toISOString().split('T')[0];
    if (bookingDate < todayStr) {
      setFormError('Appointment date cannot be in the past.');
      return;
    }

    const { error: submitError } = await addBooking({
      vehicle_id: vehicleId || undefined,
      service_type: serviceType,
      booking_date: bookingDate,
      booking_time: bookingTime,
      notes: notes.trim() || undefined,
    });

    if (submitError) {
      setFormError(submitError.message || 'Failed to submit booking.');
    } else {
      setSuccessMsg('Your appointment request was submitted successfully! Standard approval is confirmed within 2 hours.');
      setVehicleId('');
      setServiceType('General Checkup');
      setBookingDate('');
      setBookingTime('09:00 AM');
      setNotes('');
    }
  };

  const handleCancelBooking = async (id: string) => {
    if (confirm('Are you sure you want to cancel this booking request?')) {
      await updateBookingStatus(id, 'Cancelled');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Pending':
        return <span className="px-2.5 py-1 rounded-full text-3xs font-black uppercase bg-amber-500/10 text-amber-500 border border-amber-500/20">Pending Approval</span>;
      case 'Confirmed':
        return <span className="px-2.5 py-1 rounded-full text-3xs font-black uppercase bg-blue-500/10 text-blue-500 border border-blue-500/20">Confirmed</span>;
      case 'Completed':
        return <span className="px-2.5 py-1 rounded-full text-3xs font-black uppercase bg-green-500/10 text-green-500 border border-green-500/20">Completed</span>;
      case 'Cancelled':
        return <span className="px-2.5 py-1 rounded-full text-3xs font-black uppercase bg-rose-500/10 text-rose-500 border border-rose-500/20">Cancelled</span>;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6 text-left max-w-7xl mx-auto">
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight text-foreground">Service Bookings</h2>
        <p className="text-xs text-muted-foreground mt-0.5">Schedule repairs, custom tuning, and inspections in our premium workshops</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Book Appointment Form */}
        <div className="bg-card border border-border rounded-3xl p-6 shadow-sm space-y-4 lg:col-span-1">
          <h3 className="font-extrabold text-base text-foreground flex items-center gap-2">
            <Calendar className="w-5 h-5 text-primary" /> Book Service Appointment
          </h3>

          {formError && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 dark:text-emerald-400 rounded-xl text-xs flex items-center gap-2">
              <CheckCircle className="w-4 h-4 flex-shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="text-2xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">Select Vehicle (Optional)</label>
              <select
                value={vehicleId}
                onChange={(e) => setVehicleId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground"
              >
                <option value="">No specific vehicle (General service)</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.year} {v.make} {v.model} ({v.license_plate})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-2xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">Service Required</label>
              <select
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value as any)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground"
              >
                <option value="General Checkup">General Diagnostic Checkup</option>
                <option value="Maintenance">Regular Scheduled Maintenance</option>
                <option value="Repair">System Diagnostic & Repair</option>
                <option value="Inspection">Safety / Pollution Inspection</option>
                <option value="Tuning">Performance ECU Tuning</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-2xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">Preferred Date</label>
                <input
                  type="date"
                  required
                  value={bookingDate}
                  onChange={(e) => setBookingDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground"
                />
              </div>

              <div>
                <label className="text-2xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">Time Slot</label>
                <select
                  value={bookingTime}
                  onChange={(e) => setBookingTime(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground"
                >
                  {timeSlots.map((slot) => (
                    <option key={slot} value={slot}>{slot}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-2xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">Details & Special Instructions</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Mention any issues, noises, or custom specifications..."
                rows={3}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground resize-none"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-primary text-primary-foreground font-bold hover:opacity-95 rounded-xl text-xs shadow-md shadow-primary/20 transition-all flex justify-center items-center gap-2"
            >
              <Clock className="w-4 h-4" /> Request Appointment
            </button>
          </form>
        </div>

        {/* Bookings History */}
        <div className="lg:col-span-2 bg-card border border-border rounded-3xl p-6 shadow-sm flex flex-col justify-between">
          <div className="space-y-4">
            <h3 className="font-extrabold text-base text-foreground flex items-center gap-2">
              <FileText className="w-5 h-5 text-indigo-500" /> Booking History & Approvals
            </h3>

            {error && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-xl text-xs flex items-center gap-2">
                <ShieldAlert className="w-4 h-4" />
                <span>{error}</span>
              </div>
            )}

            {loading ? (
              <div className="py-20 text-center flex flex-col items-center justify-center gap-3">
                <Clock className="w-8 h-8 animate-spin text-muted-foreground" />
                <span className="text-xs text-muted-foreground font-semibold">Loading booking schedules...</span>
              </div>
            ) : bookings.length === 0 ? (
              <div className="py-20 text-center border border-dashed border-border rounded-2xl bg-secondary/10 flex flex-col items-center justify-center space-y-2">
                <Calendar className="w-8 h-8 text-muted-foreground" />
                <div className="space-y-0.5">
                  <span className="font-bold text-xs block text-foreground">No Bookings Found</span>
                  <span className="text-2xs text-muted-foreground block">You haven't scheduled any appointments yet.</span>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border text-muted-foreground font-bold uppercase tracking-wider text-[10px] pb-3">
                      <th className="pb-3 pr-2">Date & Time</th>
                      <th className="pb-3 px-2">Vehicle</th>
                      <th className="pb-3 px-2">Service Type</th>
                      <th className="pb-3 px-2">Status</th>
                      <th className="pb-3 px-2">Notes</th>
                      <th className="pb-3 pl-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookings.map((bk) => (
                      <tr key={bk.id} className="border-b border-border/40 hover:bg-secondary/15 transition-colors">
                        <td className="py-3.5 pr-2 font-bold text-foreground">
                          <span className="block">{bk.booking_date}</span>
                          <span className="text-muted-foreground text-[10px] font-medium block mt-0.5">{bk.booking_time}</span>
                        </td>
                        <td className="py-3.5 px-2 text-foreground font-medium">
                          {bk.vehicles ? (
                            <>
                              <span className="block">{bk.vehicles.year} {bk.vehicles.make}</span>
                              <span className="text-muted-foreground text-[10px] uppercase font-mono block mt-0.5">{bk.vehicles.license_plate}</span>
                            </>
                          ) : (
                            <span className="text-muted-foreground italic">General</span>
                          )}
                        </td>
                        <td className="py-3.5 px-2">
                          <span className="font-bold text-foreground">{bk.service_type}</span>
                        </td>
                        <td className="py-3.5 px-2">
                          {getStatusBadge(bk.status)}
                        </td>
                        <td className="py-3.5 px-2 max-w-[180px] truncate text-muted-foreground font-medium" title={bk.notes}>
                          {bk.notes || <span className="italic opacity-60">No instructions</span>}
                        </td>
                        <td className="py-3.5 pl-2 text-right">
                          {(bk.status === 'Pending' || bk.status === 'Confirmed') && (
                            <button
                              onClick={() => handleCancelBooking(bk.id)}
                              className="p-2 text-rose-500 hover:bg-rose-500/10 rounded-lg transition-all"
                              title="Cancel Request"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
