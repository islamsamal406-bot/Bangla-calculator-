/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { create, all } from 'mathjs';
import { 
  History, 
  Trash2, 
  Delete, 
  RotateCcw, 
  Save, 
  Menu,
  X,
  ChevronDown,
  MoreVertical,
  Moon,
  Sun,
  Shield,
  MessageSquare,
  HelpCircle,
} from 'lucide-react';

const math = create(all);

const BANGLA_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
const ENGLISH_DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

const toBangla = (val: string | number): string => {
  if (val === null || val === undefined) return '';
  return val.toString().split('').map(char => {
    const index = ENGLISH_DIGITS.indexOf(char);
    return index !== -1 ? BANGLA_DIGITS[index] : char;
  }).join('');
};

const toEnglish = (val: string): string => {
  return val.split('').map(char => {
    const index = BANGLA_DIGITS.indexOf(char);
    return index !== -1 ? ENGLISH_DIGITS[index] : char;
  }).join('');
};

const BUTTON_COLORS = [
  'bg-pink-500', 
  'bg-purple-500', 
  'bg-blue-500', 
  'bg-cyan-500', 
  'bg-emerald-500', 
  'bg-amber-500', 
  'bg-orange-500', 
  'bg-rose-500'
];

interface HistoryItem {
  id: string;
  expression: string;
  result: string;
  timestamp: number;
}

