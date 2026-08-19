import React, { useState } from 'react';
import { useFuelLogs } from '../hooks/useFuelLogs';
import type { FuelLog } from '../hooks/useFuelLogs';
import { useVehicles } from '../hooks/useVehicles';
import { Trash2, Edit3, Plus, X, Search, Calendar } from 'lucide-react';

export default function FuelLogsView() {
  const { vehicles } = useVehicles();
  const [selectedVehFilter, setSelectedVehFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const { fuelLogs, addFuelLog, updateFuelLog, deleteFuelLog, loading } = useFuelLogs(
    selectedVehFilter !== 'all' ? selectedVehFilter : undefined
  );

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingLog, setEditingLog] = useState<FuelLog | null>(null);

  // Form parameters
  const [vehicleId, setVehicleId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [odometer, setOdometer] = useState<number>(0);
  const [liters, setLiters] = useState<number>(0);
  const [cost, setCost] = useState<number>(0);
  const [fullTank, setFullTank] = useState(true);
  const [location, setLocation] = useState('');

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
    setLiters(0);
    setCost(0);
    setFullTank(true);
    setLocation('');
    setIsFormOpen(true);
  };

  const openEditForm = (log: FuelLog) => {
    setEditingLog(log);
    setVehicleId(log.vehicle_id);
    setDate(log.date);
    setOdometer(log.odometer);
    setLiters(Number(log.fuel_amount_liters));
    setCost(Number(log.cost));
    setFullTank(log.full_tank);
    setLocation(log.location || '');
    setIsFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vehicleId || !date || !odometer || !liters || !cost) return;

    const payload = {
      vehicle_id: vehicleId,
      date,
      odometer: Number(odometer),
      fuel_amount_liters: Number(liters),
      cost: Number(cost),
      full_tank: fullTank,
      location,
    };

    if (editingLog) {
      await updateFuelLog(editingLog.id, payload);
    } else {
      await addFuelLog(payload);
    }

    setIsFormOpen(false);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this fuel log? The associated expense entry will also be removed.')) {
      await deleteFuelLog(id);
    }
  };

  // Perform search filter
  const filteredLogs = fuelLogs.filter((log) => {
    const matchesSearch = (log.location || '').toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-foreground">Fuel Logs</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Track mileage, refills, and calculate fuel efficiency trends</p>
        </div>
        <button
          onClick={openAddForm}
          disabled={vehicles.length === 0}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold hover:opacity-95 text-xs shadow-md shadow-primary/20 transition-all disabled:opacity-55"
        >
          <Plus className="w-4 h-4" /> Log Fuel Refill
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-4 bg-card p-4 rounded-2xl border border-border shadow-2xs">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search gas stations or locations..."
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

      {/* Main Table view */}
      {loading ? (
        <div className="py-20 text-center text-xs text-muted-foreground font-semibold">Loading fuel entries...</div>
      ) : (
        <div className="bg-card border border-border rounded-3xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-secondary/40 border-b border-border text-muted-foreground font-semibold text-2xs uppercase tracking-wider">
                  <th className="px-6 py-4">Vehicle</th>
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4">Odometer</th>
                  <th className="px-6 py-4">Fuel Amount</th>
                  <th className="px-6 py-4">Refill Cost</th>
                  <th className="px-6 py-4">Gas Station</th>
                  <th className="px-6 py-4">Full Tank</th>
                  <th className="px-6 py-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60 text-xs">
                {filteredLogs.map((log) => {
                  const veh = vehicles.find((v) => v.id === log.vehicle_id);
                  return (
                    <tr key={log.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/35 transition-colors">
                      <td className="px-6 py-4 font-bold text-foreground whitespace-nowrap">
                        {veh ? `${veh.make} ${veh.model}` : 'Unknown Vehicle'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-1 text-foreground leading-none">
                          <Calendar className="w-3.5 h-3.5 text-muted-foreground" /> {log.date}
                        </div>
                      </td>
                      <td className="px-6 py-4 font-semibold whitespace-nowrap">
                        {log.odometer.toLocaleString()} km
                      </td>
                      <td className="px-6 py-4 font-medium whitespace-nowrap">
                        {log.fuel_amount_liters} Liters
                      </td>
                      <td className="px-6 py-4 font-extrabold text-foreground whitespace-nowrap">
                        ${Number(log.cost).toFixed(2)}
                      </td>
                      <td className="px-6 py-4 text-muted-foreground whitespace-nowrap">
                        {log.location || 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            log.full_tank
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                              : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          {log.full_tank ? 'Yes' : 'Partial'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => openEditForm(log)}
                            className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-secondary rounded-lg transition-all"
                            aria-label="Edit fuel log"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(log.id)}
                            className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg transition-all"
                            aria-label="Delete fuel log"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {filteredLogs.length === 0 && (
                  <tr>
                    <td colSpan={8} className="text-center py-16 text-muted-foreground font-medium bg-secondary/5">
                      No fuel log records found. Register a refill stop to compute vehicle mileage curves!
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
              {editingLog ? 'Edit Fuel Entry' : 'Log Refill Activity'}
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
                  <label className="text-2xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">Fill Date</label>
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
                  <label className="text-2xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">Fuel Volume (Liters)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    min="0"
                    value={liters}
                    onChange={(e) => setLiters(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground"
                  />
                </div>
                <div>
                  <label className="text-2xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">Refill Cost ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    min="0"
                    value={cost}
                    onChange={(e) => setCost(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground"
                  />
                </div>
              </div>

              <div>
                <label className="text-2xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">Gas Station / Location</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Shell, Chevron, Exxon Station..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground"
                />
              </div>

              <div className="flex items-center gap-2.5 py-2">
                <input
                  type="checkbox"
                  id="fullTank"
                  checked={fullTank}
                  onChange={(e) => setFullTank(e.target.checked)}
                  className="rounded border-border text-primary focus:ring-primary h-4 w-4"
                />
                <label htmlFor="fullTank" className="text-xs font-semibold text-foreground select-none cursor-pointer">
                  Filled to Full Capacity (Full Tank)
                </label>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-primary text-primary-foreground font-bold hover:opacity-95 rounded-xl text-xs mt-6 shadow-md shadow-primary/20 transition-all"
              >
                Log Refill Stop
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
