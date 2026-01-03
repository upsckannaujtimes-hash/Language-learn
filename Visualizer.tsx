import React from 'react';

interface VisualizerProps {
  volume: number;
  isActive: boolean;
}

const Visualizer: React.FC<VisualizerProps> = ({ volume, isActive }) => {
  // Create 5 bars
  const bars = [0, 1, 2, 3, 4];
  
  return (
    <div className="flex items-center justify-center space-x-2 h-32 w-full">
      {isActive ? (
        bars.map((i) => {
          // Calculate height based on volume and index to create a wave effect
          const height = Math.max(10, Math.min(100, volume * 100 * (1.5 - Math.abs(2 - i) * 0.3)));
          return (
            <div
              key={i}
              className="w-3 bg-indigo-500 rounded-full transition-all duration-75 ease-out"
              style={{ 
                height: `${height}%`,
                opacity: 0.7 + (volume * 0.3)
              }}
            />
          );
        })
      ) : (
        <div className="text-slate-400 text-sm font-medium animate-pulse">
          Connecting to AI Tutor...
        </div>
      )}
    </div>
  );
};

export default Visualizer;