export default function BanglaCalculator() {
  const [display, setDisplay] = useState('০');
  const [equation, setEquation] = useState('');
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [memory, setMemory] = useState<number | null>(null);
  const [isScientific, setIsScientific] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [lastResult, setLastResult] = useState<string | null>(null);
  const [isCalculated, setIsCalculated] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [activeInfo, setActiveInfo] = useState<'privacy' | 'feedback' | 'help' | null>(null);
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number; color: string; buttonIdx: number }[]>([]);
  
  const displayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const savedHistory = localStorage.getItem('calc_history');
    if (savedHistory) setHistory(JSON.parse(savedHistory));
    const savedMemory = localStorage.getItem('calc_memory');
    if (savedMemory) setMemory(JSON.parse(savedMemory));
    const savedTheme = localStorage.getItem('calc_theme');
    if (savedTheme) setTheme(savedTheme as 'dark' | 'light');
  }, []);

  useEffect(() => {
    localStorage.setItem('calc_history', JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem('calc_memory', JSON.stringify(memory));
  }, [memory]);

  useEffect(() => {
    localStorage.setItem('calc_theme', theme);
  }, [theme]);

  const addRipple = (e: React.MouseEvent<HTMLButtonElement>, buttonIdx: number) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const color = BUTTON_COLORS[Math.floor(Math.random() * BUTTON_COLORS.length)];
    const id = Date.now();
    
    setRipples(prev => [...prev, { id, x, y, color, buttonIdx }]);
    setTimeout(() => {
      setRipples(prev => prev.filter(r => r.id !== id));
    }, 600);
  };

  const handleDigit = (digit: string) => {
    if (isCalculated) {
      setDisplay(digit === '.' ? '০.' : digit);
      setEquation('');
      setIsCalculated(false);
      setLastResult(null);
    } else {
      if (digit === '.' && display.includes('.')) return;
      setDisplay(prev => {
        if (prev === '০' && digit !== '.') return digit;
        return prev + digit;
      });
    }
  };

  const handleOperator = (op: string) => {
    const engOp = op === '×' ? '*' : op === '÷' ? '/' : op;
    const currentEngVal = toEnglish(display);
    
    if (isCalculated && lastResult !== null) {
      setEquation(toEnglish(lastResult) + engOp);
      setIsCalculated(false);
    } else {
      setEquation(prev => prev + currentEngVal + engOp);
    }
    setDisplay('০');
  };

  const handleFunction = (func: string) => {
    const currentEngVal = toEnglish(display);
    let result: any;
    
    try {
      switch (func) {
        case 'sin': result = math.sin(math.unit(parseFloat(currentEngVal), 'deg')); break;
        case 'cos': result = math.cos(math.unit(parseFloat(currentEngVal), 'deg')); break;
        case 'tan': result = math.tan(math.unit(parseFloat(currentEngVal), 'deg')); break;
        case 'log': result = math.log10(parseFloat(currentEngVal)); break;
        case 'ln': result = math.log(parseFloat(currentEngVal)); break;
        case 'sqrt': result = math.sqrt(parseFloat(currentEngVal)); break;
        case 'square': result = math.square(parseFloat(currentEngVal)); break;
        default: return;
      }
      
      const numValue = typeof result === 'number' ? result : Number(result);
      const banglaResult = toBangla(Number(numValue.toFixed(8)).toString());
      setDisplay(banglaResult);
      setLastResult(banglaResult);
      
      const newHistory: HistoryItem = {
        id: Math.random().toString(36).substr(2, 9),
        expression: `${func}(${display})`,
        result: banglaResult,
        timestamp: Date.now()
      };
      setHistory(prev => [newHistory, ...prev].slice(0, 50));
    } catch (err) {
      setDisplay('Error');
    }
  };

  const calculate = () => {
    const fullEquation = equation + toEnglish(display);
    if (!fullEquation || equation === '') return;
    
    try {
      const resultValue = math.evaluate(fullEquation);
      const numValue = typeof resultValue === 'number' ? resultValue : Number(resultValue);
      const banglaResult = toBangla(Number(Number(numValue).toFixed(8)).toString());
      
      const banglaEquation = equation.split(/([+\-*/^])/).map(part => {
        if (['+', '-', '*', '/', '^'].includes(part)) {
          return part === '*' ? ' × ' : part === '/' ? ' ÷ ' : ` ${part} `;
        }
        return toBangla(part);
      }).join('') + display;

      setEquation(banglaEquation);
      setDisplay(banglaResult);
      setLastResult(banglaResult);
      setIsCalculated(true);

      const newHistory: HistoryItem = {
        id: Math.random().toString(36).substr(2, 9),
        expression: banglaEquation,
        result: banglaResult,
        timestamp: Date.now()
      };
      setHistory(prev => [newHistory, ...prev].slice(0, 50));
    } catch (err) {
      setDisplay('Error');
    }
  };

  const clearAll = () => {
    setDisplay('০');
    setEquation('');
    setLastResult(null);
    setIsCalculated(false);
  };

  const deleteLast = () => {
    if (isCalculated) {
      clearAll();
      return;
    }
    if (display.length > 1) {
      setDisplay(prev => prev.slice(0, -1));
    } else {
      setDisplay('০');
    }
  };

  // Memory Functions
  const memoryClear = () => setMemory(null);
  const memoryRecall = () => {
    if (memory !== null) {
      setDisplay(toBangla(memory.toString()));
      setLastResult(null);
    }
  };
  const memorySave = () => setMemory(parseFloat(toEnglish(display)));
  const memoryPlus = () => {
    const current = parseFloat(toEnglish(display));
    setMemory(prev => (prev || 0) + current);
  };
  const memoryMinus = () => {
    const current = parseFloat(toEnglish(display));
    setMemory(prev => (prev || 0) - current);
  };

  const buttons = [
    { label: 'MC', action: memoryClear, type: 'memory' },
    { label: 'MR', action: memoryRecall, type: 'memory' },
    { label: 'MS', action: memorySave, type: 'memory' },
    { label: 'M+', action: memoryPlus, type: 'memory' },
    { label: 'M-', action: memoryMinus, type: 'memory' },
    
    ...(isScientific ? [
      { label: 'সাইন', action: () => handleFunction('sin'), type: 'func' },
      { label: 'কস', action: () => handleFunction('cos'), type: 'func' },
      { label: 'ট্যান', action: () => handleFunction('tan'), type: 'func' },
      { label: 'লগ', action: () => handleFunction('log'), type: 'func' },
      { label: 'এলএন', action: () => handleFunction('ln'), type: 'func' },
      { label: '√', action: () => handleFunction('sqrt'), type: 'func' },
      { label: 'x²', action: () => handleFunction('square'), type: 'func' },
      { label: '^', action: () => handleOperator('^'), type: 'op' },
    ] : []),

    { label: 'AC', action: clearAll, type: 'clear' },
    { label: <Delete size={20} />, action: deleteLast, type: 'clear' },
    { label: '÷', action: () => handleOperator('÷'), type: 'op' },
    { label: '×', action: () => handleOperator('×'), type: 'op' },
    
    { label: '৭', action: () => handleDigit('৭'), type: 'num' },
    { label: '৮', action: () => handleDigit('৮'), type: 'num' },
    { label: '৯', action: () => handleDigit('৯'), type: 'num' },
    { label: '-', action: () => handleOperator('-'), type: 'op' },
    
    { label: '৪', action: () => handleDigit('৪'), type: 'num' },
    { label: '৫', action: () => handleDigit('৫'), type: 'num' },
    { label: '৬', action: () => handleDigit('৬'), type: 'num' },
    { label: '+', action: () => handleOperator('+'), type: 'op' },
    
    { label: '১', action: () => handleDigit('১'), type: 'num' },
    { label: '২', action: () => handleDigit('২'), type: 'num' },
    { label: '৩', action: () => handleDigit('৩'), type: 'num' },
    { label: '=', action: calculate, type: 'equals' },
    
    { label: '০', action: () => handleDigit('০'), type: 'num', className: 'col-span-2' },
    { label: '.', action: () => handleDigit('.'), type: 'num' },
  ];

  const getFontSize = (text: string) => {
    const length = text.length;
    if (length <= 7) return 'text-6xl sm:text-7xl';
    if (length <= 10) return 'text-5xl sm:text-6xl';
    if (length <= 13) return 'text-4xl sm:text-5xl';
    if (length <= 16) return 'text-3xl sm:text-4xl';
    if (length <= 20) return 'text-2xl sm:text-3xl';
    return 'text-xl sm:text-2xl';
  };

  const isDark = theme === 'dark';

  return (
    <div className={`flex flex-col items-center justify-center min-h-screen ${isDark ? 'bg-black sm:bg-neutral-900 text-white' : 'bg-neutral-50 sm:bg-neutral-100 text-neutral-900'} p-0 sm:p-4 font-sans transition-colors duration-500`}>
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className={`w-full max-w-[420px] h-screen sm:h-auto sm:aspect-[9/19] sm:max-h-[850px] ${isDark ? 'bg-black text-white' : 'bg-white text-neutral-900'} flex flex-col sm:rounded-[40px] sm:shadow-2xl sm:shadow-black/50 overflow-hidden relative transition-colors duration-500`}
      >
        {/* Header Bar */}
        <div className="flex justify-between items-center px-6 pt-4 sm:pt-6 shrink-0 z-10">
          <button 
            onClick={() => setShowHistory(!showHistory)}
            className={`p-3 ${isDark ? 'text-white/80 hover:bg-white/10' : 'text-neutral-600 hover:bg-neutral-100'} rounded-full transition-colors active:scale-95`}
          >
            <History size={24} />
          </button>
          <button 
            onClick={() => setShowMenu(!showMenu)}
            className={`p-3 ${isDark ? 'text-white/80 hover:bg-white/10' : 'text-neutral-600 hover:bg-neutral-100'} rounded-full transition-colors active:scale-95`}
          >
            <MoreVertical size={24} />
          </button>
        </div>

        {/* Display Area */}
        <div className="flex-1 px-8 pb-4 flex flex-col justify-end gap-2 overflow-hidden select-all">
          <div className={`min-h-[3rem] w-full text-right ${isDark ? 'text-neutral-400' : 'text-neutral-500'} font-medium overflow-x-auto scroller-hide whitespace-nowrap text-xl sm:text-2xl flex items-end justify-end transition-colors`}>
            {isCalculated ? equation : toBangla(equation.replace(/\*/g, ' × ').replace(/\//g, ' ÷ ').replace(/\^/g, ' ^ '))}
          </div>
          <motion.div 
            key={display}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            ref={displayRef}
            className={`flex items-center justify-end ${getFontSize(display)} font-light tracking-tight truncate w-full text-right transition-all duration-300 leading-none py-2`}
          >
            {display}
          </motion.div>
        </div>

        {/* Scientific Toggle Icon */}
        <div className="px-8 pb-4 shrink-0 flex items-center justify-between">
          <button 
            onClick={() => setIsScientific(!isScientific)}
            className={`p-2 px-3 rounded-full transition-all flex items-center gap-2 border ${isScientific ? 'text-blue-400 bg-blue-400/10 border-blue-400/30' : (isDark ? 'text-neutral-500 hover:text-white border-transparent' : 'text-neutral-400 hover:text-neutral-900 border-transparent')}`}
          >
            <ChevronDown size={18} className={`transition-transform duration-300 ${isScientific ? 'rotate-180' : ''}`} />
            <span className="text-[10px] uppercase font-bold tracking-[0.2em]">{isScientific ? 'Scientific' : 'Basic'}</span>
          </button>
          
          {memory !== null && (
            <motion.div 
              initial={{ scale: 0 }} 
              animate={{ scale: 1 }} 
              className="text-[10px] text-blue-400 font-black uppercase tracking-tighter"
            >
              M
            </motion.div>
          )}
        </div>

        {/* Buttons Section */}
        <div className="px-4 pb-6 sm:pb-10 shrink-0">
          <AnimatePresence>
            {isScientific && (
              <motion.div 
                initial={{ height: 0, opacity: 0, marginBottom: 0 }}
                animate={{ height: 'auto', opacity: 1, marginBottom: 16 }}
                exit={{ height: 0, opacity: 0, marginBottom: 0 }}
                className="grid grid-cols-4 gap-2 sm:gap-3 overflow-hidden px-1"
              >
                {[
                  { label: 'sin', action: () => handleFunction('sin'), type: 'func_sc' },
                  { label: 'cos', action: () => handleFunction('cos'), type: 'func_sc' },
                  { label: 'tan', action: () => handleFunction('tan'), type: 'func_sc' },
                  { label: '√', action: () => handleFunction('sqrt'), type: 'func_sc' },
                  { label: 'log', action: () => handleFunction('log'), type: 'func_sc' },
                  { label: 'ln', action: () => handleFunction('ln'), type: 'func_sc' },
                  { label: 'x²', action: () => handleFunction('square'), type: 'func_sc' },
                  { label: '^', action: () => handleOperator('^'), type: 'func_sc' },
                ].map((btn, idx) => (
                  <button
                    key={`sc-${idx}`}
                    onClick={(e) => { addRipple(e, idx + 100); btn.action(); }}
                    className={`h-11 sm:h-12 rounded-2xl ${isDark ? 'bg-neutral-900/50 border-white/5' : 'bg-neutral-100 border-neutral-200'} text-blue-500 text-xs font-bold active:bg-neutral-800 transition-colors relative overflow-hidden uppercase border active:scale-95`}
                  >
                    <span className="relative z-10">{btn.label}</span>
                    {ripples.filter(r => r.buttonIdx === idx + 100).map(r => (
                      <motion.span key={r.id} initial={{ scale: 0, opacity: 0.6 }} animate={{ scale: 4, opacity: 0 }} transition={{ duration: 0.6 }} style={{ position:'absolute', left:r.x, top:r.y, width:'40px', height:'40px', borderRadius:'50%', pointerEvents:'none' }} className={r.color} />
                    ))}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="grid grid-cols-4 gap-3 sm:gap-4 px-1">
            {[
              { label: 'AC', action: clearAll, type: 'action' },
              { label: '()', action: () => {
                const expr = toEnglish(equation + display);
                const openCount = (expr.match(/\(/g) || []).length;
                const closeCount = (expr.match(/\)/g) || []).length;
                if (openCount > closeCount && !'+-*/^('.includes(expr.slice(-1))) {
                  handleDigit(')');
                } else {
                  handleDigit('(');
                }
              }, type: 'op_gray' }, 
              { label: '%', action: () => handleOperator('%'), type: 'op_gray' },
              { label: '÷', action: () => handleOperator('÷'), type: 'op_gray' },
              
              { label: '৭', action: () => handleDigit('৭'), type: 'num' },
              { label: '৮', action: () => handleDigit('৮'), type: 'num' },
              { label: '৯', action: () => handleDigit('৯'), type: 'num' },
              { label: '×', action: () => handleOperator('×'), type: 'op_gray' },
              
              { label: '৪', action: () => handleDigit('৪'), type: 'num' },
              { label: '৫', action: () => handleDigit('৫'), type: 'num' },
              { label: '৬', action: () => handleDigit('৬'), type: 'num' },
              { label: '-', action: () => handleOperator('-'), type: 'op_gray' },
              
              { label: '১', action: () => handleDigit('১'), type: 'num' },
              { label: '২', action: () => handleDigit('২'), type: 'num' },
              { label: '৩', action: () => handleDigit('৩'), type: 'num' },
              { label: '+', action: () => handleOperator('+'), type: 'op_gray' },
              
              { label: '০', action: () => handleDigit('০'), type: 'num' },
              { label: '.', action: () => handleDigit('.'), type: 'num' },
              { label: <Delete size={24} />, action: deleteLast, type: 'num' },
              { label: '=', action: calculate, type: 'action' },
            ].map((btn, idx) => (
              <button
                key={idx}
                onClick={(e) => {
                  addRipple(e, idx);
                  if (typeof btn.action === 'function') btn.action();
                }}
                className={`
                  relative overflow-hidden aspect-square rounded-full flex items-center justify-center text-3xl sm:text-4xl transition-all duration-150 active:scale-90
                  ${btn.type === 'num' ? (isDark ? 'bg-[#1C1C1E] active:bg-neutral-800 text-white' : 'bg-white shadow-sm border border-neutral-100 text-neutral-900 active:bg-neutral-50') : ''}
                  ${btn.type === 'op_gray' ? (isDark ? 'bg-[#3A3A3C] active:bg-neutral-700 text-white' : 'bg-neutral-100/80 text-neutral-600 active:bg-neutral-200') : ''}
                  ${btn.type === 'action' ? (isDark ? 'bg-[#D4D4D2] active:bg-neutral-300 text-black font-semibold' : 'bg-neutral-200 text-neutral-900 font-semibold active:bg-neutral-300') : ''}
                `}
              >
                <span className="relative z-10">{btn.label}</span>
                {ripples.filter(ripple => ripple.buttonIdx === idx).map(ripple => (
                  <motion.span
                    key={ripple.id}
                    initial={{ scale: 0, opacity: 0.8 }}
                    animate={{ scale: 4, opacity: 0 }}
                    transition={{ duration: 0.6 }}
                    style={{ position: 'absolute', left: ripple.x, top: ripple.y, width: '40px', height: '40px', borderRadius: '50%', pointerEvents: 'none', zIndex: 0 }}
                    className={ripple.color}
                  />
                ))}
              </button>
            ))}
          </div>
        </div>

        {/* Info Modals Section */}
        <AnimatePresence>
          {activeInfo && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-6"
              onClick={() => setActiveInfo(null)}
            >
              <motion.div 
                onClick={e => e.stopPropagation()}
                className={`w-full max-w-sm ${isDark ? 'bg-neutral-900 border-neutral-800' : 'bg-white border-neutral-200'} border rounded-[32px] overflow-hidden flex flex-col max-h-[80%]`}
              >
                <div className="p-6 border-b border-white/5 flex justify-between items-center">
                  <h3 className="text-lg font-bold uppercase tracking-widest text-blue-400">
                    {activeInfo === 'privacy' && 'গোপনীয়তা নীতি'}
                    {activeInfo === 'feedback' && 'মতামত'}
                    {activeInfo === 'help' && 'সহায়তা'}
                  </h3>
                  <button onClick={() => setActiveInfo(null)} className="p-2 hover:bg-white/5 rounded-full"><X size={20} /></button>
                </div>
                <div className="p-6 overflow-y-auto text-sm leading-relaxed text-neutral-400">
                  {activeInfo === 'privacy' && (
                    <div className="space-y-4">
                      <p>আপনার ডেটা আমাদের কাছে নিরাপদ। বাংলা ক্যালকুলেটর আপনার কোনো ব্যক্তিগত তথ্য সংগ্রহ করে না।</p>
                      <p>সমস্ত হিসাব এবং ইতিহাস আপনার ডিভাইসেই সংরক্ষিত থাকে (Local Storage)।</p>
                    </div>
                  )}
                  {activeInfo === 'feedback' && (
                    <div className="space-y-4">
                      <p>আমাদের অ্যাপটি আরও উন্নত করতে আপনার মূল্যবান মতামত জানান।</p>
                      <textarea 
                        className={`w-full h-32 p-4 rounded-2xl ${isDark ? 'bg-black/40 border-neutral-800' : 'bg-neutral-50 border-neutral-200'} border focus:outline-none focus:border-blue-500 transition-colors`}
                        placeholder="আপনার বার্তা লিখুন..."
                      />
                      <button className="w-full py-4 bg-blue-600 text-white font-bold rounded-2xl active:scale-95 transition-transform">পাঠান</button>
                    </div>
                  )}
                  {activeInfo === 'help' && (
                    <div className="space-y-4">
                      <div className="p-4 rounded-2xl bg-blue-500/10 border border-blue-500/20">
                        <p className="text-blue-400 font-bold mb-1">ক্যালকুলেটর কীভাবে ব্যবহার করবেন?</p>
                        <p>এটি একটি সাধারণ এবং সাইন্টিফিক ক্যালকুলেটর। আপনি বাংলা সংখ্যা দিয়ে জটিল সব অংক করতে পারেন।</p>
                      </div>
                      <div className="p-4 rounded-2xl bg-neutral-800/40">
                        <p className="text-white font-bold mb-1">ইতিহাস</p>
                        <p>আপনার করা শেষ ৫০টি হিসাব সংরক্ষিত থাকে। ঘড়ি আইকনে ক্লিক করে ইতিহাস দেখুন।</p>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Menu Overlay */}
        <AnimatePresence>
          {showMenu && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/40 backdrop-blur-[2px] z-[60]"
              onClick={() => setShowMenu(false)}
            >
              <motion.div
                initial={{ opacity: 0, y: -20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -20, scale: 0.95 }}
                className={`absolute top-16 right-6 w-56 ${isDark ? 'bg-neutral-900 border-neutral-800' : 'bg-white border-neutral-200 shadow-xl'} border rounded-3xl overflow-hidden p-2`}
                onClick={e => e.stopPropagation()}
              >
                <div className="space-y-1">
                  <button 
                    onClick={() => { setHistory([]); setShowMenu(false); }}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl ${isDark ? 'hover:bg-white/5 text-rose-400' : 'hover:bg-neutral-50 text-rose-500'} transition-colors text-sm font-medium`}
                  >
                    <Trash2 size={18} />
                    <span>ইতিহাস মুছুন</span>
                  </button>
                  <button 
                    onClick={() => { setTheme(isDark ? 'light' : 'dark'); setShowMenu(false); }}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl ${isDark ? 'hover:bg-white/5 text-neutral-300' : 'hover:bg-neutral-50 text-neutral-600'} transition-colors text-sm font-medium`}
                  >
                    {isDark ? <Sun size={18} /> : <Moon size={18} />}
                    <span>থিম পরিবর্তন ({isDark ? 'লাইট' : 'ডার্ক'})</span>
                  </button>
                  <div className={`h-px ${isDark ? 'bg-neutral-800' : 'bg-neutral-100'} mx-2 my-1`} />
                  <button 
                    onClick={() => { setActiveInfo('privacy'); setShowMenu(false); }}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl ${isDark ? 'hover:bg-white/5 text-neutral-400' : 'hover:bg-neutral-50 text-neutral-500'} transition-colors text-sm font-medium`}
                  >
                    <Shield size={18} />
                    <span>গোপনীয়তা নীতি</span>
                  </button>
                  <button 
                    onClick={() => { setActiveInfo('feedback'); setShowMenu(false); }}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl ${isDark ? 'hover:bg-white/5 text-neutral-400' : 'hover:bg-neutral-50 text-neutral-500'} transition-colors text-sm font-medium`}
                  >
                    <MessageSquare size={18} />
                    <span>মতামত পাঠান</span>
                  </button>
                  <button 
                    onClick={() => { setActiveInfo('help'); setShowMenu(false); }}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl ${isDark ? 'hover:bg-white/5 text-neutral-400' : 'hover:bg-neutral-50 text-neutral-500'} transition-colors text-sm font-medium`}
                  >
                    <HelpCircle size={18} />
                    <span>সহায়তা</span>
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* History Modal Overlay */}
        <AnimatePresence>
          {showHistory && (
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className={`absolute inset-0 ${isDark ? 'bg-neutral-900 border-neutral-800' : 'bg-white border-neutral-200 shadow-2xl'} border-l z-50 flex flex-col`}
            >
              <div className={`p-8 flex justify-between items-center border-b ${isDark ? 'border-neutral-800' : 'border-neutral-100'}`}>
                <h3 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-neutral-900'}`}>ইতিহাস</h3>
                <div className="flex gap-4">
                  <button 
                    onClick={() => setHistory([])}
                    className="p-2 text-neutral-500 hover:text-rose-500 transition-colors"
                  >
                    <Trash2 size={18} />
                  </button>
                  <button 
                    onClick={() => setShowHistory(false)}
                    className="p-2 text-neutral-500 hover:text-white transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-6 space-y-4 scroller">
                {history.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-neutral-600 gap-4">
                    <RotateCcw size={40} className="opacity-20" />
                    <p className="text-sm font-medium">কোনো ইতিহাস পাওয়া যায়নি</p>
                  </div>
                ) : (
                  history.map((item) => (
                    <motion.div 
                      key={item.id}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className={`group p-4 ${isDark ? 'bg-neutral-800/40 hover:border-neutral-700' : 'bg-neutral-50 hover:border-neutral-200'} rounded-3xl border border-transparent transition-all cursor-pointer`}
                      onClick={() => {
                        setDisplay(item.result);
                        setEquation('');
                        setLastResult(null);
                        setShowHistory(false);
                        setIsCalculated(true);
                      }}
                    >
                      <div className="text-xs text-neutral-500 mb-1 font-medium italic">
                        {item.expression}
                      </div>
                      <div className="text-xl font-semibold text-blue-400">
                        {item.result}
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
      
      {/* Footer Branding */}
      <div className={`mt-8 ${isDark ? 'text-neutral-600' : 'text-neutral-400'} text-[10px] uppercase tracking-[0.3em] font-bold`}>
        Bangla Alok • Precision & Craft
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .scroller-hide::-webkit-scrollbar { display: none; }
        .scroller-hide { -ms-overflow-style: none; scrollbar-width: none; }
        .scroller::-webkit-scrollbar { width: 4px; }
        .scroller::-webkit-scrollbar-track { background: transparent; }
        .scroller::-webkit-scrollbar-thumb { background: #333; border-radius: 10px; }
      `}} />
    </div>
  );
}
