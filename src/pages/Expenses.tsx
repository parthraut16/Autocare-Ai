import React, { useState } from 'react';
import { useExpenses } from '../hooks/useExpenses';
import type { Expense } from '../hooks/useExpenses';
import { useVehicles } from '../hooks/useVehicles';
import { Trash2, Edit3, Plus, X, Search, Calendar, Download, Tag } from 'lucide-react';

export default function Expenses() {
  const { vehicles } = useVehicles();
  const [selectedVehFilter, setSelectedVehFilter] = useState<string>('all');
  const [selectedCatFilter, setSelectedCatFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const { expenses, addExpense, updateExpense, deleteExpense, loading } = useExpenses(
    selectedVehFilter !== 'all' ? selectedVehFilter : undefined
  );

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  // Form parameters
  const [vehicleId, setVehicleId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [amount, setAmount] = useState<number>(0);
  const [category, setCategory] = useState<'Fuel' | 'Maintenance' | 'Insurance' | 'Tax/Registration' | 'Accessories' | 'Other'>('Other');
  const [description, setDescription] = useState('');

  React.useEffect(() => {
    if (vehicles.length > 0 && !vehicleId) {
      setVehicleId(vehicles[0].id);
    }
  }, [vehicles, vehicleId]);

  const openAddForm = () => {
    setEditingExpense(null);
    setVehicleId(vehicles[0]?.id || '');
    setDate(new Date().toISOString().split('T')[0]);
    setAmount(0);
    setCategory('Other');
    setDescription('');
    setIsFormOpen(true);
  };

  const openEditForm = (exp: Expense) => {
    setEditingExpense(exp);
    setVehicleId(exp.vehicle_id || '');
    setDate(exp.date);
    setAmount(Number(exp.amount));
    setCategory(exp.category);
    setDescription(exp.description || '');
    setIsFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !category) return;

    const payload = {
      vehicle_id: vehicleId || undefined,
      date,
      amount: Number(amount),
      category,
      description,
    };

    if (editingExpense) {
      await updateExpense(editingExpense.id, payload);
    } else {
      await addExpense(payload);
    }

    setIsFormOpen(false);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this expense record?')) {
      await deleteExpense(id);
    }
  };

  // Perform search filters
  const filteredExpenses = expenses.filter((exp) => {
    const matchesCat = selectedCatFilter === 'all' || exp.category === selectedCatFilter;
    const matchesSearch = (exp.description || '').toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  // Export to CSV utility
  const exportToCSV = () => {
    const headers = ['Date', 'Vehicle', 'Category', 'Description', 'Amount'];
    const rows = filteredExpenses.map((exp) => {
      const veh = vehicles.find((v) => v.id === exp.vehicle_id);
      return [
        exp.date,
        veh ? `${veh.make} ${veh.model}` : 'General',
        exp.category,
        `"${(exp.description || '').replace(/"/g, '""')}"`,
        exp.amount,
      ];
    });

    const csvContent = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `autocare_expenses_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-foreground">Expenses Ledger</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Categorized record of all auto-related costs</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={exportToCSV}
            disabled={filteredExpenses.length === 0}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border bg-card text-foreground font-bold hover:bg-secondary text-xs transition-all disabled:opacity-55"
          >
            <Download className="w-4 h-4" /> Export Ledger
          </button>
          <button
            onClick={openAddForm}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold hover:opacity-95 text-xs shadow-md shadow-primary/20 transition-all"
          >
            <Plus className="w-4 h-4" /> Record Expense
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row gap-4 bg-card p-4 rounded-2xl border border-border shadow-2xs">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search notes, categories..."
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground"
          />
        </div>

        <div className="flex flex-wrap gap-3">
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

          <select
            value={selectedCatFilter}
            onChange={(e) => setSelectedCatFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none text-xs text-foreground"
          >
            <option value="all">All Categories</option>
            <option value="Fuel">Fuel / Energy</option>
            <option value="Maintenance">Maintenance</option>
            <option value="Insurance">Insurance</option>
            <option value="Tax/Registration">Tax / Registration</option>
            <option value="Accessories">Accessories</option>
            <option value="Other">Other</option>
          </select>
        </div>
      </div>

      {/* Main Table view */}
      {loading ? (
        <div className="py-20 text-center text-xs text-muted-foreground font-semibold">Loading cost sheets...</div>
      ) : (
        <div className="bg-card border border-border rounded-3xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-secondary/40 border-b border-border text-muted-foreground font-semibold text-2xs uppercase tracking-wider">
                  <th className="px-6 py-4">Vehicle</th>
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4">Category</th>
                  <th className="px-6 py-4">Description</th>
                  <th className="px-6 py-4">Amount</th>
                  <th className="px-6 py-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60 text-xs">
                {filteredExpenses.map((exp) => {
                  const veh = vehicles.find((v) => v.id === exp.vehicle_id);
                  return (
                    <tr key={exp.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/35 transition-colors">
                      <td className="px-6 py-4 font-bold text-foreground whitespace-nowrap">
                        {veh ? `${veh.make} ${veh.model}` : 'General / Unallocated'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 text-foreground leading-none">
                          <Calendar className="w-3.5 h-3.5 text-muted-foreground" /> {exp.date}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-3xs font-extrabold uppercase tracking-wide bg-secondary text-foreground">
                          <Tag className="w-2.5 h-2.5 text-primary" /> {exp.category}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-medium text-foreground">
                        {exp.description || 'No notes.'}
                      </td>
                      <td className="px-6 py-4 font-black text-foreground whitespace-nowrap">
                        ${Number(exp.amount).toFixed(2)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => openEditForm(exp)}
                            className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-secondary rounded-lg transition-all"
                            aria-label="Edit expense log"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(exp.id)}
                            className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg transition-all"
                            aria-label="Delete expense log"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {filteredExpenses.length === 0 && (
                  <tr>
                    <td colSpan={6} className="text-center py-16 text-muted-foreground font-medium bg-secondary/5">
                      No expense logs found. Add transactions manually or sync logs automatically.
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
              {editingExpense ? 'Modify Expense Record' : 'Record Transaction'}
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-2xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">Select Vehicle (Optional)</label>
                <select
                  value={vehicleId}
                  onChange={(e) => setVehicleId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground"
                >
                  <option value="">General (No specific vehicle)</option>
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.make} {v.model} ({v.license_plate})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-2xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">Transaction Date</label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground"
                  />
                </div>
                <div>
                  <label className="text-2xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">Cost Amount ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    min="0.01"
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground"
                  />
                </div>
              </div>

              <div>
                <label className="text-2xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">Expense Category</label>
                <select
                  required
                  value={category}
                  onChange={(e: any) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground"
                >
                  <option value="Fuel">Fuel / Energy</option>
                  <option value="Maintenance">Maintenance</option>
                  <option value="Insurance">Insurance</option>
                  <option value="Tax/Registration">Tax / Registration</option>
                  <option value="Accessories">Accessories</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="text-2xs font-bold uppercase tracking-wider text-muted-foreground block mb-1">Description / Notes</label>
                <input
                  type="text"
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Car wash, parking subscription, battery terminal cleaning..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/30 text-xs text-foreground"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-primary text-primary-foreground font-bold hover:opacity-95 rounded-xl text-xs mt-6 shadow-md shadow-primary/20 transition-all"
              >
                Log Cost Record
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
