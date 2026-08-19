import React, { useState } from 'react';
import { useReminders } from '../hooks/useReminders';
import type { MaintenanceReminder } from '../hooks/useReminders';
import { useVehicles } from '../hooks/useVehicles';
import { Bell, Trash2, Edit3, Plus, X, Search, Calendar, CheckSquare, Square } from 'lucide-react';

export default function Reminders() {
  const { vehicles } = useVehicles();
  const [selectedVehFilter, setSelectedVehFilter] = useState<string>('all');
  const [selectedStatusTab, setSelectedStatusTab] = useState<'All' | 'Pending' | 'Completed' | 'Overdue'>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const { reminders, addReminder, updateReminder, deleteReminder, toggleReminderStatus, loading } = useReminders(
    selectedVehFilter !== 'all' ? selectedVehFilter : undefined
  );

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingReminder, setEditingReminder] = useState<MaintenanceReminder | null>(null);

  // Form parameters
  const [vehicleId, setVehicleId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<'Service' | 'Insurance' | 'Pollution' | 'Repair' | 'Other'>('Service');
  const [dueDate, setDueDate] = useState('');
  const [dueOdometer, setDueOdometer] = useState<string>('');
  const [isRecurring, setIsRecurring] = useState(false);

  React.useEffect(() => {
    if (vehicles.length > 0 && !vehicleId) {
      setVehicleId(vehicles[0].id);
    }
  }, [vehicles, vehicleId]);

  const openAddForm = () => {
    setEditingReminder(null);
    setVehicleId(vehicles[0]?.id || '');
    setTitle('');
    setDescription('');
    setCategory('Service');
    setDueDate('');
    setDueOdometer('');
    setIsRecurring(false);
    setIsFormOpen(true);
  };

  const openEditForm = (rem: MaintenanceReminder) => {
    setEditingReminder(rem);
    setVehicleId(rem.vehicle_id);
    setTitle(rem.title);
    setDescription(rem.description || '');
    setCategory(rem.category);
    setDueDate(rem.due_date || '');
    setDueOdometer(rem.due_odometer?.toString() || '');
    setIsRecurring(rem.is_recurring);
    setIsFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vehicleId || !title || !category) return;

    const payload = {
      vehicle_id: vehicleId,
      title,
      description,
      category,
      due_date: dueDate || undefined,
      due_odometer: dueOdometer ? Number(dueOdometer) : undefined,
      status: 'Pending' as const,
      is_recurring: isRecurring,
      reminder_sent: false,
    };

    if (editingReminder) {
      await updateReminder(editingReminder.id, {
        ...payload,
        status: editingReminder.status,
      });
    } else {
      await addReminder(payload);
    }

    setIsFormOpen(false);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this reminder?')) {
      await deleteReminder(id);
    }
  };

  // Perform client side query and tab filters
  const filteredReminders = reminders.filter((rem) => {
    const matchesTab =
      selectedStatusTab === 'All' ||
      (selectedStatusTab === 'Pending' && rem.status === 'Pending') ||
      (selectedStatusTab === 'Completed' && rem.status === 'Completed') ||
      (selectedStatusTab === 'Overdue' && rem.status === 'Overdue');

    const matchesSearch =
      rem.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (rem.description || '').toLowerCase().includes(searchQuery.toLowerCase());

    return matchesTab && matchesSearch;
  });

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-foreground">Reminders & Alerts</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Keep track of oil shifts, policy updates, and compliance tests</p>
        </div>
        <button
          onClick={openAddForm}
          disabled={vehicles.length === 0}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold hover:opacity-95 text-xs shadow-md shadow-primary/20 transition-all disabled:opacity-55"
        >
          <Plus className="w-4 h-4" /> Add Reminder
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row gap-4 bg-card p-4 rounded-2xl border border-border shadow-2xs">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search reminders title, details..."
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground"
          />
        </div>

        <select
          value={selectedVehFilter}
          onChange={(e) => setSelectedVehFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none text-xs text-foreground"
        >
          <option value="all">All Vehicles</option>
          {vehicles.map((v) => (
            <option key={v.id} value={v.id}>
              {v.make} {v.model}
            </option>
          ))}
        </select>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex gap-2.5 border-b border-border/80 pb-2">
        {['All', 'Pending', 'Overdue', 'Completed'].map((tab) => (
          <button
            key={tab}
            onClick={() => setSelectedStatusTab(tab as any)}
            className={`px-4.5 py-2 rounded-xl text-xs font-bold transition-all ${
              selectedStatusTab === tab
                ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/15'
                : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Grid List view */}
      {loading ? (
        <div className="py-20 text-center text-xs text-muted-foreground font-semibold">Loading reminder checklist...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredReminders.map((rem) => {
            const veh = vehicles.find((v) => v.id === rem.vehicle_id);
            return (
              <div
                key={rem.id}
                className={`bg-card border rounded-3xl p-6 shadow-sm flex flex-col justify-between relative group hover:shadow-md transition-all ${
                  rem.status === 'Overdue'
                    ? 'border-rose-500/20 bg-rose-500/[0.02]'
                    : 'border-border bg-card'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between">
                    <button
                      onClick={() => toggleReminderStatus(rem.id, rem.status)}
                      className="p-1 text-muted-foreground hover:text-foreground transition-colors"
                      aria-label="Toggle completed reminder checkmark"
                    >
                      {rem.status === 'Completed' ? (
                        <CheckSquare className="w-5.5 h-5.5 text-emerald-500" />
                      ) : (
                        <Square className="w-5.5 h-5.5 text-muted-foreground/60 hover:text-primary" />
                      )}
                    </button>

                    <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => openEditForm(rem)}
                        className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-secondary rounded-lg transition-all"
                        aria-label="Edit reminder details"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(rem.id)}
                        className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg transition-all"
                        aria-label="Delete reminder entry"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <h3 className={`font-bold text-base leading-tight text-foreground ${rem.status === 'Completed' ? 'line-through text-muted-foreground/80' : ''}`}>
                      {rem.title}
                    </h3>
                    <span className="text-3xs text-muted-foreground block font-semibold uppercase tracking-wider mt-1 leading-none">
                      {veh ? `${veh.make} ${veh.model}` : 'Unknown Car'}
                    </span>
                  </div>

                  <p className={`text-2xs text-muted-foreground leading-relaxed ${rem.status === 'Completed' ? 'opacity-65' : ''}`}>
                    {rem.description || 'No additional details provided.'}
                  </p>

                  <div className="space-y-2 pt-2 text-xs border-t border-border/40">
                    {rem.due_date && (
                      <div className="flex justify-between items-center text-3xs">
                        <span className="text-muted-foreground flex items-center gap-1"><Calendar className="w-3 h-3" /> Due Date</span>
                        <span className={`font-bold ${rem.status === 'Overdue' ? 'text-rose-500' : 'text-foreground'}`}>{rem.due_date}</span>
                      </div>
                    )}
                    {rem.due_odometer && (
                      <div className="flex justify-between items-center text-3xs">
                        <span className="text-muted-foreground">Due Odometer</span>
                        <span className="font-bold text-foreground">{rem.due_odometer.toLocaleString()} km</span>
                      </div>
                    )}
                    <div className="flex justify-between items-center text-3xs">
                      <span className="text-muted-foreground">Type</span>
                      <span className="px-2 py-0.5 rounded-full bg-secondary/80 text-[9px] font-extrabold uppercase tracking-wide text-foreground">
                        {rem.category}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {filteredReminders.length === 0 && (
            <div className="col-span-full py-16 text-center border-2 border-dashed border-border rounded-3xl bg-secondary/15 flex flex-col items-center justify-center space-y-3.5">
              <Bell className="w-8 h-8 text-muted-foreground animate-bounce" />
              <div className="space-y-0.5">
                <span className="font-bold text-sm block">No Reminders Found</span>
                <span className="text-xs text-muted-foreground block">You are up to date! Add an alert if you need reminders for insurance, registration, or checkups.</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Form Modal */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card w-full max-w-md border border-border rounded-3xl p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setIsFormOpen(false)}
              className="absolute top-4 right-4 p-1 rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-extrabold text-lg mb-4 text-foreground">
              {editingReminder ? 'Modify Reminder Alert' : 'Create Maintenance Reminder'}
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-2xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">Select Vehicle</label>
                <select
                  required
                  value={vehicleId}
                  onChange={(e) => setVehicleId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground"
                >
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.make} {v.model} ({v.license_plate})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-2xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">Reminder Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Engine Oil Change, Pollution Certificate..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground"
                />
              </div>

              <div>
                <label className="text-2xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">Description / Notes</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Additional servicing info or custom checklists..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground h-16 resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-2xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">Category</label>
                  <select
                    required
                    value={category}
                    onChange={(e: any) => setCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground"
                  >
                    <option value="Service">Service</option>
                    <option value="Insurance">Insurance</option>
                    <option value="Pollution">Pollution</option>
                    <option value="Repair">Repair</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="text-2xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">Due Odometer (km)</label>
                  <input
                    type="number"
                    min="0"
                    value={dueOdometer}
                    onChange={(e) => setDueOdometer(e.target.value)}
                    placeholder="e.g. 55000"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground"
                  />
                </div>
              </div>

              <div>
                <label className="text-2xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">Due Date</label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground"
                />
              </div>

              <div className="flex items-center gap-2.5 py-2">
                <input
                  type="checkbox"
                  id="recurring"
                  checked={isRecurring}
                  onChange={(e) => setIsRecurring(e.target.checked)}
                  className="rounded border-border text-primary focus:ring-primary h-4 w-4"
                />
                <label htmlFor="recurring" className="text-xs font-semibold text-foreground select-none cursor-pointer">
                  Make reminder recurring (e.g. annually or every 8000km)
                </label>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-primary text-primary-foreground font-bold hover:opacity-95 rounded-xl text-xs mt-6 shadow-md shadow-primary/20 transition-all"
              >
                Log Reminder Alert
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
