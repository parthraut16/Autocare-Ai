import React, { useState } from 'react';
import { useVehicles } from '../hooks/useVehicles';
import type { Vehicle } from '../hooks/useVehicles';
import { Car, Trash2, Edit3, Plus, X, ShieldAlert, BadgeInfo } from 'lucide-react';

const getVehicleImage = (make: string, model: string) => {
  const mk = make.toLowerCase();
  const md = model.toLowerCase();
  if (mk.includes('tesla') || md.includes('model y')) {
    return '/images/tesla_model_y.png';
  }
  if (mk.includes('toyota') || md.includes('rav4')) {
    return '/images/toyota_rav4.png';
  }
  return '/images/default_car.png';
};

export default function Vehicles() {
  const { vehicles, addVehicle, updateVehicle, deleteVehicle, error } = useVehicles();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);

  // Form states
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState<number>(new Date().getFullYear());
  const [licensePlate, setLicensePlate] = useState('');
  const [vin, setVin] = useState('');
  const [odometer, setOdometer] = useState<number>(0);
  const [color, setColor] = useState('');

  const openAddForm = () => {
    setEditingVehicle(null);
    setMake('');
    setModel('');
    setYear(new Date().getFullYear());
    setLicensePlate('');
    setVin('');
    setOdometer(0);
    setColor('');
    setIsFormOpen(true);
  };

  const openEditForm = (veh: Vehicle) => {
    setEditingVehicle(veh);
    setMake(veh.make);
    setModel(veh.model);
    setYear(veh.year);
    setLicensePlate(veh.license_plate);
    setVin(veh.vin);
    setOdometer(veh.current_odometer);
    setColor(veh.primary_color);
    setIsFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!make || !model || !year) return;

    const payload = {
      make,
      model,
      year,
      license_plate: licensePlate,
      vin,
      current_odometer: odometer,
      primary_color: color,
    };

    if (editingVehicle) {
      await updateVehicle(editingVehicle.id, payload);
    } else {
      await addVehicle(payload);
    }

    setIsFormOpen(false);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this vehicle? All related fuel logs, service history, and expense records will be deleted.')) {
      await deleteVehicle(id);
    }
  };

  return (
    <div className="space-y-6 text-left">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-foreground">My Garage</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Manage and view diagnostic records for your vehicles</p>
        </div>
        <button
          onClick={openAddForm}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold hover:opacity-95 text-xs shadow-md shadow-primary/20 transition-all"
        >
          <Plus className="w-4 h-4" /> Add Vehicle
        </button>
      </div>

      {error && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-xl text-xs flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Grid of Vehicles */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {vehicles.map((veh) => (
          <div
            key={veh.id}
            className="bg-card border border-border rounded-3xl p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between relative group overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-primary/5 to-indigo-500/5 rounded-bl-full pointer-events-none" />
            
            <div className="space-y-4">
              {/* Vehicle Image Header */}
              <div className="h-40 w-full overflow-hidden rounded-2xl relative bg-slate-900 border border-border/20">
                <img
                  src={getVehicleImage(veh.make, veh.model)}
                  alt={`${veh.make} ${veh.model}`}
                  className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
              </div>

              <div className="flex items-start justify-between">
                <div className="p-3 bg-secondary/80 rounded-2xl text-primary">
                  <Car className="w-6 h-6" />
                </div>
                <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => openEditForm(veh)}
                    className="p-2 text-muted-foreground hover:text-foreground hover:bg-secondary rounded-lg transition-all"
                    aria-label="Edit vehicle parameters"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(veh.id)}
                    className="p-2 text-rose-500 hover:bg-rose-500/10 rounded-lg transition-all"
                    aria-label="Delete vehicle record"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div>
                <h3 className="font-extrabold text-lg text-foreground leading-tight">
                  {veh.year} {veh.make} {veh.model}
                </h3>
                <span className="text-2xs text-muted-foreground font-semibold uppercase tracking-wider block mt-0.5">
                  Plate: {veh.license_plate || 'N/A'}
                </span>
              </div>

              <div className="space-y-2 pt-2 text-xs">
                <div className="flex justify-between border-b border-border/40 pb-1.5">
                  <span className="text-muted-foreground">Odometer</span>
                  <span className="font-bold text-foreground">{veh.current_odometer.toLocaleString()} km</span>
                </div>
                <div className="flex justify-between border-b border-border/40 pb-1.5">
                  <span className="text-muted-foreground">VIN</span>
                  <span className="font-mono text-[10px] text-foreground font-semibold">{veh.vin || 'N/A'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Color</span>
                  <span className="font-bold text-foreground">{veh.primary_color || 'N/A'}</span>
                </div>
              </div>
            </div>
          </div>
        ))}

        {vehicles.length === 0 && (
          <div className="col-span-full py-16 text-center border-2 border-dashed border-border rounded-3xl bg-secondary/15 flex flex-col items-center justify-center space-y-3.5">
            <BadgeInfo className="w-8 h-8 text-muted-foreground" />
            <div className="space-y-0.5">
              <span className="font-bold text-sm block">No Vehicles Added Yet</span>
              <span className="text-xs text-muted-foreground block">Click "Add Vehicle" to register your first car in the garage.</span>
            </div>
          </div>
        )}
      </div>

      {/* Form Dialog Modal */}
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
              {editingVehicle ? 'Edit Vehicle Parameters' : 'Add New Vehicle'}
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-2xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">Make</label>
                  <input
                    type="text"
                    required
                    value={make}
                    onChange={(e) => setMake(e.target.value)}
                    placeholder="Toyota"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground"
                  />
                </div>
                <div>
                  <label className="text-2xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">Model</label>
                  <input
                    type="text"
                    required
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="RAV4"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-2xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">Model Year</label>
                  <input
                    type="number"
                    required
                    min="1900"
                    max={new Date().getFullYear() + 1}
                    value={year}
                    onChange={(e) => setYear(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground"
                  />
                </div>
                <div>
                  <label className="text-2xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">Primary Color</label>
                  <input
                    type="text"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    placeholder="Metallic Gray"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground"
                  />
                </div>
              </div>

              <div>
                <label className="text-2xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">License Plate</label>
                <input
                  type="text"
                  value={licensePlate}
                  onChange={(e) => setLicensePlate(e.target.value)}
                  placeholder="ABC-1234"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground"
                />
              </div>

              <div>
                <label className="text-2xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">VIN (Vehicle Identification Number)</label>
                <input
                  type="text"
                  value={vin}
                  onChange={(e) => setVin(e.target.value)}
                  placeholder="17-Digit Vehicle VIN"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground font-mono"
                />
              </div>

              <div>
                <label className="text-2xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">Current Odometer (km)</label>
                <input
                  type="number"
                  min="0"
                  value={odometer}
                  onChange={(e) => setOdometer(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-primary text-primary-foreground font-bold hover:opacity-95 rounded-xl text-xs mt-6 shadow-md shadow-primary/20 transition-all"
              >
                Save Vehicle Specs
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
