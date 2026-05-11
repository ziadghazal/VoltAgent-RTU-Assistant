/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Zap, 
  Terminal, 
  Activity, 
  AlertTriangle, 
  Settings, 
  Cpu, 
  Database, 
  Search, 
  Send,
  Loader2,
  CheckCircle2,
  Info,
  ShieldAlert
} from 'lucide-react';
import { cn } from './lib/utils';
import { generateDiagnostic } from './services/geminiService';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'terminal' | 'modules' | 'loops' | 'alarms' | 'kb'>('terminal');
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: 'System ready. VoltAgent RTU Troubleshooting Assistant online. How can I assist with your SCADA or RTU diagnostics today?',
      timestamp: new Date().toLocaleTimeString()
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, activeTab]);

  const handleSend = async (messageOverride?: string) => {
    const textToSend = messageOverride || input;
    if (!textToSend.trim() || isLoading) return;

    const userMessage: Message = {
      role: 'user',
      content: textToSend,
      timestamp: new Date().toLocaleTimeString()
    };

    setMessages(prev => [...prev, userMessage]);
    if (!messageOverride) setInput('');
    setIsLoading(true);

    try {
      const resultText = await generateDiagnostic(textToSend);
      
      const assistantMessage: Message = {
        role: 'assistant',
        content: resultText,
        timestamp: new Date().toLocaleTimeString()
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'Error: Failed to process diagnostic request locally using Gemini API.',
        timestamp: new Date().toLocaleTimeString()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const renderTerminal = () => (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Header Actions */}
      <header className="h-14 border-b border-slate-800 flex items-center justify-between px-6 bg-slate-900/30 backdrop-blur-md z-10 shrink-0">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-mono text-slate-400 tracking-tight">ACTIVE_SESSION: RTU_0582</span>
          </div>
          <div className="w-px h-4 bg-slate-800" />
          <span className="text-xs font-mono text-slate-500">TAG: P-101-TX-04</span>
        </div>
        <div className="flex gap-2">
          <button className="px-3 py-1.5 rounded bg-slate-800 text-[10px] uppercase font-bold text-slate-300 border border-slate-700 hover:bg-slate-700 transition-colors">
            Export Logs
          </button>
          <button className="h-8 w-8 rounded bg-volt-cyan/10 border border-volt-cyan/20 flex items-center justify-center text-volt-cyan hover:bg-volt-cyan/20 transition-colors">
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Chat Area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-thin scrollbar-thumb-slate-800">
        {messages.length === 1 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pb-4">
            {[
              { title: "RTU Comm Failure", text: "RTU communication failure on slave ID 5. No response from device." },
              { title: "Modbus CRC Error", text: "Seeing frequent Modbus CRC errors on serial port 2. Signal quality is 80%." },
              { tag: "FLOW-TX-01", title: "Frozen Value", text: "AI-204 value from flow transmitter is frozen at 42.5 mA." },
              { title: "Watchdog Reset", text: "RTU rebooted 3 times in the last hour. Logs show watchdog time-out." },
            ].map((example, i) => (
              <button
                key={i}
                onClick={() => handleSend(example.text)}
                className="p-3 bg-slate-800/40 border border-slate-700/50 rounded-xl text-left hover:border-volt-cyan/50 hover:bg-volt-cyan/5 transition-all group"
              >
                <div className="text-[10px] text-slate-500 font-bold uppercase mb-1">{example.tag || 'DIAGNOSTIC'}</div>
                <div className="text-xs font-bold text-slate-300 group-hover:text-volt-cyan transition-colors">{example.title}</div>
                <p className="text-[10px] text-slate-500 line-clamp-1 mt-1">{example.text}</p>
              </button>
            ))}
          </div>
        )}

        <AnimatePresence initial={false}>
          {messages.map((msg, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn(
                "flex gap-4 max-w-3xl animate-in",
                msg.role === 'user' ? "ml-auto flex-row-reverse" : ""
              )}
            >
              <div className={cn(
                "w-8 h-8 rounded shrink-0 flex items-center justify-center font-mono text-[10px] font-bold border shadow-lg",
                msg.role === 'assistant' 
                  ? "bg-volt-cyan/20 border-volt-cyan/30 text-volt-cyan" 
                  : "bg-slate-700 border-slate-600 text-slate-300"
              )}>
                {msg.role === 'assistant' ? 'VA' : 'OP'}
              </div>
              <div className={cn(
                "p-4 rounded-xl border relative shadow-xl max-w-[85%]",
                msg.role === 'assistant' 
                  ? "bg-slate-800/80 border-slate-700 text-slate-200" 
                  : "bg-volt-cyan border-volt-cyan text-slate-900"
              )}>
                {formatContent(msg.content)}
                <span className={cn(
                  "absolute -bottom-5 text-[10px] font-mono text-slate-500",
                  msg.role === 'user' ? "right-0" : "left-0"
                )}>
                  {msg.timestamp}
                </span>
              </div>
            </motion.div>
          ))}
          {isLoading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex gap-4 max-w-3xl"
            >
              <div className="w-8 h-8 rounded bg-volt-cyan/20 border border-volt-cyan/30 flex items-center justify-center">
                <Loader2 className="w-4 h-4 text-volt-cyan animate-spin" />
              </div>
              <div className="bg-slate-800/50 border border-slate-700 p-3 rounded-lg">
                <span className="text-xs font-mono text-slate-400 animate-pulse">Analysing signals...</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Input Bar */}
      <div className="p-6 border-t border-slate-800 bg-slate-900/50 shrink-0">
        <div className="max-w-4xl mx-auto flex gap-4">
          <div className="flex-1 relative">
            <input
              type="text"
              placeholder="Describe RTU fault or paste SCADA alarm log..."
              className="w-full bg-slate-800/80 border border-slate-700 rounded-lg px-4 py-3 pl-10 text-sm focus:outline-none focus:border-volt-cyan focus:ring-1 focus:ring-volt-cyan/30 transition-all font-mono"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            />
            <Terminal className="absolute left-3 top-3.5 w-4 h-4 text-slate-500" />
          </div>
          <button
            onClick={() => handleSend()}
            disabled={isLoading || !input.trim()}
            className="bg-volt-cyan hover:bg-cyan-400 text-slate-900 px-6 py-3 rounded-lg font-bold text-sm flex items-center gap-2 transition-all disabled:opacity-50 active:scale-95 shrink-0"
          >
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            RUN DIAGNOSTIC
          </button>
        </div>
      </div>
    </div>
  );

  const renderModules = () => (
    <div className="p-8 space-y-6 overflow-y-auto w-full">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">RTU Hardware Modules</h2>
          <p className="text-slate-400 text-sm">Physical chassis and card status for Rack 01</p>
        </div>
        <div className="bg-slate-800/50 px-3 py-1 rounded border border-slate-700 text-[10px] font-mono text-slate-400">
          Uptime: 142d 04h 22m
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {[
          { id: 'CPU-01', type: 'Processor', status: 'Healthy', temp: '42°C', load: '12%', color: 'bg-emerald-500' },
          { id: 'COM-01', type: 'Serial/RS485', status: 'Healthy', temp: '38°C', load: '45%', color: 'bg-emerald-500' },
          { id: 'COM-02', type: 'Ethernet', status: 'Warning', msg: 'Packet Loss', temp: '45°C', load: '88%', color: 'bg-amber-500' },
          { id: 'DI-101', type: 'Digital Input (32)', status: 'Healthy', temp: '36°C', load: 'Low', color: 'bg-emerald-500' },
          { id: 'DO-101', type: 'Digital Output (16)', status: 'Healthy', temp: '39°C', load: 'Med', color: 'bg-emerald-500' },
          { id: 'AI-201', type: 'Analog Input (16)', status: 'Fault', msg: 'Calibration drift', temp: '54°C', load: 'High', color: 'bg-red-500' },
          { id: 'AO-201', type: 'Analog Output (8)', status: 'Healthy', temp: '40°C', load: 'Low', color: 'bg-emerald-500' },
          { id: 'PWR-01', type: 'Power Supply', status: 'Healthy', temp: '48°C', load: '65%', color: 'bg-emerald-500' },
        ].map((mod) => (
          <div key={mod.id} className="bg-slate-800/40 border border-slate-700 rounded-xl p-5 hover:border-volt-cyan/30 transition-colors group">
            <div className="flex justify-between items-start mb-4">
              <div className={`w-2 h-8 rounded-full ${mod.color}`} />
              <div className="bg-slate-900/50 p-2 rounded-lg border border-slate-700 group-hover:border-volt-cyan/20">
                <Cpu className="w-5 h-5 text-slate-400 group-hover:text-volt-cyan transition-colors" />
              </div>
            </div>
            <h4 className="font-bold text-slate-200">{mod.id}</h4>
            <p className="text-xs text-slate-500 mb-4">{mod.type}</p>
            <div className="space-y-2">
              <div className="flex justify-between text-[10px] uppercase font-bold">
                <span className="text-slate-500">Status</span>
                <span className={mod.status === 'Healthy' ? 'text-emerald-400' : mod.status === 'Warning' ? 'text-amber-400' : 'text-red-400'}>
                  {mod.status}
                </span>
              </div>
              {mod.msg && <p className="text-[10px] text-slate-400 bg-slate-900/50 p-1.5 rounded">{mod.msg}</p>}
              <div className="grid grid-cols-2 gap-2 mt-4">
                <div className="bg-slate-900/30 p-2 rounded flex flex-col">
                  <span className="text-[8px] text-slate-500 uppercase font-bold">Temp</span>
                  <span className="text-xs font-mono text-slate-300">{mod.temp}</span>
                </div>
                <div className="bg-slate-900/30 p-2 rounded flex flex-col">
                  <span className="text-[8px] text-slate-500 uppercase font-bold">Load</span>
                  <span className="text-xs font-mono text-slate-300">{mod.load}</span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderLoops = () => (
    <div className="p-8 space-y-6 overflow-y-auto w-full">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Signal Loop Verification</h2>
          <p className="text-slate-400 text-sm">Real-time signal injection and response tracking</p>
        </div>
        <button className="bg-volt-cyan text-slate-900 px-4 py-2 rounded-lg font-bold text-xs">NEW LOOP TEST</button>
      </div>

      <div className="bg-slate-800/40 border border-slate-700 rounded-2xl overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-slate-900/50 border-b border-slate-700">
            <tr>
              <th className="px-6 py-4 text-[10px] uppercase font-bold text-slate-500">Tag Name</th>
              <th className="px-6 py-4 text-[10px] uppercase font-bold text-slate-500">Type</th>
              <th className="px-6 py-4 text-[10px] uppercase font-bold text-slate-500">Description</th>
              <th className="px-6 py-4 text-[10px] uppercase font-bold text-slate-500">Current Value</th>
              <th className="px-6 py-4 text-[10px] uppercase font-bold text-slate-500">Field Check</th>
              <th className="px-6 py-4 text-[10px] uppercase font-bold text-slate-500">Quality</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {[
              { tag: 'P-101-TX-04', type: 'AI', desc: 'Pump Discharge Pressure', val: '42.5 PSI', check: 'PASSED', quality: 'GOOD' },
              { tag: 'V-200-ZSO', type: 'DI', desc: 'Inlet Valve Open LS', val: 'OPEN', check: 'PENDING', quality: 'GOOD' },
              { tag: 'F-301-FT', type: 'AI', desc: 'Main Flow Transmitter', val: '124 m3/h', check: 'FAILED', quality: 'BAD' },
              { tag: 'L-402-LT', type: 'AI', desc: 'Storage Tank Level', val: '88.2%', check: 'PASSED', quality: 'GOOD' },
              { tag: 'T-105-TE', type: 'AI', desc: 'Process Temp Element', val: '156°F', check: 'PASSED', quality: 'GOOD' },
            ].map((loop, i) => (
              <tr key={i} className="hover:bg-slate-800/20 transition-colors">
                <td className="px-6 py-4">
                  <span className="text-xs font-mono font-bold text-volt-cyan">{loop.tag}</span>
                </td>
                <td className="px-6 py-4">
                  <span className="text-[10px] bg-slate-700 px-2 py-0.5 rounded text-slate-300">{loop.type}</span>
                </td>
                <td className="px-6 py-4 text-xs text-slate-400">{loop.desc}</td>
                <td className="px-6 py-4 text-xs font-mono text-slate-200">{loop.val}</td>
                <td className="px-6 py-4">
                  <span className={cn(
                    "text-[10px] font-bold px-2 py-0.5 rounded",
                    loop.check === 'PASSED' ? 'bg-emerald-500/10 text-emerald-500' : 
                    loop.check === 'FAILED' ? 'bg-red-500/10 text-red-500' : 'bg-slate-700 text-slate-500'
                  )}>
                    {loop.check}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <div className={cn("w-1.5 h-1.5 rounded-full", loop.quality === 'GOOD' ? 'bg-emerald-500' : 'bg-red-500')} />
                    <span className="text-[10px] text-slate-500">{loop.quality}</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderAlarms = () => (
    <div className="p-8 space-y-6 overflow-y-auto w-full">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Alarm Ingestion Engine</h2>
          <p className="text-slate-400 text-sm">Analyze bulk SCADA event logs for root cause patterns</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
           <div className="bg-slate-800/40 border border-slate-700 rounded-xl p-6">
              <h3 className="text-sm font-bold text-slate-300 mb-4 flex items-center gap-2">
                <Terminal className="w-4 h-4 text-volt-cyan" />
                Raw Log Ingest
              </h3>
              <textarea 
                className="w-full h-64 bg-slate-900/50 border border-slate-700 rounded-lg p-4 font-mono text-xs text-slate-400 focus:outline-none focus:border-volt-cyan transition-all"
                placeholder="2026-05-11 08:44:22 [WARNING] MODBUS_RTU_01: Operation timeout on Slave 5...
2026-05-11 08:44:25 [ERROR] RTU_WATCHDOG: System reboot initiated due to lack of response..."
              />
              <button 
                className="mt-4 w-full bg-volt-cyan text-slate-900 py-3 rounded-lg font-bold text-sm tracking-wide"
                onClick={() => handleSend("Analyze these logs:\n" + "2026-05-11 08:44:22 [WARNING] MODBUS_RTU_01: Operation timeout on Slave 5...\n2026-05-11 08:44:25 [ERROR] RTU_WATCHDOG: System reboot initiated due to lack of response...")}
              >
                INGEST & CORRELATE
              </button>
           </div>
        </div>

        <div className="space-y-4">
           <div className="bg-slate-800/40 border border-slate-700 rounded-xl p-4">
              <h4 className="text-[10px] font-bold text-slate-500 uppercase mb-4 tracking-widest">Active Suppressions</h4>
              <div className="space-y-3">
                 {[
                   { group: 'MODBUS_TIMEOUT', active: 14, noise: 'High' },
                   { group: 'SIGNAL_FLOAT', active: 3, noise: 'Low' },
                   { group: 'PWR_FLUCTUATION', active: 22, noise: 'Critical' },
                 ].map((g, i) => (
                   <div key={i} className="flex justify-between items-center bg-slate-900/30 p-2 rounded border border-slate-800">
                      <div>
                        <p className="text-[10px] font-bold text-slate-300">{g.group}</p>
                        <p className="text-[9px] text-slate-500">{g.active} events hidden</p>
                      </div>
                      <span className={cn(
                        "text-[9px] font-bold px-1.5 py-0.5 rounded",
                        g.noise === 'Critical' ? 'bg-red-500/20 text-red-500' : 'bg-slate-700 text-slate-400'
                      )}>{g.noise}</span>
                   </div>
                 ))}
              </div>
           </div>
        </div>
      </div>
    </div>
  );

  const renderKB = () => (
    <div className="p-8 space-y-6 overflow-y-auto w-full">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Knowledge Base</h2>
          <p className="text-slate-400 text-sm">Industrial standards, manuals, and troubleshooting flows</p>
        </div>
        <div className="relative">
          <input 
            type="text" 
            placeholder="Search documentation..."
            className="bg-slate-800/80 border border-slate-700 rounded-lg px-4 py-2 pl-10 text-xs text-slate-300 w-64 focus:border-volt-cyan"
          />
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[
          { title: 'Yokogawa FAST/TOOLS', category: 'SCADA', items: ['Alarm Suppression Guide', 'HMI Scripting Reference', 'DNP3 Driver Config'] },
          { title: 'Modbus Protocol', category: 'Communication', items: ['Function Codes Reference', 'CRC Calculation Guide', 'RS485 Best Practices'] },
          { title: 'RTU Maintenance', category: 'Hardware', items: ['Battery Replacement Cycle', 'Module Hot-Swap Procedures', 'I/O Calibration Steps'] },
          { title: 'Network Security', category: 'Infrastructure', items: ['Firewall Rule Templates', 'Remote Access Policy', 'VPN Diagnostics'] },
          { title: 'Loop Check Procedures', category: 'Field', items: ['Instrument Zero/Span', 'Point-to-Point Testing', 'Safety Interlock Verify'] },
        ].map((cat, i) => (
          <div key={i} className="bg-slate-800/40 border border-slate-700 rounded-xl p-6 hover:border-volt-cyan/30 transition-all">
             <div className="text-[10px] font-bold text-volt-cyan uppercase mb-2 tracking-tighter">{cat.category}</div>
             <h3 className="text-lg font-bold text-slate-200 mb-4">{cat.title}</h3>
             <ul className="space-y-2">
                {cat.items.map((item, j) => (
                  <li key={j} className="text-xs text-slate-500 flex items-center gap-2 hover:text-slate-300 cursor-pointer">
                    <Info className="w-3 h-3 text-slate-600" />
                    {item}
                  </li>
                ))}
             </ul>
          </div>
        ))}
      </div>
    </div>
  );

  const formatContent = (content: string) => {
    if (content.includes('1. Possible Causes')) {
      const sections = content.split(/\d\.\s/).filter(Boolean);
      return (
        <div className="space-y-4">
          {sections.map((section, idx) => {
            const title = ['Possible Causes', 'Diagnostic Steps', 'Recommended Fix', 'Safety Notes'][idx];
            if (!title) return null;
            const items = section.replace(title, '').split('\n').filter(s => s.trim() && s.trim() !== ':');
            
            return (
              <div key={idx} className="border-l-2 border-volt-cyan/30 pl-4 py-1">
                <h4 className={cn(
                  "text-xs font-bold uppercase tracking-widest mb-2 flex items-center gap-2",
                  idx === 3 ? "text-red-400" : "text-volt-cyan"
                )}>
                  {idx === 0 && <Search className="w-3 h-3" />}
                  {idx === 1 && <Activity className="w-3 h-3" />}
                  {idx === 2 && <CheckCircle2 className="w-3 h-3" />}
                  {idx === 3 && <ShieldAlert className="w-3 h-3" />}
                  {title}
                </h4>
                <ul className="space-y-1">
                  {items.map((item, i) => (
                    <li key={i} className="text-sm text-slate-300 flex gap-2">
                       <span className="text-volt-cyan/50 opacity-50 shrink-0">•</span>
                       <span>{item.replace(/^-\s*/, '')}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      );
    }
    return <p className="text-sm leading-relaxed font-mono whitespace-pre-wrap">{content}</p>;
  };

  return (
    <div className="flex h-screen bg-industrial-bg overflow-hidden select-none">
      {/* Sidebar */}
      <aside className="w-64 border-r border-slate-800 bg-slate-900/50 flex flex-col shrink-0">
        <div className="p-6 flex items-center gap-3 border-b border-slate-800">
          <div className="w-10 h-10 rounded-lg bg-volt-cyan/20 flex items-center justify-center border border-volt-cyan/30">
            <Zap className="text-volt-cyan w-6 h-6" fill="currentColor" />
          </div>
          <div>
            <h1 className="font-bold text-slate-100 tracking-tight leading-none bg-gradient-to-br from-white to-slate-400 bg-clip-text text-transparent">
              VOLT
              <span className="text-volt-cyan">AGENT</span>
            </h1>
            <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">RTU Diagnostic v2.4</span>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          <div className="text-[10px] text-slate-500 uppercase font-bold px-3 mb-2">Systems</div>
          {[
            { icon: Terminal, label: 'Terminal', id: 'terminal' },
            { icon: Cpu, label: 'RTU Modules', id: 'modules' },
            { icon: Activity, label: 'Loop Checks', id: 'loops' },
            { icon: AlertTriangle, label: 'Alarm Ingest', id: 'alarms' },
            { icon: Database, label: 'Knowledge Base', id: 'kb' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id as any)}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-all duration-200",
                activeTab === item.id 
                  ? "bg-volt-cyan/10 text-volt-cyan border border-volt-cyan/20" 
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800 border border-transparent"
              )}
            >
              <item.icon className="w-4 h-4" />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800 bg-slate-900/80 shrink-0">
          <div className="flex items-center gap-3 p-2 rounded-lg bg-slate-800/50 border border-slate-700/50">
            <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center">
              <Settings className="w-4 h-4 text-slate-400" />
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="text-xs font-medium text-slate-300 truncate">System Config</p>
              <p className="text-[10px] text-slate-500">Connected via Gemini</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col relative min-w-0">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.15 }}
            className="flex-1 flex flex-col min-h-0"
          >
            {activeTab === 'terminal' && renderTerminal()}
            {activeTab === 'modules' && renderModules()}
            {activeTab === 'loops' && renderLoops()}
            {activeTab === 'alarms' && renderAlarms()}
            {activeTab === 'kb' && renderKB()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Right Diagnostic Sidebar (Contextual) */}
      <aside className="w-80 border-l border-slate-800 bg-slate-900/20 p-6 hidden xl:block overflow-y-auto shrink-0">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-6 flex items-center gap-2">
          <Activity className="w-4 h-4 text-volt-cyan" />
          Real-time Analytics
        </h3>
        
        <div className="space-y-6">
          <section className="bg-slate-800/40 border border-slate-700/50 rounded-xl p-4">
            <h4 className="text-[10px] font-bold text-slate-500 uppercase mb-3">Communication Quality</h4>
            <div className="space-y-3">
               <div>
                  <div className="flex justify-between text-[10px] font-mono text-slate-400 mb-1">
                    <span>CRC ERROR RATE</span>
                    <span className="text-emerald-400">0.02%</span>
                  </div>
                  <div className="h-1 w-full bg-slate-700 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 w-[2%]" />
                  </div>
               </div>
               <div>
                  <div className="flex justify-between text-[10px] font-mono text-slate-400 mb-1">
                    <span>POLL LATENCY</span>
                    <span className="text-volt-cyan">142ms</span>
                  </div>
                  <div className="h-1 w-full bg-slate-700 rounded-full overflow-hidden">
                    <div className="h-full bg-volt-cyan w-1/4" />
                  </div>
               </div>
            </div>
          </section>

          <section className="space-y-3">
             <h4 className="text-[10px] font-bold text-slate-500 uppercase">Recent Faults</h4>
             {[
               { tag: 'AI-204', msg: 'Value Frozen', time: '14:22', severity: 'high' },
               { tag: 'COM-05', msg: 'Timeout Error', time: '12:05', severity: 'medium' },
               { tag: 'RTU-MOD', msg: 'Supply Reset', time: '09:44', severity: 'low' },
             ].map((fault, idx) => (
               <div key={idx} className="flex items-center gap-3 p-2 rounded bg-slate-800/30 border border-slate-800">
                  <div className={cn(
                    "w-1.5 h-8 rounded-full",
                    fault.severity === 'high' ? 'bg-red-500' : fault.severity === 'medium' ? 'bg-amber-500' : 'bg-blue-500'
                  )} />
                  <div className="flex-1">
                     <p className="text-[10px] font-bold text-slate-300">{fault.tag}</p>
                     <p className="text-[9px] text-slate-500">{fault.msg}</p>
                  </div>
                  <span className="text-[9px] font-mono text-slate-600">{fault.time}</span>
               </div>
             ))}
          </section>

          <div className="p-4 rounded-xl bg-gradient-to-br from-volt-cyan/10 to-blue-500/10 border border-volt-cyan/20">
            <div className="flex items-center gap-2 mb-2">
               <Info className="w-3 h-3 text-volt-cyan" />
               <span className="text-[10px] font-bold text-volt-cyan uppercase">System Note</span>
            </div>
            <p className="text-[10px] text-slate-400 leading-normal">
              Always verify transmitter grounding topology when encountering "Bad Quality" flags in FAST/TOOLS.
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
