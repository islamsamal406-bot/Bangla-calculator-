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
  ChevronDown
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
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number; color: string; buttonIdx: number }[]>([]);
  
  const displayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const savedHistory = localStorage.getItem('calc_history');
    if (savedHistory) setHistory(JSON.parse(savedHistory));
    const savedMemory = localStorage.getItem('calc_memory');
    if (savedMemory) setMemory(JSON.parse(savedMemory));
  }, []);

  useEffect(() => {
    localStorage.setItem('calc_history', JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem('calc_memory', JSON.stringify(memory));
  }, [memory]);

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
    if (lastResult !== null) {
      setDisplay(digit);
      setEquation('');
      setLastResult(null);
    } else {
      setDisplay(prev => (prev === '০' ? digit : prev + digit));
    }
  };

  const handleOperator = (op: string) => {
    const engOp = op === '×' ? '*' : op === '÷' ? '/' : op;
    const currentEngVal = toEnglish(display);
    
    if (lastResult !== null) {
      setEquation(toEnglish(lastResult) + engOp);
      setLastResult(null);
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
    if (!fullEquation) return;
    
    try {
      const resultValue = math.evaluate(fullEquation);
      const numValue = typeof resultValue === 'number' ? resultValue : Number(resultValue);
      const banglaResult = toBangla(Number(Number(numValue).toFixed(8)).toString());
      const banglaEquation = equation.split(/([+\-*/^])/).map(part => {
        if (['+', '-', '*', '/', '^'].includes(part)) {
          return part === '*' ? '×' : part === '/' ? '÷' : part;
        }
        return toBangla(part);
      }).join('') + display;

      setDisplay(banglaResult);
      setEquation('');
      setLastResult(banglaResult);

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
  };

  const deleteLast = () => {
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
    { label: '।', action: () => handleDigit('.'), type: 'num' },
  ];

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-neutral-950 p-4 font-sans text-white overflow-hidden">
      {/* Background Decor */}
      <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500 rounded-full blur-[128px]" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500 rounded-full blur-[128px]" />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative w-full max-w-sm bg-neutral-900 border border-neutral-800 rounded-[40px] shadow-2xl shadow-black/50 overflow-hidden"
      >
        {/* Header / History Toggle */}
        <div className="flex justify-between items-center px-8 pt-8 pb-4">
          <button 
            onClick={() => setShowHistory(!showHistory)}
            className="p-2 bg-neutral-800 hover:bg-neutral-700 rounded-full transition-colors relative"
          >
            <History size={20} className={showHistory ? "text-blue-400" : "text-neutral-400"} />
          </button>
          <div className="flex gap-2">
            <button 
              onClick={() => setIsScientific(!isScientific)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider transition-all duration-300 ${
                isScientific ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30' : 'bg-neutral-800 text-neutral-400 hover:bg-neutral-700'
              }`}
            >
              {isScientific ? 'সাইন্টিফিক' : 'বেসিক'}
            </button>
          </div>
        </div>

        {/* Display Area */}
        <div className="px-8 py-6 flex flex-col items-end min-h-[160px] justify-end overflow-hidden">
          <div className="h-6 w-full text-right text-neutral-500 font-medium overflow-hidden whitespace-nowrap text-sm">
            {toBangla(equation.replace(/\*/g, '×').replace(/\//g, '÷'))}
          </div>
          <motion.div 
            key={display}
            initial={{ scale: 0.95, opacity: 0.5 }}
            animate={{ scale: 1, opacity: 1 }}
            ref={displayRef}
            className="text-6xl font-light tracking-tight truncate w-full text-right py-2 overflow-x-auto scroller-hide"
          >
            {display}
          </motion.div>
          {memory !== null && (
            <div className="text-[10px] text-blue-400 font-bold tracking-widest mt-1">
              মেমোরি সেভড্
            </div>
          )}
        </div>

        {/* Buttons Grid */}
        <div className={`grid grid-cols-4 gap-3 p-6 pt-2 transition-all duration-500 ${isScientific ? 'scale-[0.98]' : ''}`}>
          {buttons.map((btn, idx) => (
            <button
              key={idx}
              id={`btn-${idx}`}
              onClick={(e) => {
                addRipple(e, idx);
                if (typeof btn.action === 'function') btn.action();
              }}
              className={`
                relative group overflow-hidden h-16 rounded-2xl flex items-center justify-center text-xl font-medium transition-all duration-200
                ${btn.type === 'num' ? 'bg-neutral-800 hover:bg-neutral-700 text-white' : ''}
                ${btn.type === 'op' ? 'bg-neutral-800/50 hover:bg-blue-600/20 text-blue-400 border border-neutral-800' : ''}
                ${btn.type === 'func' ? 'bg-neutral-800/30 hover:bg-purple-600/20 text-purple-400 text-sm border border-neutral-800/50' : ''}
                ${btn.type === 'clear' ? 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 border border-rose-500/20' : ''}
                ${btn.type === 'equals' ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-xl shadow-blue-600/20 col-span-1 row-span-1' : ''}
                ${btn.type === 'memory' ? 'bg-transparent text-neutral-500 hover:text-neutral-300 text-[10px] font-bold h-8' : ''}
                ${btn.className || ''}
              `}
            >
              {/* Inner Label */}
              <span className="relative z-10">{btn.label}</span>
              
              {/* Ripple Effect */}
              {ripples.filter(ripple => ripple.buttonIdx === idx).map(ripple => (
                <motion.span
                  key={ripple.id}
                  initial={{ scale: 0, opacity: 0.6 }}
                  animate={{ scale: 4, opacity: 0 }}
                  transition={{ duration: 0.6, ease: "easeOut" }}
                  style={{
                    position: 'absolute',
                    left: ripple.x,
                    top: ripple.y,
                    transform: 'translate(-50%, -50%)',
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    backgroundColor: 'white',
                    pointerEvents: 'none',
                    zIndex: 0
                  }}
                  className={ripple.color}
                />
              ))}

              {/* Hover Glow */}
              <div className="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
            </button>
          ))}
        </div>

        {/* History Modal Overlay */}
        <AnimatePresence>
          {showHistory && (
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="absolute inset-0 bg-neutral-900 border-l border-neutral-800 z-50 flex flex-col"
            >
              <div className="p-8 flex justify-between items-center border-b border-neutral-800">
                <h3 className="text-xl font-bold">ইতিহাস</h3>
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
                      className="group p-4 bg-neutral-800/40 rounded-3xl border border-transparent hover:border-neutral-700 transition-all cursor-pointer"
                      onClick={() => {
                        setDisplay(item.result);
                        setEquation('');
                        setLastResult(null);
                        setShowHistory(false);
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
      <div className="mt-8 text-neutral-600 text-[10px] uppercase tracking-[0.3em] font-bold">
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
