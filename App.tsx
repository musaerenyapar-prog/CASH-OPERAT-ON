import React, { useState, useMemo } from 'react';
import { 
  Calendar as CalendarIcon, 
  Users, 
  MapPin, 
  Sparkles, 
  ChevronLeft, 
  ChevronRight, 
  LayoutGrid,
  List,
  Moon,
  Sun,
  Clock,
  Shuffle,
  AlertCircle
} from 'lucide-react';
import { BarChart, Bar, Tooltip as RechartsTooltip, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import { format, addDays, startOfWeek, parseISO } from 'date-fns';
import { tr } from 'date-fns/locale';
import { generateSmartSchedule } from './services/geminiService';
import { Employee, Location, Assignment, ViewMode, ShiftType } from './types';
import { StatCard } from './components/StatCard';

// --- DATA DEFINITIONS ---

const INITIAL_EMPLOYEES: Employee[] = [
  { id: 'e1', name: 'Merve Göymen', role: 'Asst. Manager' },
  { id: 'e2', name: 'İnabat İliyas', role: 'Cashier Supervisor' },
  { id: 'e3', name: 'Mustafa Tuğtekin', role: 'Cashier Shift Leader' },
  { id: 'e4', name: 'Hamza Çelikel', role: 'Cashier Shift Leader' },
  { id: 'e5', name: 'Azime Günal', role: 'Cashier Shift Leader' },
  { id: 'e6', name: 'Mehmet Çetintaş', role: 'Cashier Shift Leader' },
  { id: 'e7', name: 'Musa Eren Yapar', role: 'Cashier' },
  { id: 'e8', name: 'Fatmanur Bodur', role: 'Cashier' },
  { id: 'e9', name: 'Aynur Öz', role: 'Cashier' },
  { id: 'e10', name: 'Rojin Bakır', role: 'Cashier' },
  { id: 'e11', name: 'Alperen Kundakçı', role: 'Cashier' },
  { id: 'e12', name: 'Fatmanur Koca', role: 'Cashier' },
  { id: 'e13', name: 'Aysu Sude Aydın', role: 'Cashier' },
  { id: 'e14', name: 'Esra Durmaz', role: 'Cashier' },
  { id: 'e15', name: 'Enes Biricik', role: 'Cashier' },
  { id: 'e16', name: 'Mısra Işık', role: 'Cashier' },
  { id: 'e17', name: 'Şilan Yıldız', role: 'Cashier' },
  { id: 'e18', name: 'Nisrein Yasin', role: 'Cashier' },
  { id: 'e19', name: 'Meral Görür', role: 'Cashier' },
  { id: 'e20', name: 'Fatmagül Erdem', role: 'Cashier' },
  { id: 'e21', name: 'Necla Eyioğlu', role: 'Cashier' },
  { id: 'e22', name: 'Keziban Dilek Kahya', role: 'Cashier' },
  { id: 'e23', name: 'Diana Omarova', role: 'Cashier' },
];

// New Location List categorized by Shift Type
const INITIAL_LOCATIONS: Location[] = [
  // --- 14:00-22:00 LOCATIONS (Akşamcı) ---
  { id: 'l_1422_1', name: 'Taxi Bot Güney', type: 'SHIFT_14_22', color: 'bg-purple-100 text-purple-800' },
  { id: 'l_1422_2', name: 'Panayır Oyunları', type: 'SHIFT_14_22', color: 'bg-purple-100 text-purple-800' },
  { id: 'l_1422_3', name: 'Kuzey Taxi Bot', type: 'SHIFT_14_22', color: 'bg-purple-100 text-purple-800' },

  // --- 09:00-21:00 LOCATIONS (Uzun Mesaici) ---
  { id: 'l_0921_2', name: 'Nickelodeon gişe+ Joker', type: 'SHIFT_09_21', color: 'bg-orange-100 text-orange-800' },
  { id: 'l_0921_3', name: 'Nickelodeon otel', type: 'SHIFT_09_21', color: 'bg-orange-100 text-orange-800' },
  { id: 'l_0921_4', name: 'Ticket', type: 'SHIFT_09_21', color: 'bg-teal-100 text-teal-800' },
  { id: 'l_0921_5', name: 'Paw petrol', type: 'SHIFT_09_21', color: 'bg-lime-100 text-lime-800' },
  { id: 'l_0921_6', name: 'Barg’n', type: 'SHIFT_09_21', color: 'bg-cyan-100 text-cyan-800' },
  
  // --- 09:00-17:00 LOCATIONS (Standart) ---
  // Şeflere Özel Lokasyonlar
  { id: 'l_leader_1', name: 'Nick Gişe+İade (Şef 1)', type: 'SHIFT_09_17', color: 'bg-indigo-100 text-indigo-800' },
  { id: 'l_leader_2', name: 'Nick Gişe+İade (Şef 2)', type: 'SHIFT_09_17', color: 'bg-indigo-100 text-indigo-800' },

  // Normal Kasiyer Lokasyonları
  { id: 'l_0917_1', name: 'Kingdom otel', type: 'SHIFT_09_17', color: 'bg-blue-100 text-blue-800' },
  { id: 'l_0917_2', name: 'Kingdom otel+Dry joker', type: 'SHIFT_09_17', color: 'bg-blue-100 text-blue-800' },
  { id: 'l_0917_3', name: 'Sirkeci', type: 'SHIFT_09_17', color: 'bg-stone-100 text-stone-800' },
  { id: 'l_0917_4', name: 'Masha', type: 'SHIFT_09_17', color: 'bg-pink-100 text-pink-800' },
  { id: 'l_0917_5', name: 'Burger stop', type: 'SHIFT_09_17', color: 'bg-amber-100 text-amber-800' },
  { id: 'l_0917_8', name: 'Kuzey gişe + stadyum 1', type: 'SHIFT_09_17', color: 'bg-green-100 text-green-800' },
];

const App: React.FC = () => {
  const [employees] = useState<Employee[]>(INITIAL_EMPLOYEES);
  const [locations] = useState<Location[]>(INITIAL_LOCATIONS);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [currentDate, setCurrentDate] = useState<Date>(startOfWeek(new Date(), { weekStartsOn: 1 }));
  const [isGenerating, setIsGenerating] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>(ViewMode.WEEKLY);

  // Helpers
  const weekDays = useMemo(() => Array.from({ length: 7 }).map((_, i) => addDays(currentDate, i)), [currentDate]);
  const formatDate = (date: Date) => format(date, 'yyyy-MM-dd');

  const getAssignment = (empId: string, date: Date) => {
    const dateStr = formatDate(date);
    return assignments.find(a => a.employeeId === empId && a.date === dateStr);
  };

  const updateAssignment = (empId: string, date: Date, updates: Partial<Assignment>) => {
    const dateStr = formatDate(date);
    setAssignments(prev => {
      const existing = prev.find(a => a.employeeId === empId && a.date === dateStr);
      const filtered = prev.filter(a => !(a.employeeId === empId && a.date === dateStr));
      
      if (existing) {
        return [...filtered, { ...existing, ...updates }];
      } else {
        return [...filtered, { 
          employeeId: empId, 
          date: dateStr, 
          shiftType: updates.shiftType || 'OFF',
          locationId: updates.locationId 
        } as Assignment];
      }
    });
  };

  // Identify unassigned locations for current day
  const unassignedLocations = useMemo(() => {
    const dateStr = formatDate(currentDate);
    const dayAssignments = assignments.filter(a => a.date === dateStr);
    const assignedIds = new Set(dayAssignments.map(a => a.locationId).filter(Boolean));
    return locations.filter(l => !assignedIds.has(l.id));
  }, [assignments, currentDate, locations]);

  // --- 1. AI GENERATE WEEKLY SHIFT TYPES ---
  const handleAutoGenerateSchedule = async () => {
    setIsGenerating(true);
    try {
      const startDateStr = formatDate(currentDate);
      // Generate types
      const newAssignments = await generateSmartSchedule(employees, startDateStr, 7);
      
      setAssignments(prev => {
        const existingFiltered = prev.filter(p => {
          const pDate = parseISO(p.date);
          return pDate < currentDate || pDate > addDays(currentDate, 6);
        });
        return [...existingFiltered, ...newAssignments];
      });
    } catch (error) {
      alert("Hata: API anahtarını kontrol edin.");
    } finally {
      setIsGenerating(false);
    }
  };

  // --- 2. LOCAL ALGO: DISTRIBUTE LOCATIONS FOR CURRENT DAY ---
  const distributeLocationsForDay = () => {
    const dateStr = formatDate(currentDate);
    const todaysAssignments = assignments.filter(a => a.date === dateStr);

    // Helper Helpers
    const isShiftLeader = (empId: string) => {
      const emp = employees.find(e => e.id === empId);
      return emp?.role === 'Cashier Shift Leader';
    };
    const isCashier = (empId: string) => {
      const emp = employees.find(e => e.id === empId);
      return emp?.role === 'Cashier';
    };

    // Helper to shuffle array
    const shuffle = <T,>(array: T[]): T[] => array.sort(() => Math.random() - 0.5);
    
    const newAssignments = [...assignments];
    
    const assignGroup = (workers: Assignment[], locs: Location[]) => {
      const shuffledLocs = shuffle([...locs]);
      workers.forEach((worker, index) => {
        const loc = shuffledLocs[index]; 
        const idx = newAssignments.findIndex(a => a.employeeId === worker.employeeId && a.date === dateStr);
        if (idx !== -1) {
          newAssignments[idx] = { ...newAssignments[idx], locationId: loc ? loc.id : undefined };
        }
      });
    };

    // --- 1. SHIFT LEADERS (Sadece Nick Gişe+İade'ye) ---
    const leaders0917 = todaysAssignments.filter(a => a.shiftType === 'SHIFT_09_17' && isShiftLeader(a.employeeId));
    // Filter specific locations for Leaders
    const leaderLocs = locations.filter(l => l.name.includes('Nick Gişe+İade'));
    assignGroup(leaders0917, leaderLocs);

    // --- 2. CASHIERS ---
    // Filter locations NOT for Leaders
    const generalLocs = locations.filter(l => !l.name.includes('Nick Gişe+İade'));

    // 09-17 Cashiers
    const cashiers0917 = todaysAssignments.filter(a => a.shiftType === 'SHIFT_09_17' && isCashier(a.employeeId));
    const locs0917 = generalLocs.filter(l => l.type === 'SHIFT_09_17');
    assignGroup(cashiers0917, locs0917);

    // 09-21 Cashiers
    const cashiers0921 = todaysAssignments.filter(a => a.shiftType === 'SHIFT_09_21' && isCashier(a.employeeId));
    const locs0921 = generalLocs.filter(l => l.type === 'SHIFT_09_21');
    assignGroup(cashiers0921, locs0921);

    // 14-22 Cashiers
    const cashiers1422 = todaysAssignments.filter(a => a.shiftType === 'SHIFT_14_22' && isCashier(a.employeeId));
    const locs1422 = generalLocs.filter(l => l.type === 'SHIFT_14_22');
    assignGroup(cashiers1422, locs1422);

    setAssignments(newAssignments);
  };

  // --- STATS ---
  const statsData = useMemo(() => {
    const counts = { SHIFT_09_17: 0, SHIFT_09_21: 0, SHIFT_14_22: 0, OFF: 0 };
    weekDays.forEach(day => {
      employees.forEach(emp => {
        const assign = getAssignment(emp.id, day);
        if (assign) {
          counts[assign.shiftType] = (counts[assign.shiftType] || 0) + 1;
        }
      });
    });
    return [
      { name: '09:00-17:00', value: counts.SHIFT_09_17 },
      { name: '09:00-21:00', value: counts.SHIFT_09_21 },
      { name: '14:00-22:00', value: counts.SHIFT_14_22 },
      { name: 'İzinli', value: counts.OFF },
    ];
  }, [assignments, weekDays]);

  const getShiftTypeStyles = (type: ShiftType) => {
    switch(type) {
      case 'OFF': return 'bg-red-100 text-red-800 border-red-200 font-bold';
      case 'SHIFT_14_22': return 'bg-purple-100 text-purple-900 border-purple-200 font-semibold';
      case 'SHIFT_09_21': return 'bg-orange-100 text-orange-900 border-orange-200 font-semibold';
      case 'SHIFT_09_17': return 'bg-blue-100 text-blue-900 border-blue-200 font-semibold';
      default: return 'bg-slate-100 text-slate-400';
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-inter">
      {/* Navbar */}
      <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-30 shadow-lg">
        <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="bg-indigo-600 p-2 rounded-lg shadow-indigo-500/30 shadow-md">
              <CalendarIcon className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white tracking-tight">Cash Operation Shift AI</h1>
              <p className="text-[10px] text-slate-400 leading-none">Akıllı Vardiya Yönetim Sistemi</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
            <div className="flex bg-slate-800 rounded-lg p-1 border border-slate-700">
                <button 
                  onClick={() => setViewMode(ViewMode.WEEKLY)}
                  className={`px-4 py-2 text-sm font-medium rounded-md transition-all flex items-center space-x-2 ${viewMode === ViewMode.WEEKLY ? 'bg-slate-700 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
                >
                  <LayoutGrid className="w-4 h-4" />
                  <span className="hidden sm:inline">Haftalık Plan</span>
                </button>
                <button 
                  onClick={() => setViewMode(ViewMode.DAILY)}
                  className={`px-4 py-2 text-sm font-medium rounded-md transition-all flex items-center space-x-2 ${viewMode === ViewMode.DAILY ? 'bg-slate-700 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
                >
                  <List className="w-4 h-4" />
                  <span className="hidden sm:inline">Günlük Dağılım</span>
                </button>
             </div>

            {viewMode === ViewMode.WEEKLY && (
              <button 
                onClick={handleAutoGenerateSchedule}
                disabled={isGenerating}
                className={`flex items-center space-x-2 px-5 py-2.5 rounded-lg text-white text-sm font-medium transition-all shadow-lg hover:shadow-indigo-500/25 active:scale-95 border border-transparent ${
                  isGenerating ? 'bg-indigo-900 cursor-not-allowed opacity-70' : 'bg-indigo-600 hover:bg-indigo-500'
                }`}
              >
                {isGenerating ? <Sparkles className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>Haftalık Planı Oluştur (AI)</span>
              </button>
            )}
            {viewMode === ViewMode.DAILY && (
              <button 
                onClick={distributeLocationsForDay}
                className="flex items-center space-x-2 px-5 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-500 transition-all shadow-lg hover:shadow-emerald-500/25 active:scale-95 border border-transparent"
              >
                <Shuffle className="w-4 h-4" />
                <span>Lokasyonları Dağıt</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        
        {/* Stats Summary */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
          <StatCard title="Toplam Personel" value={employees.length} icon={<Users className="w-6 h-6" />} />
          <StatCard title="Aktif Lokasyon" value={locations.length} icon={<MapPin className="w-6 h-6" />} />
          <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-center">
             <div className="flex justify-between items-center mb-2">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Haftalık Vardiya Özeti</p>
             </div>
             <div className="h-16 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={statsData} layout="vertical" margin={{ top: 0, right: 30, left: 40, bottom: 0 }}>
                     <XAxis type="number" hide />
                     <YAxis type="category" dataKey="name" width={100} tick={{fontSize: 11, fill: '#64748b'}} />
                     <RechartsTooltip 
                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} 
                        cursor={{fill: '#f1f5f9'}}
                     />
                     <Bar dataKey="value" fill="#6366f1" barSize={20} radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
             </div>
          </div>
        </div>

        {/* Date Navigation */}
        <div className="flex items-center justify-between mb-6 bg-white p-3 rounded-xl border border-slate-200 shadow-sm">
          <button 
            onClick={() => setCurrentDate(prev => addDays(prev, viewMode === ViewMode.WEEKLY ? -7 : -1))}
            className="p-2 hover:bg-slate-50 rounded-lg transition-colors text-slate-500 hover:text-slate-800"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <span className="text-lg font-bold text-slate-800">
            {viewMode === ViewMode.WEEKLY 
              ? `${format(weekDays[0], 'd MMMM', { locale: tr })} - ${format(weekDays[6], 'd MMMM yyyy', { locale: tr })}`
              : format(currentDate, 'd MMMM yyyy, EEEE', { locale: tr })
            }
          </span>
          <button 
              onClick={() => setCurrentDate(prev => addDays(prev, viewMode === ViewMode.WEEKLY ? 7 : 1))}
              className="p-2 hover:bg-slate-50 rounded-lg transition-colors text-slate-500 hover:text-slate-800"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </div>

        {/* VIEWS */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden ring-1 ring-slate-900/5">
          
          {/* --- WEEKLY VIEW (SHIFT TYPES ONLY) --- */}
          {viewMode === ViewMode.WEEKLY && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-4 font-bold text-slate-500 uppercase text-xs tracking-wider sticky left-0 bg-slate-50 z-10 border-r border-slate-200 w-72">
                      Personel
                    </th>
                    {weekDays.map((day, i) => (
                      <th key={i} className="px-4 py-4 text-center min-w-[140px] border-r border-slate-100 last:border-r-0">
                        <div className="text-slate-800 font-bold">{format(day, 'EEEE', { locale: tr })}</div>
                        <div className="text-slate-400 text-xs font-medium mt-1">{format(day, 'd MMM', { locale: tr })}</div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {employees.map((employee) => (
                    <tr key={employee.id} className="hover:bg-slate-50/80 transition-colors group">
                      <td className="px-6 py-4 sticky left-0 bg-white group-hover:bg-slate-50/80 z-10 border-r border-slate-200 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                        <div className="flex items-center space-x-4">
                           <div className="w-10 h-10 rounded-full bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center text-sm font-bold text-slate-600 border border-slate-300 shadow-sm">
                             {employee.name.substring(0,2).toUpperCase()}
                           </div>
                           <div className="min-w-0">
                             <div className="font-bold text-slate-700 truncate">{employee.name}</div>
                             <div className="text-[11px] text-slate-400 uppercase tracking-wide font-medium truncate mt-0.5">{employee.role}</div>
                           </div>
                        </div>
                      </td>
                      {weekDays.map((day, i) => {
                        const assignment = getAssignment(employee.id, day);
                        const currentType = assignment?.shiftType || 'OFF';
                        
                        return (
                          <td key={i} className="p-2 text-center border-r border-slate-100 last:border-r-0">
                             <div className="relative">
                               <select
                                  value={currentType}
                                  onChange={(e) => updateAssignment(employee.id, day, { shiftType: e.target.value as ShiftType })}
                                  className={`w-full text-xs py-2.5 px-2 rounded-lg font-bold text-center appearance-none cursor-pointer outline-none border transition-all shadow-sm hover:opacity-90 ${getShiftTypeStyles(currentType)}`}
                               >
                                 <option value="OFF">İZİN</option>
                                 <option value="SHIFT_09_17">09:00 - 17:00</option>
                                 <option value="SHIFT_09_21">09:00 - 21:00</option>
                                 <option value="SHIFT_14_22">14:00 - 22:00</option>
                               </select>
                             </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* --- DAILY VIEW (LOCATION ASSIGNMENT) --- */}
          {viewMode === ViewMode.DAILY && (
            <div className="p-8 bg-slate-50/50">
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-6">
                
                {/* 1. İZİNLİLER */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between bg-red-50 p-4 rounded-xl border border-red-100 shadow-sm">
                    <h3 className="font-bold text-red-900 flex items-center space-x-2">
                      <Moon className="w-5 h-5 text-red-500" />
                      <span>İZİNLİLER</span>
                    </h3>
                    <span className="bg-white text-red-600 text-sm font-bold px-2.5 py-1 rounded-lg border border-red-100 shadow-sm">
                      {employees.filter(e => getAssignment(e.id, currentDate)?.shiftType === 'OFF').length}
                    </span>
                  </div>
                  <div className="bg-white rounded-xl p-4 border border-slate-200 min-h-[200px] space-y-2 shadow-sm">
                    {employees.filter(e => getAssignment(e.id, currentDate)?.shiftType === 'OFF').map(emp => (
                      <div key={emp.id} className="flex items-center space-x-3 p-3 bg-slate-50 rounded-lg border border-slate-100 opacity-75">
                        <div className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-xs font-bold text-slate-400">
                          {emp.name.substring(0,2)}
                        </div>
                        <span className="text-sm font-medium text-slate-500">{emp.name}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 2. 09:00-17:00 (Standart) */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between bg-blue-50 p-4 rounded-xl border border-blue-100 shadow-sm">
                    <h3 className="font-bold text-blue-900 flex items-center space-x-2">
                      <Clock className="w-5 h-5 text-blue-500" />
                      <span>09:00 - 17:00</span>
                    </h3>
                    <span className="bg-white text-blue-600 text-sm font-bold px-2.5 py-1 rounded-lg border border-blue-100 shadow-sm">
                      {employees.filter(e => getAssignment(e.id, currentDate)?.shiftType === 'SHIFT_09_17').length}
                    </span>
                  </div>
                  <div className="space-y-3">
                     {employees.filter(e => getAssignment(e.id, currentDate)?.shiftType === 'SHIFT_09_17').map(emp => {
                       const assign = getAssignment(emp.id, currentDate);
                       const isAllowedRole = emp.role === 'Cashier' || emp.role === 'Cashier Shift Leader';
                       return (
                         <div key={emp.id} className="flex flex-col p-4 bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow space-y-3">
                            <div className="flex items-center space-x-3">
                               <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-bold">
                                  {emp.name.substring(0,2)}
                               </div>
                               <div className="min-w-0 flex-1">
                                  <div className="text-sm font-bold text-slate-800 truncate">{emp.name}</div>
                                  <div className="text-[10px] font-medium text-slate-400 truncate">{emp.role}</div>
                               </div>
                            </div>
                            {isAllowedRole ? (
                              <select 
                                className="text-xs font-medium border-slate-200 rounded-lg p-2 w-full bg-slate-50 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                                value={assign?.locationId || ""}
                                onChange={(e) => updateAssignment(emp.id, currentDate, { locationId: e.target.value })}
                              >
                                <option value="">Lokasyon Seç</option>
                                {locations.map(l => (
                                  <option key={l.id} value={l.id}>{l.name}</option>
                                ))}
                              </select>
                            ) : (
                              <div className="text-xs font-semibold text-slate-400 italic p-2 bg-slate-50 rounded-lg text-center border border-slate-100">
                                Yönetim / Denetim
                              </div>
                            )}
                         </div>
                       );
                     })}
                  </div>
                </div>

                {/* 3. 09:00-21:00 (Uzun) */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between bg-orange-50 p-4 rounded-xl border border-orange-100 shadow-sm">
                    <h3 className="font-bold text-orange-900 flex items-center space-x-2">
                      <Sun className="w-5 h-5 text-orange-500" />
                      <span>09:00 - 21:00</span>
                    </h3>
                    <span className="bg-white text-orange-600 text-sm font-bold px-2.5 py-1 rounded-lg border border-orange-100 shadow-sm">
                      {employees.filter(e => getAssignment(e.id, currentDate)?.shiftType === 'SHIFT_09_21').length}
                    </span>
                  </div>
                  <div className="space-y-3">
                     {employees.filter(e => getAssignment(e.id, currentDate)?.shiftType === 'SHIFT_09_21').map(emp => {
                       const assign = getAssignment(emp.id, currentDate);
                       const isAllowedRole = emp.role === 'Cashier';
                       return (
                         <div key={emp.id} className="flex flex-col p-4 bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow space-y-3">
                            <div className="flex items-center space-x-3">
                               <div className="w-8 h-8 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center text-xs font-bold">
                                  {emp.name.substring(0,2)}
                               </div>
                               <div className="min-w-0 flex-1">
                                  <div className="text-sm font-bold text-slate-800 truncate">{emp.name}</div>
                                  <div className="text-[10px] font-medium text-slate-400 truncate">{emp.role}</div>
                               </div>
                            </div>
                            {isAllowedRole ? (
                              <select 
                                className="text-xs font-medium border-slate-200 rounded-lg p-2 w-full bg-slate-50 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all"
                                value={assign?.locationId || ""}
                                onChange={(e) => updateAssignment(emp.id, currentDate, { locationId: e.target.value })}
                              >
                                <option value="">Lokasyon Seç</option>
                                {locations.map(l => (
                                  <option key={l.id} value={l.id}>{l.name}</option>
                                ))}
                              </select>
                            ) : (
                               <div className="text-xs font-semibold text-slate-400 italic p-2 bg-slate-50 rounded-lg text-center border border-slate-100">
                                Yönetim / Denetim
                              </div>
                            )}
                         </div>
                       );
                     })}
                  </div>
                </div>

                 {/* 4. 14:00-22:00 (Akşamcı) */}
                 <div className="space-y-4">
                  <div className="flex items-center justify-between bg-purple-50 p-4 rounded-xl border border-purple-100 shadow-sm">
                    <h3 className="font-bold text-purple-900 flex items-center space-x-2">
                      <Moon className="w-5 h-5 text-purple-500" />
                      <span>14:00 - 22:00</span>
                    </h3>
                    <span className="bg-white text-purple-600 text-sm font-bold px-2.5 py-1 rounded-lg border border-purple-100 shadow-sm">
                       {employees.filter(e => getAssignment(e.id, currentDate)?.shiftType === 'SHIFT_14_22').length}
                    </span>
                  </div>
                  <div className="space-y-3">
                     {employees.filter(e => getAssignment(e.id, currentDate)?.shiftType === 'SHIFT_14_22').map(emp => {
                       const assign = getAssignment(emp.id, currentDate);
                       const isAllowedRole = emp.role === 'Cashier';
                       return (
                         <div key={emp.id} className="flex flex-col p-4 bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow space-y-3">
                            <div className="flex items-center space-x-3">
                               <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center text-xs font-bold">
                                  {emp.name.substring(0,2)}
                               </div>
                               <div className="min-w-0 flex-1">
                                  <div className="text-sm font-bold text-slate-800 truncate">{emp.name}</div>
                                  <div className="text-[10px] font-medium text-slate-400 truncate">{emp.role}</div>
                               </div>
                            </div>
                             {isAllowedRole ? (
                                <select 
                                  className="text-xs font-medium border-slate-200 rounded-lg p-2 w-full bg-slate-50 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all"
                                  value={assign?.locationId || ""}
                                  onChange={(e) => updateAssignment(emp.id, currentDate, { locationId: e.target.value })}
                                >
                                  <option value="">Lokasyon Seç</option>
                                  {locations.map(l => (
                                    <option key={l.id} value={l.id}>{l.name}</option>
                                  ))}
                                </select>
                             ) : (
                               <div className="text-xs font-semibold text-slate-400 italic p-2 bg-slate-50 rounded-lg text-center border border-slate-100">
                                Yönetim / Denetim
                              </div>
                             )}
                         </div>
                       );
                     })}
                  </div>
                </div>
              </div>

              {/* Unassigned Locations Section */}
              <div className="mt-10 pt-8 border-t border-slate-200">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-bold text-slate-800 flex items-center">
                    <MapPin className="w-6 h-6 mr-3 text-slate-400" />
                    Boşta Kalan Lokasyonlar
                    {unassignedLocations.length > 0 && (
                      <span className="ml-4 bg-red-100 text-red-700 text-xs font-bold px-3 py-1 rounded-full animate-pulse">
                        {unassignedLocations.length} Eksik
                      </span>
                    )}
                  </h3>
                </div>
                
                {unassignedLocations.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                    {unassignedLocations.map(loc => (
                      <div key={loc.id} className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm relative overflow-hidden group hover:border-slate-300 transition-all">
                        <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${
                           loc.type === 'SHIFT_14_22' ? 'bg-purple-500' : 
                           loc.type === 'SHIFT_09_21' ? 'bg-orange-500' : 
                           'bg-blue-500'
                        }`}></div>
                        <div className="pl-3">
                          <div className="font-bold text-slate-700 text-sm truncate" title={loc.name}>{loc.name}</div>
                          <div className="text-xs text-slate-500 mt-1.5 flex items-center font-medium">
                            {loc.type === 'SHIFT_14_22' && <span className="text-purple-600 bg-purple-50 px-1.5 py-0.5 rounded">14:00 - 22:00</span>}
                            {loc.type === 'SHIFT_09_21' && <span className="text-orange-600 bg-orange-50 px-1.5 py-0.5 rounded">09:00 - 21:00</span>}
                            {loc.type === 'SHIFT_09_17' && <span className="text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">09:00 - 17:00</span>}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-6 flex flex-col items-center justify-center text-emerald-700 text-center">
                    <div className="bg-emerald-100 p-3 rounded-full mb-3">
                       <Sparkles className="w-6 h-6 text-emerald-600" />
                    </div>
                    <span className="font-bold text-lg">Harika! Tüm lokasyonlar dolu.</span>
                    <p className="text-sm text-emerald-600/80 mt-1">Tüm görev yerlerine personel ataması yapıldı.</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="mt-8 text-center">
          <p className="text-xs font-medium text-slate-400">
            Planlama: 1. Haftalık planda AI ile vardiya saatlerini belirle. 2. Günlük görünümde "Lokasyonları Dağıt" ile ilgili saatlerin lokasyonlarına otomatik ata.
          </p>
        </div>

      </main>
    </div>
  );
};

export default App;