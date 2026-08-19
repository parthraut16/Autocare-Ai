import React, { useState } from 'react';
import { useServices } from '../hooks/useServices';
import type { ServiceHistory } from '../hooks/useServices';
import { useVehicles } from '../hooks/useVehicles';
import { Trash2, Edit3, Plus, X, Search, Filter, Calendar } from 'lucide-react';

export default function ServiceLogs() {
  const { vehicles } = useVehicles();
  const [selectedVehFilter, setSelectedVehFilter] = useState<string>('all');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const { services, addService, updateService, deleteService, loading } = useServices(
    selectedVehFilter !== 'all' ? selectedVehFilter : undefined
  );

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingLog, setEditingLog] = useState<ServiceHistory | null>(null);

  // Form parameters
  const [vehicleId, setVehicleId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [odometer, setOdometer] = useState<number>(0);
  const [type, setType] = useState<'Maintenance' | 'Repair' | 'Inspection' | 'Tuning'>('Maintenance');
  const [description, setDescription] = useState('');
  const [cost, setCost] = useState<number>(0);
  const [provider, setProvider] = useState('');
  const [nextDueOdo, setNextDueOdo] = useState<string>('');
  const [nextDueDate, setNextDueDate] = useState<string>('');

  // Automatically pre-fill vehicle ID if available
  React.useEffect(() => {
    if (vehicles.length > 0 && !vehicleId) {
      setVehicleId(vehicles[0].id);
    }
  }, [vehicles, vehicleId]);

  const openAddForm = () => {
    setEditingLog(null);
    setVehicleId(vehicles[0]?.id || '');
    setDate(new Date().toISOString().split('T')[0]);
    setOdometer(vehicles.find(v => v.id === vehicleId)?.current_odometer || 0);
    setType('Maintenance');
    setDescription('');
    setCost(0);
    setProvider('');
    setNextDueOdo('');
    setNextDueDate('');
    setIsFormOpen(true);
  };

  const openEditForm = (log: ServiceHistory) => {
    setEditingLog(log);
    setVehicleId(log.vehicle_id);
    setDate(log.service_date);
    setOdometer(log.odometer);
    setType(log.service_type);
    setDescription(log.description);
    setCost(Number(log.cost));
    setProvider(log.provider_name || '');
    setNextDueOdo(log.next_service_due_odometer?.toString() || '');
    setNextDueDate(log.next_service_due_date || '');
    setIsFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vehicleId || !date || !odometer || !description) return;

    const payload = {
      vehicle_id: vehicleId,
      service_date: date,
      odometer: Number(odometer),
      service_type: type,
      description,
      cost: Number(cost),
      provider_name: provider,
      next_service_due_odometer: nextDueOdo ? Number(nextDueOdo) : undefined,
      next_service_due_date: nextDueDate || undefined,
    };

    if (editingLog) {
      await updateService(editingLog.id, payload);
    } else {
      await addService(payload);
    }

    setIsFormOpen(false);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this service record? The associated expense entry will also be removed.')) {
      await deleteService(id);
    }
  };

  // Perform client side search and type filters
  const filteredServices = services.filter((srv) => {
    const matchesType = selectedTypeFilter === 'all' || srv.service_type === selectedTypeFilter;
    const matchesSearch =
      srv.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (srv.provider_name || '').toLowerCase().includes(searchQuery.toLowerCase());
    return matchesType && matchesSearch;
  });

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-foreground">Service History</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Logs of all maintenance, tuneups, and repairs</p>
        </div>
        <button
          onClick={openAddForm}
          disabled={vehicles.length === 0}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold hover:opacity-95 text-xs shadow-md shadow-primary/20 transition-all disabled:opacity-55"
        >
          <Plus className="w-4 h-4" /> Log Service Action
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
            placeholder="Search mechanics, notes, filters..."
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground"
          />
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-muted-foreground" />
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

          <select
            value={selectedTypeFilter}
            onChange={(e) => setSelectedTypeFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none text-xs text-foreground"
          >
            <option value="all">All Service Types</option>
            <option value="Maintenance">Maintenance</option>
            <option value="Repair">Repair</option>
            <option value="Inspection">Inspection</option>
            <option value="Tuning">Tuning</option>
          </select>
        </div>
      </div>

      {/* Main Table view */}
      {loading ? (
        <div className="py-20 text-center text-xs text-muted-foreground font-semibold">Loading service histories...</div>
      ) : (
        <div className="bg-card border border-border rounded-3xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-secondary/40 border-b border-border text-muted-foreground font-semibold text-2xs uppercase tracking-wider">
                  <th className="px-6 py-4">Vehicle</th>
                  <th className="px-6 py-4">Service Details</th>
                  <th className="px-6 py-4">Type</th>
                  <th className="px-6 py-4">Odometer</th>
                  <th className="px-6 py-4">Cost</th>
                  <th className="px-6 py-4">Provider</th>
                  <th className="px-6 py-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60 text-xs">
                {filteredServices.map((srv) => {
                  const veh = vehicles.find((v) => v.id === srv.vehicle_id);
                  return (
                    <tr key={srv.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/35 transition-colors">
                      <td className="px-6 py-4 font-bold text-foreground whitespace-nowrap">
                        {veh ? `${veh.make} ${veh.model}` : 'Unknown Vehicle'}
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-semibold text-foreground">{srv.description}</div>
                        <div className="text-3xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
                          <Calendar className="w-3 h-3" /> {srv.service_date}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`px-2.5 py-1 rounded-full text-3xs font-extrabold uppercase tracking-wide ${
                            srv.service_type === 'Maintenance'
                              ? 'bg-primary/10 text-primary'
                              : srv.service_type === 'Repair'
                              ? 'bg-rose-500/10 text-rose-500'
                              : srv.service_type === 'Inspection'
                              ? 'bg-cyan-500/10 text-cyan-500'
                              : 'bg-amber-500/10 text-amber-500'
                          }`}
                        >
                          {srv.service_type}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-semibold whitespace-nowrap">
                        {srv.odometer.toLocaleString()} km
                      </td>
                      <td className="px-6 py-4 font-extrabold text-foreground whitespace-nowrap">
                        ${Number(srv.cost).toFixed(2)}
                      </td>
                      <td className="px-6 py-4 text-muted-foreground whitespace-nowrap">
                        {srv.provider_name || 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => openEditForm(srv)}
                            className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-secondary rounded-lg transition-all"
                            aria-label="Edit service log"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(srv.id)}
                            className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg transition-all"
                            aria-label="Delete service log"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {filteredServices.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center py-16 text-muted-foreground font-medium bg-secondary/5">
                      No service records found. Log your first tune-up or scan an invoice!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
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
              {editingLog ? 'Edit Service Record' : 'Log Vehicle Service'}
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

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-2xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">Service Date</label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground"
                  />
                </div>
                <div>
                  <label className="text-2xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">Odometer (km)</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={odometer}
                    onChange={(e) => setOdometer(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-2xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">Service Category</label>
                  <select
                    required
                    value={type}
                    onChange={(e: any) => setType(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground"
                  >
                    <option value="Maintenance">Maintenance</option>
                    <option value="Repair">Repair</option>
                    <option value="Inspection">Inspection</option>
                    <option value="Tuning">Tuning</option>
                  </select>
                </div>
                <div>
                  <label className="text-2xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">Service Cost ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={cost}
                    onChange={(e) => setCost(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground"
                  />
                </div>
              </div>

              <div>
                <label className="text-2xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">Service description & notes</label>
                <input
                  type="text"
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Full synthetic oil swap, air filter replacements..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground"
                />
              </div>

              <div>
                <label className="text-2xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">Service Provider / Workshop</label>
                <input
                  type="text"
                  value={provider}
                  onChange={(e) => setProvider(e.target.value)}
                  placeholder="Toyota Service Center"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground"
                />
              </div>

              <div className="pt-2 border-t border-border mt-4">
                <span className="text-[10px] font-bold uppercase tracking-widest text-primary block mb-2">Setup Next Due Milestone (Optional)</span>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-3xs font-semibold text-muted-foreground block mb-0.5">Due Date</label>
                    <input
                      type="date"
                      value={nextDueDate}
                      onChange={(e) => setNextDueDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground"
                    />
                  </div>
                  <div>
                    <label className="text-3xs font-semibold text-muted-foreground block mb-0.5">Due Odometer (km)</label>
                    <input
                      type="number"
                      min="0"
                      value={nextDueOdo}
                      onChange={(e) => setNextDueOdo(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-primary text-primary-foreground font-bold hover:opacity-95 rounded-xl text-xs mt-6 shadow-md shadow-primary/20 transition-all"
              >
                Save Service Log
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
