import React, { useState } from 'react';
import { X, Copy, Check } from 'lucide-react';

const FILE_CONTENTS = {
  'index.html': `<!DOCTYPE html>
<html lang="ar" dir="rtl">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
    <meta name="apple-mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
    <meta name="theme-color" content="#ffffff">
    <title>أبو عمر - نظام إدارة عهد السائقين</title>
    <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;500;600;700&display=swap" rel="stylesheet">
    <script src="https://cdn.tailwindcss.com"></script>
    <style>
      body {
        font-family: 'Cairo', sans-serif;
        -webkit-tap-highlight-color: transparent;
      }
      .scrollbar-hide::-webkit-scrollbar {
          display: none;
      }
      .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
      }
    </style>
  </head>
  <body class="bg-slate-50 text-slate-900">
    <div id="root"></div>
    <script type="module" src="/index.tsx"></script>
  </body>
</html>`,
  'index.tsx': `import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);`,
  'types.ts': `export interface Expenses {
  maintenance: number; // صيانة
  trafficFines: number; // مصالحة مرورية
  tips: number; // اكرامية
  fuel: number; // سولار
  scale: number; // ميزان
  roadTolls: number; // كارتة طريق
}

export interface Transaction {
  id: string;
  date: string;
  driverName: string;
  vehicleNumber: string;
  supervisor: string; // المشرف
  branchesCount: number; // عدد فروع الرحلة
  route: string; // خط السير / فروع الرحلة
  custodyAmount: number; // العهدة (المبلغ المستلم)
  cashRepayment: number; // نقدي (توريد)
  settlementDate?: string; // تاريخ التسوية
  expenses: Expenses;
  totalExpenses: number; // اجمالي المصاريف
  netBalance: number; // صافي الحساب (الفرق)
  cumulativeBalance?: number; // اجمالي الرصيد التراكمي (الحالي + ما سبق)
  status: 'CREDIT' | 'DEBIT' | 'BALANCED'; // له | عليه | خالص
  notes?: string;
}

export enum BalanceStatus {
  CREDIT = 'CREDIT', // Driver is owed money (Yellow)
  DEBIT = 'DEBIT',   // Driver owes money (Red)
  BALANCED = 'BALANCED' // Equal (Green)
}

// Order matches the visual requirement: Tolls -> Scale -> Fuel -> Tips -> Fines -> Maintenance
export const EXCEL_HEADERS = [
  "اليوم",
  "التاريخ",
  "اسم السائق",
  "رقم السيارة",
  "المشرف",
  "عدد الفروع",
  "خط السير",
  "العهدة",
  "كارتة طريق",
  "ميزان",
  "سولار",
  "اكرامية",
  "مصالحة مرورية",
  "صيانة",
  "اجمالي المصاريف",
  "نقدي (توريد)",
  "تاريخ التسوية",
  "صافي الحساب",
  "إجمالي الرصيد (تراكمي)",
  "ملاحظات"
];`,
  'drivers.ts': `export const DRIVER_NAMES = [
  "احمد رشدى", "ناصر نصر", "عبد الرحمن عثمان", "عيد حسان", "محمد مصطفى", 
  "مصعب عيد", "ياسر كرم", "محمود ابراهيم", "شرقاوى شعبان", "محمود إسماعيل", 
  "عمرو عادل", "محمود ربيع", "مصطفى عبده", "احمد سيد", "هشام رشاد", 
  "عيد هواش", "حسام محمود", "مصطفى أبو المجد", "احمد على", "احمد خلف", 
  "عادل رشاد", "ماهر احمد", "عادل احمد", "كريم عادل", "على عيد", 
  "يسرى إبراهيم", "عبد العظيم احمد", "احمد مجدى", "عبد المنعم رمضان", 
  "فاروق نبيل", "ايهاب قرنى", "بلال محمد", "تامر محمد", "كمال محمد", 
  "ذكى احمد", "رافت عبد الرؤوف", "يونس احمد", "ايمن محمد", "ابراهيم شوقى", 
  "محمد عبده", "ابراهيم عبد العال", "مصطفى ربيع", "محمد فؤاد", "عبد الله كمال", 
  "اسامه سعد", "ايهاب سعيد", "محمد سيد", "وليد فاروق", "على احمد", 
  "احمد حمدى", "محمود محى", "وسام شرف", "محمد صالح", "مرعى موسى", 
  "ليد / محى", "ليد / محمود علي", "عماد زينهم", "محمد محمود", "سيد محمد", 
  "مجدى حامد", "اشرف منشى", "احمد ابو سريع", "محمود جمال", "هانى عثمان", 
  "رجب مصطفى", "رجب ديب", "مصطفى رزق", "محمد عبد الله", "رضا ابراهيم", 
  "ابراهيم اسعد", "عبد الفتاح عبد النبى"
];`,
  'utils.ts': `import { Transaction, BalanceStatus, Expenses } from './types';

export const calculateTransaction = (
  base: Omit<Transaction, 'id' | 'totalExpenses' | 'netBalance' | 'status' | 'cumulativeBalance'> & { id?: string }
): Transaction => {
  const { custodyAmount, expenses, cashRepayment } = base;
  
  const totalExpenses = 
    (Number(expenses.maintenance) || 0) +
    (Number(expenses.trafficFines) || 0) +
    (Number(expenses.tips) || 0) +
    (Number(expenses.fuel) || 0) +
    (Number(expenses.scale) || 0) +
    (Number(expenses.roadTolls) || 0);

  // Net Balance Logic:
  // (Expenses + Cash Returned by Driver) - Custody Given
  const netBalance = (totalExpenses + (Number(cashRepayment) || 0)) - custodyAmount; 

  let status: BalanceStatus = BalanceStatus.BALANCED;
  if (netBalance > 0) status = BalanceStatus.CREDIT; // Yellow (Leh)
  if (netBalance < 0) status = BalanceStatus.DEBIT;  // Red (Alayh)

  return {
    ...base,
    id: base.id || Date.now().toString(36) + Math.random().toString(36).substr(2),
    totalExpenses,
    netBalance,
    status
  };
};

// Calculates the running total for each driver based on date
export const calculateCumulativeBalances = (transactions: Transaction[]): Transaction[] => {
  // 1. Sort Oldest -> Newest (Ascending)
  // We use a stable sort: if dates are equal, we rely on the original array order (insertion order)
  const sorted = [...transactions].sort((a, b) => {
    const d1 = new Date(a.date).getTime();
    const d2 = new Date(b.date).getTime();
    return d1 - d2;
  });

  const driverBalances: Record<string, number> = {};

  const processed = sorted.map(t => {
    // Normalize driver name to avoid case/space issues
    const driverKey = t.driverName.trim();
    
    // Get previous balance (default 0)
    const currentRunning = (driverBalances[driverKey] || 0) + t.netBalance;
    
    // Update map
    driverBalances[driverKey] = currentRunning;

    return {
      ...t,
      cumulativeBalance: currentRunning
    };
  });

  return processed;
};

// Helper to convert Western Arabic numerals (0-9) to Eastern Arabic numerals (٠-٩)
export const toArabicNumerals = (num: number | string | undefined | null): string => {
  if (num === undefined || num === null || num === '') return '';
  const str = num.toString();
  return str.replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[parseInt(d)]);
};

export const formatCurrency = (amount: number) => {
  // Format as number first, then convert digits
  const val = new Intl.NumberFormat('en-US', {
    style: 'decimal',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.abs(amount));
  
  return toArabicNumerals(val);
};

export const formatDate = (dateStr: string | Date) => {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  const year = toArabicNumerals(d.getFullYear());
  const month = toArabicNumerals(d.getMonth() + 1);
  const day = toArabicNumerals(d.getDate());
  return \`\${year}/\${month}/\${day}\`;
};

export const getArabicDayName = (dateStr: string | Date): string => {
  if (!dateStr) return '';
  const days = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const d = new Date(dateStr);
  return days[d.getDay()];
};`,
  'components/StatCard.tsx': `import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string;
  icon: LucideIcon;
  colorClass: string;
  subValue?: string;
  isEditable?: boolean;
  onChange?: (value: string) => void;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon: Icon, colorClass, subValue, isEditable, onChange }) => {
  return (
    <div className="bg-white rounded-xl shadow-sm p-6 flex items-center justify-between border border-slate-100 hover:shadow-md transition-shadow">
      <div className="flex-1">
        <p className="text-base font-medium text-slate-500 mb-1">{title}</p>
        {isEditable && onChange ? (
           <input 
             type="number" 
             value={value.replace(/[^0-9.]/g, '')} 
             onChange={(e) => onChange(e.target.value)}
             className="text-3xl font-bold text-slate-800 w-full border-b border-slate-200 focus:border-blue-500 outline-none bg-transparent"
             placeholder="0"
           />
        ) : (
           <h3 className="text-3xl font-bold text-slate-800">{value}</h3>
        )}
        {subValue && <p className="text-sm text-slate-400 mt-1">{subValue}</p>}
      </div>
      <div className={\`p-3 rounded-full \${colorClass} mr-4\`}>
        <Icon className="w-8 h-8 text-white" />
      </div>
    </div>
  );
};

export default StatCard;`,
  'components/TransactionForm.tsx': `import React, { useState, useEffect } from 'react';
import { PlusCircle, X, Save, Edit } from 'lucide-react';
import { Transaction, Expenses } from '../types';
import { calculateTransaction } from '../utils';
import { DRIVER_NAMES } from '../drivers';

interface TransactionFormProps {
  initialData?: Transaction | null;
  onSave: (transaction: Transaction) => void;
  onClose: () => void;
}

const InputGroup = ({ label, value, onChange, type = "number", placeholder = "0", list }: any) => (
  <div className="flex flex-col gap-2">
    <label className="text-base font-bold text-slate-700">{label}</label>
    <input
      type={type}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      list={list}
      className="w-full bg-white text-slate-900 border border-slate-300 rounded-lg px-4 py-3 text-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all placeholder:text-slate-400"
    />
  </div>
);

const TransactionForm: React.FC<TransactionFormProps> = ({ initialData, onSave, onClose }) => {
  const [formData, setFormData] = useState({
    id: '',
    date: new Date().toISOString().split('T')[0],
    driverName: '',
    vehicleNumber: '',
    supervisor: '',
    branchesCount: '',
    route: '',
    custodyAmount: '',
    cashRepayment: '',
    notes: '',
  });

  const [expenses, setExpenses] = useState<Expenses>({
    maintenance: 0,
    trafficFines: 0,
    tips: 0,
    fuel: 0,
    scale: 0,
    roadTolls: 0,
  });

  useEffect(() => {
    if (initialData) {
      setFormData({
        id: initialData.id,
        date: initialData.date.split('T')[0],
        driverName: initialData.driverName,
        vehicleNumber: initialData.vehicleNumber,
        supervisor: initialData.supervisor,
        branchesCount: initialData.branchesCount.toString(),
        route: initialData.route,
        custodyAmount: initialData.custodyAmount.toString(),
        cashRepayment: initialData.cashRepayment ? initialData.cashRepayment.toString() : '',
        notes: initialData.notes || '',
      });
      setExpenses(initialData.expenses);
    }
  }, [initialData]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const totalExpenses = Number(expenses.fuel) + Number(expenses.roadTolls) + Number(expenses.scale) + Number(expenses.maintenance) + Number(expenses.tips) + Number(expenses.trafficFines);
    const custody = Number(formData.custodyAmount) || 0;
    const cash = Number(formData.cashRepayment) || 0;
    const netBalance = (totalExpenses + cash) - custody;
    let settlementDate = initialData?.settlementDate;
    if (netBalance === 0) {
        settlementDate = formData.date;
    }

    const transaction = calculateTransaction({
      id: formData.id || undefined,
      date: formData.date,
      driverName: formData.driverName,
      vehicleNumber: formData.vehicleNumber,
      supervisor: formData.supervisor,
      branchesCount: Number(formData.branchesCount) || 0,
      route: formData.route,
      custodyAmount: Number(formData.custodyAmount) || 0,
      cashRepayment: Number(formData.cashRepayment) || 0,
      settlementDate: settlementDate,
      expenses: {
        maintenance: Number(expenses.maintenance),
        trafficFines: Number(expenses.trafficFines),
        tips: Number(expenses.tips),
        fuel: Number(expenses.fuel),
        scale: Number(expenses.scale),
        roadTolls: Number(expenses.roadTolls),
      },
      notes: formData.notes
    });
    onSave(transaction);
    onClose();
  };

  const handleExpenseChange = (key: keyof Expenses, value: string) => setExpenses(prev => ({ ...prev, [key]: value }));
  const val = (v: any) => (v === 0 || v === '0') ? '' : v;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center p-6 border-b sticky top-0 bg-white z-10">
          <h2 className="text-3xl font-bold text-slate-800 flex items-center gap-2">
            {initialData ? <Edit className="w-8 h-8 text-blue-600" /> : <PlusCircle className="w-8 h-8 text-blue-600" />}
            {initialData ? 'تعديل الحركة' : 'تسجيل حركة جديدة'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors"><X className="w-8 h-8 text-slate-500" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-8">
          <datalist id="driver-list">
            {DRIVER_NAMES.map(name => <option key={name} value={name} />)}
          </datalist>
          <div className="bg-blue-50/50 p-6 rounded-xl border border-blue-100">
            <h3 className="text-lg font-bold text-blue-800 mb-4 pb-2 border-b border-blue-100">بيانات الرحلة الأساسية</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <InputGroup label="التاريخ" type="date" value={formData.date} onChange={(e: any) => setFormData({...formData, date: e.target.value})} />
              <InputGroup label="اسم السائق" type="text" placeholder="مثال: محمود ربيع" value={formData.driverName} onChange={(e: any) => setFormData({...formData, driverName: e.target.value})} list="driver-list" />
              <InputGroup label="رقم السيارة" type="text" placeholder="مثال: 4129" value={formData.vehicleNumber} onChange={(e: any) => setFormData({...formData, vehicleNumber: e.target.value})} />
              <InputGroup label="المشرف" type="text" placeholder="مثال: محي" value={formData.supervisor} onChange={(e: any) => setFormData({...formData, supervisor: e.target.value})} />
              <InputGroup label="عدد الفروع" type="number" placeholder="مثال: 9" value={val(formData.branchesCount)} onChange={(e: any) => setFormData({...formData, branchesCount: e.target.value})} />
              <InputGroup label="خط السير" type="text" placeholder="مثال: أسوان" value={formData.route} onChange={(e: any) => setFormData({...formData, route: e.target.value})} />
              <div className="col-span-1 lg:col-span-2 grid grid-cols-2 gap-6">
                 <InputGroup label="العهدة (المبلغ المستلم)" placeholder="0" value={val(formData.custodyAmount)} onChange={(e: any) => setFormData({...formData, custodyAmount: e.target.value})} />
                 <InputGroup label="نقدي (تم توريده)" placeholder="0" value={val(formData.cashRepayment)} onChange={(e: any) => setFormData({...formData, cashRepayment: e.target.value})} />
              </div>
            </div>
          </div>
          <div className="bg-orange-50/50 p-6 rounded-xl border border-orange-100">
            <h3 className="text-lg font-bold text-orange-800 mb-4 pb-2 border-b border-orange-100">تفاصيل المصاريف (الفواتير)</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
              <InputGroup label="كارتة طريق" value={val(expenses.roadTolls)} onChange={(e: any) => handleExpenseChange('roadTolls', e.target.value)} />
              <InputGroup label="ميزان" value={val(expenses.scale)} onChange={(e: any) => handleExpenseChange('scale', e.target.value)} />
              <InputGroup label="سولار (وقود)" value={val(expenses.fuel)} onChange={(e: any) => handleExpenseChange('fuel', e.target.value)} />
               <InputGroup label="اكرامية" value={val(expenses.tips)} onChange={(e: any) => handleExpenseChange('tips', e.target.value)} />
              <InputGroup label="مصالحة مرورية" value={val(expenses.trafficFines)} onChange={(e: any) => handleExpenseChange('trafficFines', e.target.value)} />
              <InputGroup label="صيانة" value={val(expenses.maintenance)} onChange={(e: any) => handleExpenseChange('maintenance', e.target.value)} />
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-base font-bold text-slate-700">ملاحظات إضافية</label>
            <textarea value={formData.notes} onChange={(e) => setFormData({...formData, notes: e.target.value})} rows={3} className="w-full bg-white text-slate-900 border border-slate-300 rounded-lg px-4 py-3 text-lg focus:ring-2 focus:ring-blue-500 outline-none placeholder:text-slate-400"></textarea>
          </div>
          <div className="pt-4 border-t flex justify-end gap-3">
             <button type="button" onClick={onClose} className="px-8 py-3 rounded-lg text-slate-600 font-medium hover:bg-slate-100 transition-colors text-lg">إلغاء</button>
            <button type="submit" className="px-8 py-3 rounded-lg bg-blue-600 text-white font-bold hover:bg-blue-700 transition-colors flex items-center gap-2 shadow-lg shadow-blue-200 text-lg"><Save className="w-6 h-6" />{initialData ? 'حفظ التعديلات' : 'حفظ البيانات'}</button>
          </div>
        </form>
      </div>
    </div>
  );
};
export default TransactionForm;`,
  'components/TransactionTable.tsx': `import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Transaction, BalanceStatus, Expenses } from '../types';
import { formatCurrency, formatDate, calculateTransaction, toArabicNumerals, getArabicDayName } from '../utils';
import { Trash2, Edit, Check, ChevronUp, Filter, X, Search } from 'lucide-react';
import { DRIVER_NAMES } from '../drivers';

interface TransactionTableProps {
  transactions: Transaction[];
  onDelete: (id: string) => void;
  onEdit: (transaction: Transaction) => void;
  onCashUpdate: (id: string, value: number) => void;
  onQuickAdd: (transaction: Transaction) => void;
  onSettlementDateUpdate: (id: string, date: string) => void;
  isExternalFilter: boolean;
}

const getColumnValue = (t: Transaction, key: string): string => {
  switch (key) {
    case 'day': return getArabicDayName(t.date);
    case 'date': return t.date.split('T')[0];
    case 'driverName': return t.driverName || '';
    case 'vehicleNumber': return String(t.vehicleNumber || '');
    case 'supervisor': return t.supervisor || '';
    case 'branchesCount': return String(t.branchesCount || 0);
    case 'route': return t.route || '';
    case 'custodyAmount': return String(t.custodyAmount || 0);
    case 'roadTolls': return String(t.expenses?.roadTolls || 0);
    case 'scale': return String(t.expenses?.scale || 0);
    case 'fuel': return String(t.expenses?.fuel || 0);
    case 'tips': return String(t.expenses?.tips || 0);
    case 'trafficFines': return String(t.expenses?.trafficFines || 0);
    case 'maintenance': return String(t.expenses?.maintenance || 0);
    case 'totalExpenses': return String(t.totalExpenses || 0);
    case 'cashRepayment': return String(t.cashRepayment || 0);
    case 'settlementDate': return t.settlementDate ? t.settlementDate.split('T')[0] : '';
    case 'status': return t.status || '';
    default: return '';
  }
};

const TransactionTable: React.FC<TransactionTableProps> = ({ transactions, onDelete, onEdit, onCashUpdate, onQuickAdd, onSettlementDateUpdate, isExternalFilter }) => {
  const defaultNewRow = {
    date: new Date().toISOString().split('T')[0],
    driverName: '',
    vehicleNumber: '',
    supervisor: '',
    branchesCount: '',
    route: '',
    custodyAmount: '',
    cashRepayment: '',
    expenses: { fuel: '', roadTolls: '', scale: '', maintenance: '', tips: '', trafficFines: '' },
    notes: ''
  };

  const [newRow, setNewRow] = useState(defaultNewRow);
  const [dailyManualInputs, setDailyManualInputs] = useState<Record<string, string>>({});
  const [visibleCount, setVisibleCount] = useState(50);
  
  const [openFilterColumn, setOpenFilterColumn] = useState<string | null>(null);
  const [activeFilters, setActiveFilters] = useState<Record<string, string[]>>({});
  const [filterSearchQuery, setFilterSearchQuery] = useState('');

  const handleLoadMore = () => {
    setVisibleCount(prev => prev + 50);
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if ((e.target as HTMLElement).closest('.filter-container')) return;
      setOpenFilterColumn(null);
      setFilterSearchQuery('');
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getUniqueValues = (key: string) => {
    const values = new Set<string>();
    transactions.forEach(t => {
      const val = getColumnValue(t, key);
      if (val !== undefined && val !== null) values.add(val);
    });
    return Array.from(values).sort();
  };

  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      return Object.entries(activeFilters).every(([key, selectedValues]) => {
        const values = selectedValues as string[];
        if (!values || values.length === 0) return true; 
        const val = getColumnValue(t, key);
        return values.includes(val);
      });
    });
  }, [transactions, activeFilters]);

  const isFiltering = isExternalFilter || Object.values(activeFilters).some((v: any) => v && v.length > 0);

  const visibleTransactions = useMemo(() => {
    if (filteredTransactions.length <= visibleCount) return filteredTransactions;
    return filteredTransactions.slice(filteredTransactions.length - visibleCount);
  }, [filteredTransactions, visibleCount]);

  const liveCalculations = useMemo(() => {
    const expenses = {
      fuel: Number(newRow.expenses.fuel) || 0,
      roadTolls: Number(newRow.expenses.roadTolls) || 0,
      scale: Number(newRow.expenses.scale) || 0,
      maintenance: Number(newRow.expenses.maintenance) || 0,
      tips: Number(newRow.expenses.tips) || 0,
      trafficFines: Number(newRow.expenses.trafficFines) || 0,
    };
    
    const totalExpenses = Object.values(expenses).reduce((a, b) => a + b, 0);
    const custody = Number(newRow.custodyAmount) || 0;
    const cash = Number(newRow.cashRepayment) || 0;
    const netBalance = (totalExpenses + cash) - custody;

    return { totalExpenses, netBalance };
  }, [newRow]);

  const dailyTotals = useMemo(() => {
    if (isFiltering) return {};
    
    const totals: Record<string, any> = {};
    filteredTransactions.forEach(t => {
      const dateKey = t.date.split('T')[0];
      if (!totals[dateKey]) {
        totals[dateKey] = {
          custody: 0, ahmedCustody: 0, fuel: 0, roadTolls: 0, scale: 0, 
          maintenance: 0, tips: 0, trafficFines: 0, totalExpenses: 0, 
          cashRepayment: 0, netBalance: 0
        };
      }
      totals[dateKey].custody += t.custodyAmount;
      if (t.supervisor && t.supervisor.includes('احمد')) {
        totals[dateKey].ahmedCustody += t.custodyAmount;
      }
      totals[dateKey].fuel += (t.expenses.fuel || 0);
      totals[dateKey].roadTolls += (t.expenses.roadTolls || 0);
      totals[dateKey].scale += (t.expenses.scale || 0);
      totals[dateKey].maintenance += (t.expenses.maintenance || 0);
      totals[dateKey].tips += (t.expenses.tips || 0);
      totals[dateKey].trafficFines += (t.expenses.trafficFines || 0);
      totals[dateKey].totalExpenses += t.totalExpenses;
      totals[dateKey].cashRepayment += (t.cashRepayment || 0);
      totals[dateKey].netBalance += t.netBalance;
    });
    return totals;
  }, [filteredTransactions, isFiltering]);

  const grandTotal = useMemo(() => {
      if (!isFiltering) return null;
      return filteredTransactions.reduce((acc, t) => ({
          custody: acc.custody + t.custodyAmount,
          roadTolls: acc.roadTolls + (t.expenses.roadTolls || 0),
          scale: acc.scale + (t.expenses.scale || 0),
          fuel: acc.fuel + (t.expenses.fuel || 0),
          tips: acc.tips + (t.expenses.tips || 0),
          trafficFines: acc.trafficFines + (t.expenses.trafficFines || 0),
          maintenance: acc.maintenance + (t.expenses.maintenance || 0),
          totalExpenses: acc.totalExpenses + t.totalExpenses,
          cashRepayment: acc.cashRepayment + (t.cashRepayment || 0),
          netBalance: acc.netBalance + t.netBalance
      }), { custody: 0, roadTolls: 0, scale: 0, fuel: 0, tips: 0, trafficFines: 0, maintenance: 0, totalExpenses: 0, cashRepayment: 0, netBalance: 0 });
  }, [filteredTransactions, isFiltering]);

  const handleQuickSave = () => {
    if (!newRow.driverName) return;
    const transaction = calculateTransaction({
      date: newRow.date,
      driverName: newRow.driverName,
      vehicleNumber: newRow.vehicleNumber,
      supervisor: newRow.supervisor,
      branchesCount: Number(newRow.branchesCount) || 0,
      route: newRow.route,
      custodyAmount: Number(newRow.custodyAmount) || 0,
      cashRepayment: Number(newRow.cashRepayment) || 0,
      settlementDate: liveCalculations.netBalance === 0 ? newRow.date : undefined,
      expenses: {
        fuel: Number(newRow.expenses.fuel) || 0,
        roadTolls: Number(newRow.expenses.roadTolls) || 0,
        scale: Number(newRow.expenses.scale) || 0,
        maintenance: Number(newRow.expenses.maintenance) || 0,
        tips: Number(newRow.expenses.tips) || 0,
        trafficFines: Number(newRow.expenses.trafficFines) || 0,
      },
      notes: newRow.notes
    });
    onQuickAdd(transaction);
    setNewRow(defaultNewRow);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleQuickSave();
  };

  const updateNewRow = (field: string, value: any) => setNewRow(prev => ({ ...prev, [field]: value }));
  const updateNewExpense = (field: keyof Expenses, value: any) => setNewRow(prev => ({ ...prev, expenses: { ...prev.expenses, [field]: value } }));

  const toggleFilter = (key: string, value: string) => {
    setActiveFilters(prev => {
      const current = prev[key];
      const allValues = getUniqueValues(key);
      const currentSelection = current === undefined ? allValues : current;

      if (currentSelection.includes(value)) {
         const newSelection = currentSelection.filter(v => v !== value);
         return { ...prev, [key]: newSelection };
      } else {
         const newSelection = [...currentSelection, value];
         if (newSelection.length === allValues.length) {
            const { [key]: _, ...rest } = prev;
            return rest;
         }
         return { ...prev, [key]: newSelection };
      }
    });
  };

  const FilterHeader = ({ label, columnKey, width, className }: { label: string, columnKey: string, width: string, className?: string }) => {
    const uniqueValues = useMemo(() => getUniqueValues(columnKey), [transactions, columnKey]);
    
    // Safety check for toLowerCase on potentially non-string values
    const filteredUniqueValues = useMemo(() => 
      uniqueValues.filter(v => String(v).toLowerCase().includes(filterSearchQuery.toLowerCase())),
      [uniqueValues, filterSearchQuery]
    );
    
    const isActive = activeFilters[columnKey] !== undefined;
    const isOpen = openFilterColumn === columnKey;
    const isAllSelected = activeFilters[columnKey] === undefined || activeFilters[columnKey].length === uniqueValues.length;

    const handleSelectAll = () => {
        if (isAllSelected) {
            setActiveFilters(prev => ({ ...prev, [columnKey]: [] }));
        } else {
            setActiveFilters(prev => {
                const { [columnKey]: _, ...rest } = prev;
                return rest;
            });
        }
    };

    return (
      <th className={\`\${width} px-1 py-2 text-center relative group \${className || ''}\`}>
        <div className="flex items-center justify-center gap-1">
           <span>{label}</span>
           <button 
             onClick={(e) => { e.stopPropagation(); setOpenFilterColumn(isOpen ? null : columnKey); setFilterSearchQuery(''); }}
             className={\`p-0.5 rounded hover:bg-slate-200 \${isActive ? 'text-blue-600 bg-blue-50' : 'text-slate-400 opacity-50 group-hover:opacity-100'}\`}
           >
             <Filter className="w-3 h-3" strokeWidth={3} />
           </button>
        </div>
        
        {isOpen && (
           <div className="filter-container absolute top-full right-0 mt-1 w-56 bg-white rounded-lg shadow-xl border border-slate-200 z-50 text-right overflow-hidden flex flex-col max-h-80">
             <div className="p-2 border-b border-slate-700 bg-slate-900 flex flex-col gap-2 rounded-t-lg">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-300">تصفية {label}</span>
                  <button onClick={() => setOpenFilterColumn(null)}><X className="w-4 h-4 text-slate-400 hover:text-white" /></button>
                </div>
                {/* Search box with white font as requested */}
                <div className="relative">
                  <input 
                    autoFocus
                    type="text" 
                    placeholder="اكتب للبحث..."
                    value={filterSearchQuery}
                    onChange={(e) => setFilterSearchQuery(e.target.value)}
                    className="w-full text-xs p-2 pr-8 bg-slate-800 border border-slate-700 rounded outline-none focus:border-blue-500 text-white placeholder:text-slate-500 shadow-inner"
                  />
                  <Search className="w-3 h-3 text-slate-500 absolute right-2 top-1/2 -translate-y-1/2" />
                </div>
             </div>
             <div className="overflow-y-auto flex-1 p-2 space-y-1 bg-white">
                {!filterSearchQuery && (
                  <label className="flex items-center gap-2 cursor-pointer hover:bg-slate-50 p-1.5 rounded border-b border-slate-100 mb-1">
                      <input 
                          type="checkbox"
                          checked={isAllSelected}
                          onChange={handleSelectAll}
                          className="rounded text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
                      />
                      <span className="text-xs font-bold text-slate-800">اختيار الكل</span>
                  </label>
                )}

                {filteredUniqueValues.map(val => {
                   const isChecked = activeFilters[columnKey] === undefined || activeFilters[columnKey].includes(val);
                   return (
                     <label key={val} className="flex items-center gap-2 cursor-pointer hover:bg-slate-50 p-1.5 rounded">
                       <input 
                         type="checkbox" 
                         checked={isChecked}
                         onChange={() => toggleFilter(columnKey, val)}
                         className="rounded text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
                       />
                       <span className="text-xs text-slate-700 truncate">{val === 'CREDIT' ? 'له' : val === 'DEBIT' ? 'عليه' : val === 'BALANCED' ? 'خالص' : val}</span>
                     </label>
                   )
                })}
                {filteredUniqueValues.length === 0 && <div className="text-center py-4 text-xs text-slate-400">لا توجد نتائج</div>}
             </div>
           </div>
        )}
      </th>
    );
  };

  const renderBalanceCell = (amount: number, status: string | BalanceStatus) => {
      let colorClass = "bg-green-100 text-green-900 font-bold border-green-300";
      let label = "خالص";
      if (amount > 0) {
        colorClass = "bg-yellow-100 text-yellow-900 font-bold border-yellow-300";
        label = "له";
      } else if (amount < 0) {
        colorClass = "bg-red-100 text-red-900 font-bold border-red-300";
        label = "عليه";
      }
      return (
        <div className={\`px-1 py-1 rounded border text-center flex flex-col items-center justify-center w-full h-full \${colorClass}\`}>
          <span className="text-base font-black leading-none">{formatCurrency(Math.abs(amount))}</span>
          <span className="text-[10px] opacity-80">{label}</span>
        </div>
      );
  };

  const inputStyle = "w-full text-base px-1 py-1 border border-slate-300 rounded bg-white text-slate-900 focus:ring-1 focus:ring-blue-500 outline-none transition-shadow placeholder:text-slate-400 text-center";
  const numCellClass = "px-1 py-2 whitespace-nowrap text-center font-bold text-lg";

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col max-h-[75vh]">
      <datalist id="quick-driver-list">
        {DRIVER_NAMES.map(name => <option key={name} value={name} />)}
      </datalist>
      <div 
        dir="ltr"
        className={\`overflow-auto flex-1 [&::-webkit-scrollbar]:w-3 [&::-webkit-scrollbar]:h-3 [&::-webkit-scrollbar-track]:bg-slate-100 [&::-webkit-scrollbar-thumb]:bg-slate-600 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-slate-700\`}
      >
        <table dir="rtl" className="w-full text-sm text-right border-collapse relative">
          <thead className="bg-slate-50 text-slate-700 border-b border-slate-200 font-bold sticky top-0 z-10 shadow-sm text-sm select-none">
            <tr>
              <FilterHeader label="اليوم" columnKey="day" width="w-16" />
              <FilterHeader label="التاريخ" columnKey="date" width="w-20" />
              <FilterHeader label="السائق" columnKey="driverName" width="w-24" />
              <FilterHeader label="السيارة" columnKey="vehicleNumber" width="w-16" />
              <FilterHeader label="المشرف" columnKey="supervisor" width="w-16" />
              <FilterHeader label="الفروع" columnKey="branchesCount" width="w-12" />
              <FilterHeader label="الخط" columnKey="route" width="w-16" />
              
              <FilterHeader label="العهدة" columnKey="custodyAmount" width="w-20" />
              
              <FilterHeader label="كارتة" columnKey="roadTolls" width="w-12" />
              <FilterHeader label="ميزان" columnKey="scale" width="w-12" />
              <FilterHeader label="سولار" columnKey="fuel" width="w-12" />
              <FilterHeader label="اكرامية" columnKey="tips" width="w-12" />
              <FilterHeader label="مصالحة" columnKey="trafficFines" width="w-12" />
              <FilterHeader label="صيانة" columnKey="maintenance" width="w-12" />
              <FilterHeader label="المصاريف" columnKey="totalExpenses" width="w-20" />
              
              <FilterHeader label="نقدي" columnKey="cashRepayment" width="min-w-[160px]" className="text-green-800 bg-green-50/50" />
              <FilterHeader label="ت. التسوية" columnKey="settlementDate" width="w-28" className="text-slate-700 bg-slate-50 text-xs" />

              <FilterHeader label="الصافي" columnKey="status" width="w-20" />
              <th className="px-1 py-2 w-20 text-center font-bold text-indigo-800 bg-indigo-50/50">تراكمي</th>
              <th className="px-1 py-2 w-32 text-center bg-slate-50">ملاحظات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-base">
             {visibleTransactions.length === 0 && (
                <tr><td colSpan={20} className="text-center py-8 text-slate-400">لا توجد بيانات تطابق التصفية الحالية</td></tr>
             )}
             {filteredTransactions.length > visibleCount && (
              <tr>
                <td colSpan={20} className="p-2 text-center bg-slate-50">
                  <button 
                    onClick={handleLoadMore}
                    className="flex items-center justify-center gap-2 mx-auto px-4 py-2 text-blue-600 font-bold hover:bg-blue-50 rounded-lg transition-colors text-sm"
                  >
                    <ChevronUp className="w-4 h-4" />
                    عرض المعاملات السابقة
                  </button>
                </td>
              </tr>
            )}
            {visibleTransactions.map((t, index) => {
              const cumBal = t.cumulativeBalance || 0;
              const dateKey = t.date.split('T')[0];
              const isNewDay = index > 0 && dateKey !== visibleTransactions[index - 1].date.split('T')[0];
              const isLastOfDay = index === visibleTransactions.length - 1 || dateKey !== visibleTransactions[index + 1].date.split('T')[0];
              
              let rowClass = "hover:bg-slate-50 transition-colors group";
              if (t.supervisor && t.supervisor.includes('احمد')) {
                rowClass = "bg-amber-100 hover:bg-amber-200 transition-colors group";
              }

              let driverColorClass = "text-slate-900";
              if (t.netBalance > 0) driverColorClass = "text-yellow-600";
              else if (t.netBalance < 0) driverColorClass = "text-red-600";
              else driverColorClass = "text-green-600";

              return (
                <React.Fragment key={t.id}>
                  <tr className={\`\${rowClass} \${isNewDay ? '!border-t-2 !border-slate-900' : ''}\`}>
                    <td className="px-1 py-2 text-center text-slate-500 text-sm bg-slate-50/50">{getArabicDayName(t.date)}</td>
                    <td className="px-1 py-2 text-center text-sm">{formatDate(t.date)}</td>
                    <td className={\`px-1 py-2 text-center font-bold text-sm \${driverColorClass} break-words\`}>{t.driverName}</td>
                    <td className="px-1 py-2 text-center font-bold text-slate-700 text-lg">{toArabicNumerals(t.vehicleNumber)}</td>
                    <td className="px-1 py-2 text-center text-sm text-slate-700">{t.supervisor}</td>
                    <td className="px-1 py-2 text-center font-bold text-lg text-slate-900">{toArabicNumerals(t.branchesCount) || '-'}</td>
                    <td className="px-1 py-2 text-center text-sm">{t.route}</td>
                    <td className="px-1 py-2 text-center font-bold text-blue-700 bg-blue-50/30 text-lg">{formatCurrency(t.custodyAmount)}</td>
                    
                    <td className={numCellClass}>{t.expenses.roadTolls ? toArabicNumerals(t.expenses.roadTolls) : '-'}</td>
                    <td className={numCellClass}>{t.expenses.scale ? toArabicNumerals(t.expenses.scale) : '-'}</td>
                    <td className={numCellClass}>{t.expenses.fuel ? toArabicNumerals(t.expenses.fuel) : '-'}</td>
                    <td className={numCellClass}>{t.expenses.tips ? toArabicNumerals(t.expenses.tips) : '-'}</td>
                    <td className={numCellClass}>{t.expenses.trafficFines ? toArabicNumerals(t.expenses.trafficFines) : '-'}</td>
                    <td className={numCellClass}>{t.expenses.maintenance ? toArabicNumerals(t.expenses.maintenance) : '-'}</td>

                    <td className="px-1 py-2 text-center font-bold text-slate-900 text-lg">{formatCurrency(t.totalExpenses)}</td>
                    
                    <td className="px-1 py-2 bg-green-50/30 min-w-[160px]">
                      <input type="number" value={t.cashRepayment === 0 ? '' : t.cashRepayment} placeholder="-" onChange={(e) => onCashUpdate(t.id, Number(e.target.value))} className="w-full px-1 py-1 text-base text-center font-bold text-green-700 bg-white/50 border border-green-300 rounded focus:ring-1 focus:ring-green-500 outline-none" />
                    </td>
                    <td className="px-1 py-2">
                      <input type="date" value={t.settlementDate ? t.settlementDate.split('T')[0] : ''} onChange={(e) => onSettlementDateUpdate(t.id, e.target.value)} className="w-full bg-transparent text-sm text-slate-600 border-none focus:ring-0 text-center p-0" />
                    </td>
                    <td className="px-1 py-1">{renderBalanceCell(t.netBalance, t.status)}</td>
                    <td className="px-1 py-1 bg-indigo-50/20">{renderBalanceCell(cumBal, 'BALANCED')}</td>
                    <td className="px-1 py-2 relative">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs text-slate-700 truncate w-full" title={t.notes}>{t.notes || '-'}</span>
                        <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity absolute left-0 bg-white shadow-sm border rounded">
                          <button onClick={() => onEdit(t)} className="p-1 text-slate-400 hover:text-blue-600 hover:bg-blue-50"><Edit className="w-4 h-4" /></button>
                          <button onClick={() => onDelete(t.id)} className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </div>
                    </td>
                  </tr>
                  {!isFiltering && isLastOfDay && dailyTotals[dateKey] && (() => {
                     const total = dailyTotals[dateKey];
                     const adjustedCustody = total.custody - total.ahmedCustody;
                     const manualAmount = Number(dailyManualInputs[dateKey]) || 0;
                     const difference = manualAmount - adjustedCustody;
                     return (
                      <tr className="bg-slate-800 text-white font-bold border-t-2 border-slate-900 text-sm">
                         <td className="px-1 py-2 text-center" colSpan={7}>
                            <div className="flex flex-col gap-0.5 items-start">
                               <span>{formatDate(t.date)}</span>
                               <span className="text-xs font-normal text-slate-300 opacity-75">بدون أحمد: {formatCurrency(adjustedCustody)}</span>
                            </div>
                         </td>
                         <td className="px-1 py-2 text-center text-lg text-blue-200">{formatCurrency(total.custody)}</td>
                         <td className="px-0.5 py-2 text-center text-base opacity-75">{toArabicNumerals(total.roadTolls)}</td>
                         <td className="px-0.5 py-2 text-center text-base opacity-75">{toArabicNumerals(total.scale)}</td>
                         <td className="px-0.5 py-2 text-center text-base opacity-75">{toArabicNumerals(total.fuel)}</td>
                         <td className="px-0.5 py-2 text-center text-base opacity-75">{toArabicNumerals(total.tips)}</td>
                         <td className="px-0.5 py-2 text-center text-base opacity-75">{toArabicNumerals(total.trafficFines)}</td>
                         <td className="px-0.5 py-2 text-center text-base opacity-75">{toArabicNumerals(total.maintenance)}</td>
                         <td className="px-1 py-2 text-center text-lg text-orange-200">{formatCurrency(total.totalExpenses)}</td>
                         <td className="px-1 py-2 text-center text-lg text-green-200 min-w-[160px]">{formatCurrency(total.cashRepayment)}</td>
                         <td colSpan={1}></td>
                         <td className="px-1 py-2 text-center" colSpan={4}>
                            <div className="flex items-center gap-1 justify-end px-1 text-xs">
                               <div className="flex flex-col items-center"><span className="text-[10px] text-slate-400">عهدة</span><span className="text-blue-200">{formatCurrency(adjustedCustody)}</span></div>
                               <span>-</span>
                               <div className="flex flex-col items-center"><span className="text-[10px] text-slate-400">يدوي</span><input type="number" value={dailyManualInputs[dateKey] || ''} onChange={(e) => setDailyManualInputs(prev => ({...prev, [dateKey]: e.target.value}))} className="w-16 px-1 py-0 text-center text-slate-900 rounded font-bold bg-white text-sm border-white" placeholder="0" /></div>
                               <span>=</span>
                               <div className="flex flex-col items-center"><span className="text-[10px] text-slate-400">متبقي</span><span className={\`text-base font-bold \${difference < 0 ? 'text-red-400' : 'text-green-400'}\`}>{formatCurrency(difference)}</span></div>
                            </div>
                         </td>
                      </tr>
                     );
                  })()}
                </React.Fragment>
              );
            })}
            
            {isFiltering && grandTotal && (
               <tr className="bg-slate-900 text-white font-bold text-sm border-t-4 border-slate-700">
                  <td colSpan={7} className="px-4 py-3 text-center text-xl">إجمالي التصفية</td>
                  <td className="px-1 py-2 text-center text-xl text-blue-300">{formatCurrency(grandTotal.custody)}</td>
                  <td className="px-0.5 py-2 text-center text-lg text-slate-300">{toArabicNumerals(grandTotal.roadTolls)}</td>
                  <td className="px-0.5 py-2 text-center text-lg text-slate-300">{toArabicNumerals(grandTotal.scale)}</td>
                  <td className="px-0.5 py-2 text-center text-lg text-slate-300">{toArabicNumerals(grandTotal.fuel)}</td>
                  <td className="px-0.5 py-2 text-center text-lg text-slate-300">{toArabicNumerals(grandTotal.tips)}</td>
                  <td className="px-0.5 py-2 text-center text-lg text-slate-300">{toArabicNumerals(grandTotal.trafficFines)}</td>
                  <td className="px-0.5 py-2 text-center text-lg text-slate-300">{toArabicNumerals(grandTotal.maintenance)}</td>
                  <td className="px-1 py-2 text-center text-xl text-orange-300">{formatCurrency(grandTotal.totalExpenses)}</td>
                  <td className="px-1 py-2 text-center text-xl text-green-300 min-w-[160px]">{formatCurrency(grandTotal.cashRepayment)}</td>
                  <td colSpan={1}></td>
                  <td className="px-1 py-2 text-center text-xl">
                      <span className={grandTotal.netBalance > 0 ? 'text-yellow-300' : grandTotal.netBalance < 0 ? 'text-red-300' : 'text-green-300'}>
                         {formatCurrency(Math.abs(grandTotal.netBalance))}
                      </span>
                  </td>
                  <td colSpan={2}></td>
               </tr>
            )}

            <tr className="bg-white border-t border-slate-200 hover:bg-slate-50 transition-colors">
               <td className="px-1 py-2 text-center text-slate-400 text-sm">{newRow.date ? getArabicDayName(newRow.date) : '-'}</td>
               <td className="px-1 py-2"><input type="date" value={newRow.date} onChange={e => updateNewRow('date', e.target.value)} onKeyDown={handleKeyDown} className={inputStyle} /></td>
               <td className="px-1 py-2"><input type="text" placeholder="السائق" list="quick-driver-list" value={newRow.driverName} onChange={e => updateNewRow('driverName', e.target.value)} onKeyDown={handleKeyDown} className={inputStyle} /></td>
               <td className="px-1 py-2"><input type="text" placeholder="السيارة" value={newRow.vehicleNumber} onChange={e => updateNewRow('vehicleNumber', e.target.value)} onKeyDown={handleKeyDown} className={inputStyle} /></td>
               <td className="px-1 py-2"><input type="text" placeholder="مشرف" value={newRow.supervisor} onChange={e => updateNewRow('supervisor', e.target.value)} onKeyDown={handleKeyDown} className={inputStyle} /></td>
               <td className="px-1 py-2"><input type="number" placeholder="#" value={newRow.branchesCount} onChange={e => updateNewRow('branchesCount', e.target.value)} onKeyDown={handleKeyDown} className={inputStyle} /></td>
               <td className="px-1 py-2"><input type="text" placeholder="خط" value={newRow.route} onChange={e => updateNewRow('route', e.target.value)} onKeyDown={handleKeyDown} className={inputStyle} /></td>
               <td className="px-1 py-2 bg-blue-50/30"><input type="number" placeholder="عهدة" value={newRow.custodyAmount} onChange={e => updateNewRow('custodyAmount', e.target.value)} onKeyDown={handleKeyDown} className={\`\${inputStyle} text-blue-700 font-bold\`} /></td>
               <td className="px-0.5 py-2"><input type="number" placeholder="ك" value={newRow.expenses.roadTolls} onChange={e => updateNewExpense('roadTolls', e.target.value)} onKeyDown={handleKeyDown} className={inputStyle} /></td>
               <td className="px-0.5 py-2"><input type="number" placeholder="م" value={newRow.expenses.scale} onChange={e => updateNewExpense('scale', e.target.value)} onKeyDown={handleKeyDown} className={inputStyle} /></td>
               <td className="px-0.5 py-2"><input type="number" placeholder="س" value={newRow.expenses.fuel} onChange={e => updateNewExpense('fuel', e.target.value)} onKeyDown={handleKeyDown} className={inputStyle} /></td>
               <td className="px-0.5 py-2"><input type="number" placeholder="إ" value={newRow.expenses.tips} onChange={e => updateNewExpense('tips', e.target.value)} onKeyDown={handleKeyDown} className={inputStyle} /></td>
               <td className="px-0.5 py-2"><input type="number" placeholder="م" value={newRow.expenses.trafficFines} onChange={e => updateNewExpense('trafficFines', e.target.value)} onKeyDown={handleKeyDown} className={inputStyle} /></td>
               <td className="px-0.5 py-2"><input type="number" placeholder="ص" value={newRow.expenses.maintenance} onChange={e => updateNewExpense('maintenance', e.target.value)} onKeyDown={handleKeyDown} className={inputStyle} /></td>
               <td className="px-1 py-2 font-bold text-slate-900 text-center text-lg">{liveCalculations.totalExpenses > 0 ? formatCurrency(liveCalculations.totalExpenses) : '-'}</td>
               <td className="px-1 py-2 bg-green-50/30 min-w-[160px]"><input type="number" placeholder="نقدي" value={newRow.cashRepayment} onChange={e => updateNewRow('cashRepayment', e.target.value)} onKeyDown={handleKeyDown} className={\`\${inputStyle} text-green-700 font-bold border-green-300\`} /></td>
               <td className="px-1 py-2 text-center text-slate-300">-</td>
               <td className="px-1 py-2">
                 <div className={\`px-1 py-1 rounded border text-center flex flex-col items-center justify-center w-full h-full \${liveCalculations.netBalance > 0 ? 'bg-yellow-100 text-yellow-900 font-bold border-yellow-300' : liveCalculations.netBalance < 0 ? 'bg-red-100 text-red-900 font-bold border-red-300' : 'bg-green-100 text-green-900 font-bold border-green-300'}\`}>
                    <span className="text-base font-black leading-none">{liveCalculations.netBalance !== 0 ? formatCurrency(Math.abs(liveCalculations.netBalance)) : '-'}</span>
                    <span className="text-[10px] opacity-80 mt-0.5">{liveCalculations.netBalance > 0 ? 'له' : liveCalculations.netBalance < 0 ? 'عليه' : 'خالص'}</span>
                 </div>
               </td>
               <td className="px-1 py-2 text-center text-slate-300">-</td>
               <td className="px-1 py-2 relative flex items-center gap-1">
                 <input type="text" placeholder="ملاحظات" value={newRow.notes} onChange={e => updateNewRow('notes', e.target.value)} onKeyDown={handleKeyDown} className={inputStyle} />
                 <button onClick={handleQuickSave} disabled={!newRow.driverName} className="p-1 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"><Check className="w-4 h-4" /></button>
               </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default TransactionTable;`,
  'App.tsx': `import React, { useState, useMemo, useEffect } from 'react';
import { 
  Plus, 
  FileSpreadsheet, 
  Download, 
  TrendingUp, 
  Wallet, 
  AlertCircle, 
  Truck,
  Code,
  Save,
  UploadCloud,
  Search,
  Filter,
  Calendar
} from 'lucide-react';
import * as XLSX from 'xlsx';
import TransactionTable from './components/TransactionTable';
import TransactionForm from './components/TransactionForm';
import StatCard from './components/StatCard';
import { SourceCodeViewer } from './components/SourceCodeViewer';
import { Transaction, EXCEL_HEADERS } from './types';
import { calculateTransaction, calculateCumulativeBalances, formatCurrency, getArabicDayName } from './utils';

// Initial Data cleared as requested
const INITIAL_DATA_RAW: any[] = [];

const INITIAL_DATA = INITIAL_DATA_RAW.map((d, i) => calculateTransaction({
  ...d,
  id: \`init-\${i}\`,
  date: new Date('2025-12-05').toISOString(),
  notes: ''
}));

function App() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [isCodeViewOpen, setIsCodeViewOpen] = useState(false);
  
  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'RED' | 'YELLOW' | 'GREEN'>('ALL');
  const [settlementDateFilter, setSettlementDateFilter] = useState('');

  // Manual Stats
  const [manualCustody, setManualCustody] = useState<number | null>(null);

  // Load initial data on mount
  useEffect(() => {
    const saved = localStorage.getItem('abu_omar_transactions');
    if (saved) {
      setTransactions(JSON.parse(saved));
    } else {
      setTransactions(INITIAL_DATA);
    }
  }, []);

  // Save to local storage whenever transactions change
  useEffect(() => {
    localStorage.setItem('abu_omar_transactions', JSON.stringify(transactions));
  }, [transactions]);

  const handleSaveTransaction = (transaction: Transaction) => {
    setTransactions(prev => {
      let updated;
      if (editingTransaction) {
        updated = prev.map(t => t.id === transaction.id ? transaction : t);
      } else {
        // Append new transactions to the END
        updated = [...prev, transaction];
      }
      setEditingTransaction(null);
      return updated;
    });
  };

  const handleDeleteTransaction = (id: string) => {
    if (window.confirm('هل أنت متأكد من حذف هذه الحركة؟')) {
      setTransactions(prev => prev.filter(t => t.id !== id));
    }
  };

  const handleEditTransaction = (transaction: Transaction) => {
    setEditingTransaction(transaction);
    setIsFormOpen(true);
  };

  const handleInlineCashUpdate = (id: string, val: number) => {
    setTransactions(prev => prev.map(t => {
      if (t.id === id) {
        // When cash is entered, auto-set Settlement Date to Today if not already set or if cash changed
        const today = new Date().toISOString();
        return calculateTransaction({ 
          ...t, 
          cashRepayment: val,
          settlementDate: val > 0 ? today : t.settlementDate 
        });
      }
      return t;
    }));
  };

  const handleInlineSettlementDateUpdate = (id: string, date: string) => {
    setTransactions(prev => prev.map(t => {
      if (t.id === id) {
        return { ...t, settlementDate: date };
      }
      return t;
    }));
  };

  const handleImportExcel = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const bstr = evt.target?.result;
      const wb = XLSX.read(bstr, { type: 'binary', cellDates: true });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const data = XLSX.utils.sheet_to_json(ws, { header: 1 }) as any[][];
      
      const headerRow = data[0] as string[];
      const hasDayColumn = headerRow && (headerRow[0] === 'اليوم' || headerRow[0] === 'Day');
      const offset = hasDayColumn ? 1 : 0;

      const newTransactions: Transaction[] = (data.slice(1) as any[]).map((row: any) => {
        const expenses = {
          roadTolls: Number(row[7 + offset]) || 0,
          scale: Number(row[8 + offset]) || 0,
          fuel: Number(row[9 + offset]) || 0,
          tips: Number(row[10 + offset]) || 0,
          trafficFines: Number(row[11 + offset]) || 0,
          maintenance: Number(row[12 + offset]) || 0,
        };

        const dateVal = row[0 + offset];
        const dateStr = dateVal ? new Date(dateVal).toISOString() : new Date().toISOString();
        const settlementVal = row[15 + offset];

        return calculateTransaction({
          date: dateStr,
          driverName: row[1 + offset] || '',
          vehicleNumber: row[2 + offset] || '',
          supervisor: row[3 + offset] || '',
          branchesCount: Number(row[4 + offset]) || 0,
          route: row[5 + offset] || '',
          custodyAmount: Number(row[6 + offset]) || 0,
          expenses,
          cashRepayment: Number(row[14 + offset]) || 0,
          settlementDate: settlementVal ? new Date(settlementVal).toISOString() : undefined,
          notes: row[18 + offset] || ''
        });
      });

      setTransactions(prev => [...prev, ...newTransactions]);
    };
    reader.readAsBinaryString(file);
  };

  const handleExportExcel = () => {
    const processedData = calculateCumulativeBalances(transactions).map(t => [
      getArabicDayName(t.date),
      t.date.split('T')[0],
      t.driverName,
      t.vehicleNumber,
      t.supervisor,
      t.branchesCount,
      t.route,
      t.custodyAmount,
      t.expenses.roadTolls,
      t.expenses.scale,
      t.expenses.fuel,
      t.expenses.tips,
      t.expenses.trafficFines,
      t.expenses.maintenance,
      t.totalExpenses,
      t.cashRepayment,
      t.settlementDate ? t.settlementDate.split('T')[0] : '',
      t.netBalance,
      t.cumulativeBalance,
      t.notes
    ]);

    const ws = XLSX.utils.aoa_to_sheet([EXCEL_HEADERS, ...processedData]);
    ws['!cols'] = [
      { wch: 10 },
      { wch: 12 }, { wch: 20 }, { wch: 10 }, { wch: 15 }, { wch: 8 }, 
      { wch: 15 }, { wch: 12 }, { wch: 8 }, { wch: 8 }, { wch: 8 }, 
      { wch: 8 }, { wch: 8 }, { wch: 8 }, { wch: 12 }, { wch: 12 }, { wch: 12 },
      { wch: 12 }, { wch: 15 }, { wch: 30 }
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "العمليات");
    XLSX.writeFile(wb, "تقرير_حركات_السائقين.xlsx", { cellDates: true });
  };

  const handleBackupData = () => {
    const dataStr = JSON.stringify(transactions, null, 2);
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = \`abu_omar_backup_\${new Date().toISOString().split('T')[0]}.json\`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleRestoreBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        if (Array.isArray(json)) {
          if (window.confirm('سيتم استبدال البيانات الحالية بالنسخة الاحتياطية. هل أنت متأكد؟')) {
            setTransactions(json);
          }
        } else {
          alert('ملف النسخة الاحتياطية غير صالح');
        }
      } catch (err) {
        alert('حدث خطأ أثناء قراءة الملف');
      }
    };
    reader.readAsText(file);
  };

  const processedTransactions = useMemo(() => {
    let filtered = transactions;
    
    // 1. Search Filter
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(t => 
        (t.driverName || '').toLowerCase().includes(q) ||
        String(t.vehicleNumber || '').includes(q) ||
        (t.route || '').includes(q) ||
        (t.supervisor || '').includes(q)
      );
    }

    // 2. Status (Color) Filter
    if (statusFilter !== 'ALL') {
      filtered = filtered.filter(t => {
        if (statusFilter === 'YELLOW') return t.netBalance > 0;
        if (statusFilter === 'RED') return t.netBalance < 0;
        if (statusFilter === 'GREEN') return t.netBalance === 0;
        return true;
      });
    }

    // 3. Settlement Date Filter
    if (settlementDateFilter) {
      filtered = filtered.filter(t => 
        t.settlementDate && t.settlementDate.split('T')[0] === settlementDateFilter
      );
    }

    return calculateCumulativeBalances(filtered);
  }, [transactions, searchQuery, statusFilter, settlementDateFilter]);

  const stats = useMemo(() => {
    const totalCustody = transactions.reduce((acc, t) => acc + t.custodyAmount, 0);
    const totalExpenses = transactions.reduce((acc, t) => acc + t.totalExpenses, 0);
    const totalCash = transactions.reduce((acc, t) => acc + (t.cashRepayment || 0), 0);
    
    // Use manual custody if set, otherwise use calculated total
    const effectiveCustody = manualCustody !== null ? manualCustody : totalCustody;
    
    const netTotal = (totalExpenses + totalCash) - effectiveCustody;
    return { totalCustody: effectiveCustody, totalExpenses, totalCash, netTotal, originalTotalCustody: totalCustody };
  }, [transactions, manualCustody]);

  // Check if any external filters are active
  const isFiltered = !!searchQuery || statusFilter !== 'ALL' || !!settlementDateFilter;

  return (
    <div className="min-h-screen bg-slate-50 font-sans" dir="rtl">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20 shadow-sm">
        <div className="max-w-[1920px] mx-auto px-2 lg:px-4 h-auto py-2 flex flex-col xl:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 w-full xl:w-auto justify-between xl:justify-start">
            <div className="flex items-center gap-3">
              <div className="bg-blue-600 p-2 rounded-lg shadow-lg shadow-blue-200">
                <Truck className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-black text-slate-800 tracking-tight">أبو عمر</h1>
              </div>
            </div>
            {/* Mobile Actions */}
             <div className="flex items-center gap-2 xl:hidden">
                 <button onClick={() => { setEditingTransaction(null); setIsFormOpen(true); }} className="p-2 bg-blue-600 text-white rounded-lg"><Plus className="w-5 h-5" /></button>
             </div>
          </div>

          {/* Filters Bar */}
          <div className="flex-1 flex flex-col md:flex-row items-center gap-3 w-full">
             {/* Search */}
             <div className="relative group w-full md:w-1/3">
                <input 
                  type="text" 
                  placeholder="بحث..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-100 border-2 border-transparent focus:bg-white focus:border-blue-500 rounded-lg px-10 py-2 text-base transition-all outline-none text-slate-800 placeholder:text-slate-400"
                />
                <Search className="w-5 h-5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
             </div>

             {/* Status Filter */}
             <div className="relative w-full md:w-1/4">
               <div className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none">
                 <Filter className="w-4 h-4" />
               </div>
               <select 
                 value={statusFilter} 
                 onChange={(e) => setStatusFilter(e.target.value as any)}
                 className="w-full appearance-none bg-slate-100 border-2 border-transparent focus:bg-white focus:border-blue-500 rounded-lg pr-10 pl-4 py-2 text-base text-slate-700 font-medium cursor-pointer"
               >
                 <option value="ALL">كل الحالات (اللون)</option>
                 <option value="YELLOW">له (أصفر)</option>
                 <option value="RED">عليه (أحمر)</option>
                 <option value="GREEN">خالص (أخضر)</option>
               </select>
             </div>

             {/* Settlement Date Filter */}
             <div className="relative w-full md:w-1/4">
               <div className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none">
                 <Calendar className="w-4 h-4" />
               </div>
               <input 
                 type="date" 
                 placeholder="تاريخ التسوية"
                 value={settlementDateFilter} 
                 onChange={(e) => setSettlementDateFilter(e.target.value)}
                 className="w-full bg-slate-100 border-2 border-transparent focus:bg-white focus:border-blue-500 rounded-lg pr-10 pl-4 py-2 text-base text-slate-700 font-medium cursor-pointer"
               />
               {settlementDateFilter && (
                 <button 
                   onClick={() => setSettlementDateFilter('')}
                   className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-red-500"
                 >
                   ×
                 </button>
               )}
             </div>
          </div>

          <div className="hidden xl:flex items-center gap-2">
            <button
              onClick={() => setIsCodeViewOpen(true)}
              className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-all"
              title="عرض الكود"
            >
              <Code className="w-5 h-5" />
            </button>

             <label className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-all cursor-pointer" title="استعادة">
              <UploadCloud className="w-5 h-5" />
              <input type="file" accept=".json" onChange={handleRestoreBackup} className="hidden" />
            </label>

            <button
              onClick={handleBackupData}
              className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-all"
              title="نسخة احتياطية"
            >
              <Save className="w-5 h-5" />
            </button>

            <div className="h-8 w-px bg-slate-200 mx-1"></div>

            <label className="flex items-center gap-2 px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer transition-all shadow-sm text-sm font-bold">
              <FileSpreadsheet className="w-4 h-4 text-green-600" />
              <span>استيراد</span>
              <input type="file" accept=".xlsx, .xls" onChange={handleImportExcel} className="hidden" />
            </label>
            
            <button
              onClick={handleExportExcel}
              className="flex items-center gap-2 px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 transition-all shadow-sm text-sm font-bold"
            >
              <Download className="w-4 h-4 text-blue-600" />
              <span>تصدير</span>
            </button>
            
            <button
              onClick={() => { setEditingTransaction(null); setIsFormOpen(true); }}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 shadow-lg shadow-blue-200 transition-all text-sm font-bold"
            >
              <Plus className="w-5 h-5" />
              <span>حركة جديدة</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1920px] mx-auto px-2 lg:px-4 py-4 space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard 
            title="العهد" 
            value={manualCustody !== null ? manualCustody.toString() : stats.originalTotalCustody.toString()} 
            icon={Wallet} 
            colorClass="bg-blue-500"
            isEditable={true}
            onChange={(val) => setManualCustody(val === '' ? null : Number(val))}
          />
          <StatCard title="المصاريف" value={formatCurrency(stats.totalExpenses)} icon={TrendingUp} colorClass="bg-orange-500" />
          <StatCard title="النقدية" value={formatCurrency(stats.totalCash)} icon={Wallet} colorClass="bg-green-500" />
           <StatCard title="صافي الشركة" value={formatCurrency(Math.abs(stats.netTotal))} subValue={stats.netTotal > 0 ? "فائض" : "عجز"} icon={AlertCircle} colorClass={stats.netTotal >= 0 ? "bg-indigo-500" : "bg-red-500"} />
        </div>
        <TransactionTable 
          transactions={processedTransactions}
          onDelete={handleDeleteTransaction}
          onEdit={handleEditTransaction}
          onCashUpdate={handleInlineCashUpdate}
          onQuickAdd={handleSaveTransaction}
          onSettlementDateUpdate={handleInlineSettlementDateUpdate}
          isExternalFilter={isFiltered}
        />
      </main>

      {isFormOpen && (
        <TransactionForm
          initialData={editingTransaction}
          onSave={handleSaveTransaction}
          onClose={() => { setIsFormOpen(false); setEditingTransaction(null); }}
        />
      )}

      {isCodeViewOpen && (
        <SourceCodeViewer onClose={() => setIsCodeViewOpen(false)} />
      )}
    </div>
  );
}

export default App;`
};

