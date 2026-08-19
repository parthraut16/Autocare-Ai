import React, { useState, useEffect } from 'react';

import { useVehicles } from '../hooks/useVehicles';
import type { Vehicle } from '../hooks/useVehicles';
import { useServices } from '../hooks/useServices';
import { useFuelLogs } from '../hooks/useFuelLogs';
import { useExpenses } from '../hooks/useExpenses';
import { useReminders } from '../hooks/useReminders';
import { useDashboardStats } from '../hooks/useDashboardStats';
import { queryGroqChat, analyzeImageWithGroq, fileToBase64 } from '../lib/groq';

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


// Recharts imports
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';

// UI icons
import {
  Car,
  TrendingUp,
  AlertOctagon,
  Sparkles,
  Camera,
  Bot,
  Send,
  Loader,
  Fuel,
  Wrench,
  CheckCircle2,
  Calendar
} from 'lucide-react';

export default function Dashboard() {
  // Custom database hooks
  const { vehicles, loading: vehLoading } = useVehicles();
  const { services, addService, refetch: refetchServices } = useServices();
  const { fuelLogs } = useFuelLogs();
  const { expenses, refetch: refetchExpenses } = useExpenses();
  const { reminders, toggleReminderStatus } = useReminders();

  // State for selected vehicle
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);

  // Auto-select first vehicle on load
  useEffect(() => {
    if (vehicles.length > 0 && !selectedVehicle) {
      setSelectedVehicle(vehicles[0]);
    }
  }, [vehicles, selectedVehicle]);

  // Compute dashboard metrics
  const stats = useDashboardStats(selectedVehicle, expenses, fuelLogs, services, reminders);

  // Vision scanner upload states
  const [scanType, setScanType] = useState<'warning' | 'invoice' | 'odometer' | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<any>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  // AI Chat Assistant state
  const [chatMessages, setChatMessages] = useState<Array<{ role: 'user' | 'assistant' | 'system'; content: string }>>([
    {
      role: 'assistant',
      content: "Hello! I'm your AutoCare AI assistant. Ask me questions about dashboard warning signs, unusual car noises, service timelines, or generic maintenance guides!"
    }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  // AI service prediction state
  const [aiPredictions, setAiPredictions] = useState<Array<{ item: string; dueInKm: number; reason: string }>>([]);
  const [loadingPredictions, setLoadingPredictions] = useState(false);

  // Trigger AI predictions fetch
  useEffect(() => {
    async function fetchPredictions() {
      if (!selectedVehicle) return;
      setLoadingPredictions(true);
      try {
        const prompt = `Based on the following vehicle: Make ${selectedVehicle.make}, Model ${selectedVehicle.model}, Year ${selectedVehicle.year}, Odometer ${selectedVehicle.current_odometer} km. Predict 3 upcoming maintenance checklist requirements. Return ONLY a valid JSON object matching the format: {"predictions": [{"item": "string", "dueInKm": number, "reason": "string"}]}`;
        const res = await queryGroqChat([{ role: 'user', content: prompt }], true);
        const parsed = JSON.parse(res);
        setAiPredictions(parsed.predictions || []);
      } catch (err) {
        console.error('Error fetching predictions:', err);
      } finally {
        setLoadingPredictions(false);
      }
    }
    fetchPredictions();
  }, [selectedVehicle]);

  // Handle Chat assistant query
  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userMsg = chatInput;
    setChatInput('');
    const newMsgs = [...chatMessages, { role: 'user' as const, content: userMsg }];
    setChatMessages(newMsgs);
    setChatLoading(true);

    try {
      const response = await queryGroqChat([
        {
          role: 'system',
          content: "You are a professional mechanical advisor and diagnostic assistant. Be helpful, concise, and explain engineering terms in simple language. If referencing warning lights, specify their urgency level."
        },
        ...newMsgs
      ]);
      setChatMessages([...newMsgs, { role: 'assistant', content: response }]);
    } catch (err) {
      console.error('Error with chat assistant:', err);
    } finally {
      setChatLoading(false);
    }
  };

  // Handle Vision scan files
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onload = () => setImagePreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const executeVisionScan = async () => {
    if (!selectedFile || !selectedVehicle) return;
    setScanning(true);
    setScanResult(null);

    try {
      const base64 = await fileToBase64(selectedFile);
      let prompt = '';

      if (scanType === 'warning') {
        prompt = `Analyze this dashboard warning light image. Explain in plain english what the symbol represents, its level of urgency (Low, Medium, High), and a recommended maintenance action. Return a JSON object formatted as: {"lightName": "Engine Hot", "severity": "High", "explanation": "string details", "recommendedActions": ["step 1", "step 2"], "prefillDescription": "string context"}`;
      } else if (scanType === 'invoice') {
        prompt = `Analyze this auto repair invoice. Extract: 1. Service date, 2. Current odometer reading, 3. Total cost, 4. Extracted services listed as an array of items with service type ('Maintenance', 'Repair', 'Inspection', 'Tuning') and price. Return a JSON object formatted as: {"providerName": "shop", "serviceDate": "YYYY-MM-DD", "odometer": number, "totalCost": number, "extractedServices": [{"type": "Maintenance", "description": "oil change", "cost": number}]}`;
      } else if (scanType === 'odometer') {
        prompt = `Identify and read the current mileage/odometer value in this dashboard cluster photo. Return a JSON object formatted as: {"odometer": number, "confidence": number, "explanation": "string"}`;
      }

      const res = await analyzeImageWithGroq(base64, prompt, true);
      const parsed = JSON.parse(res);
      setScanResult(parsed);
    } catch (error) {
      console.error('Error scanning document with Vision:', error);
    } finally {
      setScanning(false);
    }
  };

  // Pre-fill form from scan outcome
  const applyScanPrefill = async () => {
    if (!scanResult || !selectedVehicle) return;

    if (scanType === 'invoice') {
      // Create service logs and expense logs based on data
      for (const service of (scanResult.extractedServices || [])) {
        await addService({
          vehicle_id: selectedVehicle.id,
          service_date: scanResult.serviceDate || new Date().toISOString().split('T')[0],
          odometer: Number(scanResult.odometer) || selectedVehicle.current_odometer,
          service_type: service.type,
          description: service.description,
          cost: Number(service.cost),
          provider_name: scanResult.providerName,
        });
      }
      refetchServices();
      refetchExpenses();
    } else if (scanType === 'odometer') {
      // Update vehicle odometer
      const updatedOdo = Number(scanResult.odometer);
      if (updatedOdo > selectedVehicle.current_odometer) {
        // Normally updates db vehicle table, hook updates it
        // We will simulate it via the service record logic or updating vehicles in mock mode
        // For simple flow, let's log a basic checkup service with this mileage!
        await addService({
          vehicle_id: selectedVehicle.id,
          service_date: new Date().toISOString().split('T')[0],
          odometer: updatedOdo,
          service_type: 'Inspection',
          description: 'Odometer Camera scan mileage update',
          cost: 0,
          provider_name: 'Camera Auto Scan'
        });
        refetchServices();
      }
    }

    // Reset scanner states
    setScanType(null);
    setScanResult(null);
    setSelectedFile(null);
    setImagePreview(null);
  };

  // Pie chart colors
  const CHART_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#3b82f6', '#ec4899', '#8b5cf6'];

  if (vehLoading) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-4">
        <Loader className="w-10 h-10 animate-spin text-primary" />
        <span className="text-sm text-muted-foreground font-semibold">Loading your telemetry dashboard...</span>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Top Section: Selector and Warnings Scanner */}
      <div className="flex flex-col lg:flex-row gap-6 justify-between items-start lg:items-center bg-card p-6 rounded-3xl border border-border shadow-sm">
        <div className="space-y-1">
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Select Active Tracking</span>
          <div className="flex items-center gap-4">
            {selectedVehicle ? (
              <div className="w-14 h-10 overflow-hidden rounded-lg bg-slate-900 border border-border/40 flex-shrink-0">
                <img
                  src={getVehicleImage(selectedVehicle.make, selectedVehicle.model)}
                  alt={`${selectedVehicle.make} ${selectedVehicle.model}`}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="p-2.5 bg-secondary/80 rounded-xl text-primary flex-shrink-0">
                <Car className="w-5 h-5" />
              </div>
            )}
            <div className="flex flex-col">
              <select
                value={selectedVehicle?.id || ''}
                onChange={(e) => {
                  const found = vehicles.find((v) => v.id === e.target.value);
                  if (found) setSelectedVehicle(found);
                }}
                className="bg-transparent border-0 font-bold text-lg md:text-xl text-foreground focus:ring-0 cursor-pointer pr-8 py-0 focus:outline-none"
              >
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.year} {v.make} {v.model} ({v.license_plate})
                  </option>
                ))}
                {vehicles.length === 0 && <option>No Vehicles Tracked</option>}
              </select>
            </div>
          </div>
        </div>

        {/* AI Scanner quick buttons */}
        {selectedVehicle && (
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => { setScanType('warning'); setScanResult(null); }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 text-xs font-bold transition-all border border-amber-500/20"
            >
              <AlertOctagon className="w-4 h-4" /> Diagnose Warning Lights
            </button>
            <button
              onClick={() => { setScanType('invoice'); setScanResult(null); }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary/10 text-primary hover:bg-primary/20 text-xs font-bold transition-all border border-primary/20"
            >
              <Camera className="w-4 h-4" /> Scan Repair Invoice
            </button>
            <button
              onClick={() => { setScanType('odometer'); setScanResult(null); }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 hover:bg-cyan-500/20 text-xs font-bold transition-all border border-cyan-500/20"
            >
              <TrendingUp className="w-4 h-4" /> Scan Odometer Reading
            </button>
          </div>
        )}
      </div>

      {/* Vision upload overlay panel */}
      {scanType && (
        <div className="p-6 bg-card border-2 border-dashed border-primary/30 rounded-3xl space-y-6 relative animate-fade-in shadow-md">
          <button
            onClick={() => { setScanType(null); setSelectedFile(null); setImagePreview(null); }}
            className="absolute top-4 right-4 text-xs font-semibold text-muted-foreground hover:text-foreground"
          >
            Cancel
          </button>

          <h3 className="font-bold text-lg flex items-center gap-2 text-foreground capitalize">
            <Sparkles className="w-5 h-5 text-indigo-500" />
            Scan {scanType} with Groq Vision
          </h3>

          <div className="flex flex-col md:flex-row gap-6 items-center">
            {/* File Upload Field */}
            <div className="w-full md:w-1/2 flex flex-col items-center justify-center p-6 border border-border bg-secondary/20 rounded-2xl relative">
              {imagePreview ? (
                <div className="relative w-full max-h-48 rounded-xl overflow-hidden border border-border">
                  <img src={imagePreview} alt="Upload preview" className="w-full h-full object-contain" />
                </div>
              ) : (
                <div className="text-center py-6">
                  <Camera className="w-10 h-10 text-muted-foreground mx-auto mb-2" />
                  <p className="text-xs text-muted-foreground mb-4">Click to browse or drop image files here</p>
                </div>
              )}
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
            </div>

            {/* Results/Action Block */}
            <div className="w-full md:w-1/2 space-y-4 text-left">
              {selectedFile && (
                <div className="text-xs text-muted-foreground">
                  File Selected: <strong>{selectedFile.name}</strong> ({(selectedFile.size / 1024).toFixed(1)} KB)
                </div>
              )}

              {scanning ? (
                <div className="flex items-center gap-3 text-sm text-primary font-semibold py-4">
                  <Loader className="w-5 h-5 animate-spin" />
                  Analyzing image using Llama Vision model...
                </div>
              ) : scanResult ? (
                <div className="space-y-3.5 bg-slate-50 dark:bg-slate-900 p-4 rounded-xl border border-border text-xs leading-relaxed max-h-52 overflow-y-auto">
                  {scanType === 'warning' && (
                    <>
                      <div className="font-bold text-sm text-amber-500">{scanResult.lightName} (Severity: {scanResult.severity})</div>
                      <p className="mt-1">{scanResult.explanation}</p>
                      <div className="mt-2 font-bold">Recommended Steps:</div>
                      <ul className="list-disc pl-4 space-y-1">
                        {scanResult.recommendedActions?.map((act: string, i: number) => <li key={i}>{act}</li>)}
                      </ul>
                    </>
                  )}
                  {scanType === 'invoice' && (
                    <>
                      <div className="font-bold text-sm text-primary">{scanResult.providerName}</div>
                      <div>Date: {scanResult.serviceDate} | Odometer: {scanResult.odometer} km</div>
                      <div className="font-bold text-emerald-500 text-sm mt-1">Total Extracted Cost: ${scanResult.totalCost}</div>
                      <div className="mt-2 font-bold">Extracted Checklist:</div>
                      <ul className="list-disc pl-4 space-y-1">
                        {scanResult.extractedServices?.map((srv: any, i: number) => (
                          <li key={i}>{srv.type} - {srv.description} (${srv.cost})</li>
                        ))}
                      </ul>
                    </>
                  )}
                  {scanType === 'odometer' && (
                    <>
                      <div className="font-bold text-sm text-cyan-500">Odometer Scan Successful</div>
                      <div className="text-lg font-black mt-1">{scanResult.odometer?.toLocaleString()} km</div>
                      <p className="mt-1 text-muted-foreground">Detected with confidence rating: {(scanResult.confidence * 100).toFixed(0)}%</p>
                    </>
                  )}
                </div>
              ) : (
                <button
                  onClick={executeVisionScan}
                  disabled={!selectedFile}
                  className="px-6 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold hover:opacity-90 disabled:opacity-50 text-xs shadow-md shadow-primary/20"
                >
                  Analyze Photo
                </button>
              )}

              {scanResult && (
                <div className="flex gap-2">
                  <button
                    onClick={applyScanPrefill}
                    className="px-5 py-2 rounded-xl bg-emerald-500 text-white font-bold hover:bg-emerald-600 text-xs shadow-sm"
                  >
                    Confirm & Save to Logs
                  </button>
                  <button
                    onClick={() => { setScanResult(null); setSelectedFile(null); setImagePreview(null); }}
                    className="px-5 py-2 rounded-xl bg-secondary text-foreground hover:bg-muted-foreground/10 text-xs"
                  >
                    Discard Scan
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Row 1: KPI Stats & AI Predictions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Health Score Card */}
        <div className="bg-card p-6 rounded-3xl border border-border shadow-sm flex flex-col justify-between items-center text-center relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-primary/10 to-indigo-500/10 rounded-bl-full pointer-events-none" />
          <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground self-start">AI Health Index</h4>

          <div className="my-4 relative flex items-center justify-center">
            {/* Simple circular gauge visualization */}
            <svg className="w-32 h-32 transform -rotate-90">
              <circle cx="64" cy="64" r="50" className="stroke-slate-100 dark:stroke-slate-900 fill-transparent" strokeWidth="8" />
              <circle
                cx="64"
                cy="64"
                r="50"
                className={`fill-transparent transition-all duration-1000 ${
                  stats.healthScore > 85
                    ? 'stroke-emerald-500'
                    : stats.healthScore > 65
                    ? 'stroke-amber-500'
                    : 'stroke-rose-500'
                }`}
                strokeWidth="10"
                strokeDasharray={`${2 * Math.PI * 50}`}
                strokeDashoffset={`${2 * Math.PI * 50 * (1 - stats.healthScore / 100)}`}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute flex flex-col items-center justify-center">
              <span className="text-3xl font-black">{stats.healthScore}</span>
              <span className="text-3xs text-muted-foreground font-bold uppercase">Health %</span>
            </div>
          </div>

          <div className="text-xs text-muted-foreground leading-relaxed mt-2 font-medium">
            {stats.healthScore > 85 ? (
              <span className="text-emerald-500 font-bold flex items-center gap-1.5 justify-center">
                <CheckCircle2 className="w-4 h-4" /> Vehicle is in Excellent Shape
              </span>
            ) : stats.healthScore > 65 ? (
              <span className="text-amber-500 font-bold flex items-center gap-1.5 justify-center">
                Attention Required: Pending Reminders
              </span>
            ) : (
              <span className="text-rose-500 font-bold flex items-center gap-1.5 justify-center">
                High Risk: Critical Warnings Active
              </span>
            )}
          </div>
        </div>

        {/* Expenses KPI Card */}
        <div className="bg-card p-6 rounded-3xl border border-border shadow-sm flex flex-col justify-between text-left relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-indigo-500/10 to-cyan-500/10 rounded-bl-full pointer-events-none" />
          
          <div className="space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Cost Log Breakdown</h4>
            
            <div className="space-y-1">
              <span className="text-3xl font-black block">
                ${expenses.reduce((sum, e) => sum + Number(e.amount), 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              <span className="text-xs text-muted-foreground block font-medium">Total logged lifetime expenses</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 mt-6 pt-4 border-t border-border/60">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-primary/10 rounded-lg text-primary">
                <Wrench className="w-3.5 h-3.5" />
              </div>
              <div className="flex flex-col text-2xs">
                <span className="text-muted-foreground leading-none mb-0.5">Services</span>
                <span className="font-bold text-xs">${expenses.filter(e => e.category === 'Maintenance').reduce((s, e) => s + Number(e.amount), 0).toFixed(0)}</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-emerald-500/10 rounded-lg text-emerald-500">
                <Fuel className="w-3.5 h-3.5" />
              </div>
              <div className="flex flex-col text-2xs">
                <span className="text-muted-foreground leading-none mb-0.5">Fuel/Charge</span>
                <span className="font-bold text-xs">${expenses.filter(e => e.category === 'Fuel').reduce((s, e) => s + Number(e.amount), 0).toFixed(0)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* AI Predictive servicing alerts */}
        <div className="bg-card p-6 rounded-3xl border border-border shadow-sm flex flex-col justify-between text-left relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-purple-500/10 to-indigo-500/10 rounded-bl-full pointer-events-none" />
          <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-indigo-500" /> AI Service Predictions
          </h4>

          <div className="my-3 space-y-2.5 flex-1 justify-center flex flex-col">
            {loadingPredictions ? (
              <div className="flex items-center gap-2 text-xs text-muted-foreground py-4">
                <Loader className="w-4 h-4 animate-spin text-indigo-500" />
                <span>Forecasting components life...</span>
              </div>
            ) : aiPredictions.length > 0 ? (
              aiPredictions.map((pred, i) => (
                <div key={i} className="flex justify-between items-start gap-2 text-2xs border-b border-border/40 pb-1.5 last:border-0 last:pb-0">
                  <div className="min-w-0">
                    <span className="font-bold text-foreground block truncate">{pred.item}</span>
                    <span className="text-muted-foreground truncate block max-w-full text-3xs">{pred.reason}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-bold whitespace-nowrap text-3xs">
                    In {pred.dueInKm?.toLocaleString()} km
                  </span>
                </div>
              ))
            ) : (
              <span className="text-xs text-muted-foreground italic">Add a vehicle to enable predictions.</span>
            )}
          </div>
        </div>
      </div>

      {/* Row 2: Expense aggregation, Fuel cost line chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Expenses Bar chart */}
        <div className="bg-card p-6 rounded-3xl border border-border shadow-sm space-y-4">
          <h4 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Monthly Maintenance Expenses</h4>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.monthlyExpenses}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(200,200,200,0.15)" />
                <XAxis dataKey="month" stroke="rgba(150,150,150,0.6)" fontSize={11} />
                <YAxis stroke="rgba(150,150,150,0.6)" fontSize={11} />
                <Tooltip
                  contentStyle={{ backgroundColor: 'rgba(255,255,255,0.95)', color: '#333', borderRadius: '12px' }}
                  cursor={{ fill: 'rgba(100,100,100,0.05)' }}
                />
                <Bar dataKey="amount" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Fuel Costs chart */}
        <div className="bg-card p-6 rounded-3xl border border-border shadow-sm space-y-4">
          <h4 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Fuel Expenses Trend</h4>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.fuelExpenses}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(200,200,200,0.15)" />
                <XAxis dataKey="month" stroke="rgba(150,150,150,0.6)" fontSize={11} />
                <YAxis stroke="rgba(150,150,150,0.6)" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: 'rgba(255,255,255,0.95)', color: '#333', borderRadius: '12px' }} />
                <Line type="monotone" dataKey="cost" stroke="#10b981" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 3: Fuel Efficiency Trend, Expense Category allocation */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Fuel Economy Curve */}
        <div className="bg-card p-6 rounded-3xl border border-border shadow-sm space-y-4">
          <h4 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Fuel Efficiency Trend (km/L)</h4>
          <div className="h-64 flex flex-col justify-center">
            {stats.fuelEfficiency.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={stats.fuelEfficiency}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(200,200,200,0.15)" />
                  <XAxis dataKey="date" stroke="rgba(150,150,150,0.6)" fontSize={10} />
                  <YAxis stroke="rgba(150,150,150,0.6)" fontSize={11} label={{ value: 'km/L', angle: -90, position: 'insideLeft', offset: 0 }} />
                  <Tooltip contentStyle={{ backgroundColor: 'rgba(255,255,255,0.95)', color: '#333', borderRadius: '12px' }} />
                  <Line type="monotone" dataKey="kmPerLiter" stroke="#0ea5e9" strokeWidth={3} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center text-xs text-muted-foreground italic py-20 bg-secondary/10 rounded-2xl border border-dashed border-border/80">
                Log consecutive full fuel fillings to visualize fuel efficiency curves.
              </div>
            )}
          </div>
        </div>

        {/* Expense Category Pie */}
        <div className="bg-card p-6 rounded-3xl border border-border shadow-sm space-y-4">
          <h4 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Expenses Allocation by Category</h4>
          <div className="h-64 flex items-center justify-center">
            {stats.expensePieData.some(d => d.value > 0) ? (
              <div className="w-full h-full flex flex-col md:flex-row items-center justify-around">
                <div className="w-1/2 h-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={stats.expensePieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={75}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {stats.expensePieData.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => `$${value}`} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-1.5 text-xs text-left">
                  {stats.expensePieData.map((entry, index) => (
                    <div key={entry.name} className="flex items-center gap-2">
                      <div
                        className="w-3.5 h-3.5 rounded-md flex-shrink-0"
                        style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }}
                      />
                      <span className="font-semibold text-foreground">{entry.name}</span>
                      <span className="text-muted-foreground">(${entry.value?.toFixed(0)})</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-center text-xs text-muted-foreground italic py-20 bg-secondary/10 rounded-2xl border border-dashed border-border/80 w-full">
                Log expenses to see distribution maps.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Row 4: Mileage Usage Trend, Reminders Quick Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Mileage Usage Bar Chart */}
        <div className="bg-card p-6 rounded-3xl border border-border shadow-sm space-y-4">
          <h4 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Vehicle Monthly Usage (km)</h4>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.usageTrends}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(200,200,200,0.15)" />
                <XAxis dataKey="month" stroke="rgba(150,150,150,0.6)" fontSize={11} />
                <YAxis stroke="rgba(150,150,150,0.6)" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: 'rgba(255,255,255,0.95)', color: '#333', borderRadius: '12px' }} />
                <Bar dataKey="mileage" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Reminders List */}
        <div className="bg-card p-6 rounded-3xl border border-border shadow-sm space-y-4 text-left">
          <h4 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Active Service Alerts</h4>
          <div className="space-y-3.5 max-h-64 overflow-y-auto pr-1">
            {reminders.filter(r => r.status !== 'Completed').length > 0 ? (
              reminders
                .filter(r => r.status !== 'Completed')
                .map((rem) => (
                  <div
                    key={rem.id}
                    className={`p-3.5 rounded-2xl border flex items-center justify-between gap-4 transition-all hover:bg-slate-50 dark:hover:bg-slate-900/50 ${
                      rem.status === 'Overdue'
                        ? 'bg-rose-500/5 border-rose-500/20'
                        : 'bg-card border-border'
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-foreground truncate">{rem.title}</span>
                        {rem.status === 'Overdue' && (
                          <span className="px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-500 font-extrabold text-[9px] uppercase tracking-wide">
                            Overdue
                          </span>
                        )}
                      </div>
                      <p className="text-3xs text-muted-foreground truncate">{rem.description}</p>
                      {rem.due_date && (
                        <div className="flex items-center gap-1 text-3xs text-muted-foreground">
                          <Calendar className="w-3 h-3" /> Due Date: {rem.due_date}
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => toggleReminderStatus(rem.id, rem.status)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-500 text-white font-bold text-2xs hover:bg-emerald-600 shadow-sm"
                    >
                      Resolve
                    </button>
                  </div>
                ))
            ) : (
              <div className="text-center text-xs text-muted-foreground italic py-16 bg-secondary/10 rounded-2xl border border-dashed border-border/80">
                You have no active maintenance reminders. Safe driving!
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Floating or bottom AI Chatbot Panel */}
      <div className="grid grid-cols-1 gap-6">
        <div className="bg-card rounded-3xl border border-border shadow-sm p-6 text-left flex flex-col md:flex-row gap-6">
          <div className="md:w-1/3 space-y-4">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-indigo-500/10 rounded-xl text-indigo-500">
                <Bot className="w-6 h-6" />
              </div>
              <h3 className="font-extrabold text-lg text-foreground">AutoCare AI Assistant</h3>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Consult our Groq-powered AI for instructions on how to handle odd engine vibrations, troubleshoot exhaust color, or extract custom checklists.
            </p>
            <div className="p-3.5 bg-indigo-500/5 dark:bg-indigo-500/10 rounded-2xl border border-indigo-500/15">
              <span className="text-3xs uppercase font-extrabold text-indigo-600 dark:text-indigo-400 block mb-1">Try asking:</span>
              <ul className="text-3xs text-muted-foreground space-y-1.5 list-disc pl-3">
                <li className="hover:text-indigo-500 cursor-pointer" onClick={() => setChatInput("Generate a winter maintenance checklist.")}>"Generate a winter maintenance checklist"</li>
                <li className="hover:text-indigo-500 cursor-pointer" onClick={() => setChatInput("What does squeaking when braking mean?")}>"What does squeaking when braking mean?"</li>
                <li className="hover:text-indigo-500 cursor-pointer" onClick={() => setChatInput("When should I rotate hybrid SUV tires?")}>"When should I rotate hybrid SUV tires?"</li>
              </ul>
            </div>
          </div>

          <div className="flex-1 flex flex-col h-80 border border-border/80 rounded-2xl overflow-hidden bg-slate-50/50 dark:bg-slate-900/30">
            {/* Conversation view */}
            <div className="flex-1 p-4 overflow-y-auto space-y-3.5 text-xs">
              {chatMessages.map((msg, idx) => (
                <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[80%] p-3.5 rounded-2xl leading-relaxed whitespace-pre-line ${
                      msg.role === 'user'
                        ? 'bg-primary text-primary-foreground rounded-tr-none'
                        : 'bg-card text-foreground border border-border shadow-2xs rounded-tl-none'
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              ))}
              {chatLoading && (
                <div className="flex justify-start">
                  <div className="bg-card text-foreground border border-border p-3 rounded-2xl rounded-tl-none flex items-center gap-2">
                    <Loader className="w-4 h-4 animate-spin text-primary" />
                    <span className="text-2xs text-muted-foreground">Thinking...</span>
                  </div>
                </div>
              )}
            </div>

            {/* Input interface */}
            <form onSubmit={handleSendChat} className="p-3 border-t border-border bg-card flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask the AI about your vehicle symptoms..."
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-transparent text-xs"
              />
              <button
                type="submit"
                disabled={chatLoading || !chatInput.trim()}
                className="p-2.5 rounded-xl bg-primary text-primary-foreground hover:opacity-95 shadow-sm disabled:opacity-50 transition-all flex items-center justify-center"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
