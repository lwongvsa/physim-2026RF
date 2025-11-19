import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine
} from 'recharts';
import { SimulationDataPoint, ExperimentResult } from '../types';

interface ChartsProps {
  liveData: SimulationDataPoint[];
  historyData: ExperimentResult[];
  activeTab: 'live' | 'history';
  setActiveTab: (tab: 'live' | 'history') => void;
}

export const Charts: React.FC<ChartsProps> = ({ liveData, historyData, activeTab, setActiveTab }) => {
  
  // Format history data for plotting
  const formattedHistory = historyData.map(d => ({
    id: d.id,
    height: d.maxHeight,
    dropHeight: d.params.dropHeight,
    ratio: d.params.outerRadius / d.params.innerRadius
  }));

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex flex-col h-full">
      <div className="flex gap-4 border-b border-slate-100 mb-4">
        <button
          className={`pb-2 px-1 text-sm font-semibold transition-colors border-b-2 ${
            activeTab === 'live' 
              ? 'text-blue-600 border-blue-600' 
              : 'text-slate-500 border-transparent hover:text-slate-700'
          }`}
          onClick={() => setActiveTab('live')}
        >
          Live Streaming (H vs t)
        </button>
        <button
          className={`pb-2 px-1 text-sm font-semibold transition-colors border-b-2 ${
            activeTab === 'history' 
              ? 'text-blue-600 border-blue-600' 
              : 'text-slate-500 border-transparent hover:text-slate-700'
          }`}
          onClick={() => setActiveTab('history')}
        >
          Max Height vs Drop #
        </button>
      </div>

      <div className="flex-grow min-h-[250px]">
        <ResponsiveContainer width="100%" height="100%">
          {activeTab === 'live' ? (
            <LineChart data={liveData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis 
                dataKey="time" 
                type="number"
                label={{ value: 'Time (ms)', position: 'insideBottomRight', offset: -5 }} 
                domain={['auto', 'auto']}
                tick={{fontSize: 12}}
              />
              <YAxis 
                label={{ value: 'Jet Height (cm)', angle: -90, position: 'insideLeft' }} 
                domain={[0, 'auto']}
                tick={{fontSize: 12}}
              />
              <Tooltip 
                contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.9)', borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                itemStyle={{ color: '#2563eb' }}
                labelStyle={{ color: '#64748b' }}
                formatter={(value: number) => [value.toFixed(1) + ' cm', 'Height']}
                labelFormatter={(label) => `T: ${Math.round(label)}ms`}
              />
              <Line 
                type="monotone" 
                dataKey="height" 
                stroke="#2563eb" 
                strokeWidth={2} 
                dot={false} 
                isAnimationActive={false}
              />
            </LineChart>
          ) : (
            <LineChart data={formattedHistory}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis 
                dataKey="id" 
                label={{ value: 'Experiment ID', position: 'insideBottomRight', offset: -5 }}
                tick={{fontSize: 12}}
              />
              <YAxis 
                label={{ value: 'Max Height (cm)', angle: -90, position: 'insideLeft' }}
                tick={{fontSize: 12}}
              />
               <Tooltip 
                cursor={{ stroke: '#94a3b8', strokeWidth: 1 }}
                content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    return (
                        <div className="bg-white p-3 rounded shadow border border-slate-100 text-xs">
                        <p className="font-bold text-slate-700 mb-1">Exp #{label}</p>
                        <p className="text-blue-600">Max H: {data.height.toFixed(1)} cm</p>
                        <p className="text-slate-500">Drop H: {data.dropHeight} cm</p>
                        <p className="text-slate-500">Ratio: {data.ratio.toFixed(2)}</p>
                        </div>
                    );
                    }
                    return null;
                }}
               />
              <Line 
                type="stepAfter" 
                dataKey="height" 
                stroke="#059669" 
                strokeWidth={2} 
                activeDot={{ r: 6 }}
              />
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
};
