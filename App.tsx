
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { SimulationParams, SimState, SimulationDataPoint, ExperimentResult } from './types';
import { ControlPanel } from './components/ControlPanel';
import { SimulationCanvas } from './components/SimulationCanvas';
import { DataLogger } from './components/DataLogger';
import { Charts } from './components/Charts';
import { explainPhysics, analyzeResults } from './services/gemini';
import { Beaker, MessageSquareQuote, Sparkles } from 'lucide-react';

const DEFAULT_PARAMS: SimulationParams = {
  dropHeight: 50,
  innerRadius: 1.5,
  outerRadius: 3.0,
  mass: 50
};

const App: React.FC = () => {
  // State
  const [params, setParams] = useState<SimulationParams>(DEFAULT_PARAMS);
  const [simState, setSimState] = useState<SimState>(SimState.IDLE);
  const [liveData, setLiveData] = useState<SimulationDataPoint[]>([]);
  const [results, setResults] = useState<ExperimentResult[]>([]);
  const [activeTab, setActiveTab] = useState<'live' | 'history'>('live');
  
  // AI State
  const [aiExplanation, setAiExplanation] = useState<string>("");
  const [isAiLoading, setIsAiLoading] = useState(false);

  // Refs used to track state across re-renders without triggering them
  const currentRunMaxHeight = useRef<number>(0);
  const isDataLoggedRef = useRef<boolean>(false);

  const handleStart = useCallback(() => {
    if (simState !== SimState.IDLE && simState !== SimState.FINISHED) return;
    
    // Reset for new run
    setLiveData([]);
    currentRunMaxHeight.current = 0;
    isDataLoggedRef.current = false; // Reset logging guard
    setSimState(SimState.FALLING);
    setActiveTab('live');
  }, [simState]);

  const handleReset = useCallback(() => {
    setSimState(SimState.IDLE);
    setLiveData([]);
    setAiExplanation("");
    currentRunMaxHeight.current = 0;
    isDataLoggedRef.current = false;
  }, []);

  const handleClearData = () => {
    setResults([]);
  };

  const handleUpdateHeight = useCallback((height: number, time: number) => {
    setLiveData(prev => {
      // Performance: limit array size if needed, but for sim duration <10s, appending is fine
      return [...prev, { time: Math.round(time), height }];
    });

    if (height > currentRunMaxHeight.current) {
      currentRunMaxHeight.current = height;
    }
  }, []);

  // Watch for simulation finish to log data
  useEffect(() => {
    // Only log if finished AND we haven't logged this run yet
    if (simState === SimState.FINISHED && !isDataLoggedRef.current) {
      const newResult: ExperimentResult = {
        id: results.length + 1,
        timestamp: new Date().toLocaleTimeString(),
        params: { ...params },
        maxHeight: currentRunMaxHeight.current,
        duration: liveData.length > 0 ? liveData[liveData.length - 1].time : 0
      };
      
      setResults(prev => [...prev, newResult]);
      isDataLoggedRef.current = true; // Mark as logged to prevent infinite loop
    }
  }, [simState, params, liveData, results.length]);

  const handleExplain = async () => {
    setIsAiLoading(true);
    const text = await explainPhysics(params);
    setAiExplanation(text);
    setIsAiLoading(false);
  };

  const handleAnalyze = async () => {
    setIsAiLoading(true);
    const text = await analyzeResults(results);
    setAiExplanation(text);
    setIsAiLoading(false);
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 text-white p-2 rounded-lg shadow-md">
              <Beaker size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-800 tracking-tight">Ring Fountain Simulator</h1>
              <p className="text-xs text-slate-500">Computational Physics Module: Fluid Dynamics</p>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-2 text-sm text-slate-500 bg-slate-100 px-3 py-1.5 rounded-full">
             <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
             System Ready
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow p-4 md:p-6 max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Controls */}
        <div className="lg:col-span-3 space-y-6">
          <ControlPanel 
            params={params}
            setParams={setParams}
            onStart={handleStart}
            onReset={handleReset}
            isSimulating={simState !== SimState.IDLE && simState !== SimState.FINISHED}
            onExplain={handleExplain}
            isExplaining={isAiLoading}
          />
          
          {/* AI Insight Box */}
          {aiExplanation && (
            <div className="bg-indigo-50 border border-indigo-100 p-4 rounded-xl shadow-sm animate-in fade-in slide-in-from-bottom-4">
              <h3 className="flex items-center gap-2 text-indigo-800 font-semibold mb-2">
                <Sparkles size={16} /> AI Analysis
              </h3>
              <div className="text-sm text-indigo-900 leading-relaxed whitespace-pre-wrap font-medium">
                {aiExplanation}
              </div>
            </div>
          )}
        </div>

        {/* Center: Simulation Visual */}
        <div className="lg:col-span-5 h-[500px] lg:h-auto min-h-[400px]">
          <SimulationCanvas 
            params={params} 
            simState={simState} 
            setSimState={setSimState}
            onUpdateHeight={handleUpdateHeight}
          />
        </div>

        {/* Right Column: Data & Graphs */}
        <div className="lg:col-span-4 flex flex-col gap-6 h-[800px] lg:h-auto">
          <div className="flex-1 min-h-[300px]">
             <Charts 
               liveData={liveData} 
               historyData={results} 
               activeTab={activeTab} 
               setActiveTab={setActiveTab}
             />
          </div>
          <div className="flex-1 min-h-[300px]">
            <DataLogger results={results} onClear={handleClearData} />
            <div className="mt-2">
                <button 
                    onClick={handleAnalyze}
                    disabled={results.length < 2 || isAiLoading}
                    className="w-full text-xs flex justify-center items-center gap-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 py-2 rounded transition-colors disabled:opacity-50"
                >
                    <MessageSquareQuote size={14}/> Analyze Trend with AI
                </button>
            </div>
          </div>
        </div>

      </main>
    </div>
  );
};

export default App;
