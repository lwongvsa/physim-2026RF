import React from 'react';
import { SimulationParams } from '../types';
import { Play, RefreshCw, BrainCircuit } from 'lucide-react';

interface ControlPanelProps {
  params: SimulationParams;
  setParams: (params: SimulationParams) => void;
  onStart: () => void;
  onReset: () => void;
  isSimulating: boolean;
  onExplain: () => void;
  isExplaining: boolean;
}

const SliderControl: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (val: number) => void;
  disabled?: boolean;
}> = ({ label, value, min, max, step, unit, onChange, disabled }) => (
  <div className="mb-4">
    <div className="flex justify-between mb-1">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      <span className="text-sm text-slate-500 font-mono">{value} {unit}</span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      disabled={disabled}
      className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
    />
  </div>
);

export const ControlPanel: React.FC<ControlPanelProps> = ({
  params,
  setParams,
  onStart,
  onReset,
  isSimulating,
  onExplain,
  isExplaining
}) => {
  const handleChange = (key: keyof SimulationParams, value: number) => {
    setParams({ ...params, [key]: value });
  };

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 h-full flex flex-col">
      <h2 className="text-lg font-bold text-slate-800 mb-4 border-b pb-2">Parameters</h2>
      
      <div className="flex-grow">
        <SliderControl
          label="Drop Height"
          value={params.dropHeight}
          min={10}
          max={200}
          step={5}
          unit="cm"
          onChange={(v) => handleChange('dropHeight', v)}
          disabled={isSimulating}
        />
        <SliderControl
          label="Inner Radius"
          value={params.innerRadius}
          min={0.5}
          max={5}
          step={0.1}
          unit="cm"
          onChange={(v) => handleChange('innerRadius', v)}
          disabled={isSimulating}
        />
        <SliderControl
          label="Outer Radius"
          value={params.outerRadius}
          min={params.innerRadius + 0.5}
          max={10}
          step={0.1}
          unit="cm"
          onChange={(v) => handleChange('outerRadius', v)}
          disabled={isSimulating}
        />
        <SliderControl
          label="Mass"
          value={params.mass}
          min={10}
          max={500}
          step={10}
          unit="g"
          onChange={(v) => handleChange('mass', v)}
          disabled={isSimulating}
        />
      </div>

      <div className="mt-6 space-y-3">
        <button
          onClick={onStart}
          disabled={isSimulating}
          className="w-full flex items-center justify-center gap-2 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
        >
          <Play size={20} />
          {isSimulating ? 'Simulating...' : 'Start Drop'}
        </button>

        <div className="flex gap-2">
            <button
                onClick={onReset}
                className="flex-1 flex items-center justify-center gap-2 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-medium transition-colors border border-slate-200"
            >
                <RefreshCw size={18} />
                Reset
            </button>
            <button
                onClick={onExplain}
                disabled={isExplaining}
                className="flex-1 flex items-center justify-center gap-2 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg font-medium transition-colors border border-indigo-200"
            >
                <BrainCircuit size={18} />
                {isExplaining ? '...' : 'AI Explain'}
            </button>
        </div>
      </div>
    </div>
  );
};