export const SourceCodeViewer: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [copied, setCopied] = useState(false);

  const fullCode = Object.entries(FILE_CONTENTS)
    .map(([filename, content]) => `/* ==========================================\n   FILE: ${filename}\n   ========================================== */\n\n${content}`)
    .join('\n\n\n');

  const handleCopy = () => {
    navigator.clipboard.writeText(fullCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-md z-50 flex items-center justify-center p-4 lg:p-8">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-7xl h-full flex flex-col overflow-hidden">
        <div className="flex justify-between items-center p-6 border-b border-slate-100 bg-slate-50">
          <div>
            <h2 className="text-3xl font-black text-slate-800">كامل الكود المصدري للتطبيق</h2>
            <p className="text-slate-500 text-lg">تحتوي هذه الصفحة على جميع الملفات مجمعة لسهولة النسخ</p>
          </div>
          <div className="flex gap-4">
            <button 
              onClick={handleCopy}
              className="flex items-center gap-2 px-8 py-4 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all font-bold text-xl shadow-lg shadow-blue-200"
            >
              {copied ? <Check className="w-6 h-6" /> : <Copy className="w-6 h-6" />}
              {copied ? 'تم نسخ جميع الملفات' : 'نسخ الكود بالكامل'}
            </button>
            <button onClick={onClose} className="p-3 hover:bg-slate-200 rounded-xl transition-colors">
              <X className="w-10 h-10 text-slate-500" />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-auto bg-slate-50 p-6 font-mono text-base leading-relaxed" dir="ltr">
          <div className="bg-white border border-slate-200 rounded-xl p-8 shadow-inner">
            <pre className="whitespace-pre-wrap selection:bg-blue-100 selection:text-blue-900 text-slate-800">
              {fullCode}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};