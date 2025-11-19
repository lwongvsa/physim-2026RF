
import React, { useRef, useEffect, useState } from 'react';
import { SimulationParams, SimState } from '../types';

interface SimulationCanvasProps {
  params: SimulationParams;
  simState: SimState;
  setSimState: (state: SimState) => void;
  onUpdateHeight: (height: number, time: number) => void;
}

export const SimulationCanvas: React.FC<SimulationCanvasProps> = React.memo(({
  params,
  simState,
  setSimState,
  onUpdateHeight
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>(0);
  const phaseStartTimeRef = useRef<number>(0);
  const simStartTimeRef = useRef<number>(0);
  
  // Track if we have initialized the drop physics for the current run
  const isPhysicsCalculatedRef = useRef<boolean>(false);

  // Use refs for physics state to avoid closure staleness in animation loop
  const physicsState = useRef({
    waterHeight: 0, // Max calculated jet height
    currentJetHeight: 0,
    ringY: 50,
  });

  // Physics Engine: Models the Worthington Jet
  const calculatePhysics = () => {
      if (isPhysicsCalculatedRef.current) return;

      // 1. Physical Constants (Water at 20°C)
      const g = 980;          // Gravity (cm/s^2)
      const rho = 1.0;        // Density of water (g/cm^3)
      const sigma = 72.8;     // Surface Tension (dyn/cm)
      const mu = 0.01;        // Dynamic Viscosity (g/cm·s)

      // 2. Impact Mechanics
      // Velocity at impact: v = sqrt(2gh)
      const impactVelocity = Math.sqrt(2 * g * params.dropHeight);
      
      // Ring Geometry calculations
      const rOut = params.outerRadius;
      const rIn = params.innerRadius;
      const areaRing = Math.PI * (Math.pow(rOut, 2) - Math.pow(rIn, 2));
      const areaHole = Math.PI * Math.pow(rIn, 2);
      const ringVolume = areaRing * 1.0; // Assuming 1cm thickness for density calc approximation
      const ringDensity = params.mass / ringVolume;

      // 3. Hydrodynamic Focusing (Cavity Collapse)
      // The "piston" effect of the ring displacing water into the central hole.
      // Ratio of displaced water area to the jet exit area.
      const areaRatio = areaRing / areaHole;
      
      // Efficiency Factor: Not all energy converts. 
      // Heavier rings penetrate better (Mass/Density effect).
      // If ring density is close to water, it decelerates fast. If high, it transfers more energy.
      const densityRatio = Math.min(ringDensity / rho, 5.0); // Cap at 5x effect
      const impactEfficiency = 0.35 * Math.log(densityRatio + 1);

      // Initial Jet Kinetic Energy estimate derived from Impact Energy
      // KE_jet ~ KE_ring * Efficiency * GeometricFocusing
      let jetVelocitySq = Math.pow(impactVelocity, 2) * areaRatio * impactEfficiency;

      // 4. Fluid Dynamics Losses
      
      // A. Viscous Dissipation (Reynolds Number approximation)
      // Higher viscosity or smaller scales = more damping
      const characteristicVel = Math.sqrt(jetVelocitySq);
      const Re = (rho * characteristicVel * rIn) / mu;
      // Friction factor reduces energy
      const viscousDrag = 1 - (500 / (Re + 500)); // Asymptotic curve
      jetVelocitySq *= viscousDrag;

      // B. Surface Tension Penalty (Weber Number approximation)
      // Surface tension resists the formation of the thin water column.
      // Work done against surface tension W = sigma * Area
      // We subtract specific energy required to form the surface.
      // We ~ Inertial Forces / Surface Tension Forces
      const We = (rho * jetVelocitySq * rIn) / sigma;
      
      // Critical Weber number check - if too low, jet doesn't form well
      let surfaceTensionPenalty = 0;
      if (We < 50) {
          surfaceTensionPenalty = 0.5; // Significant penalty for low energy/small scale
      } else {
          // Energy lost creating the surface area of the jet
          surfaceTensionPenalty = (sigma * 200) / (params.mass * g); 
      }
      
      // Calculate final Max Height from remaining Kinetic Energy
      // H = v^2 / 2g
      let hMax = (jetVelocitySq / (2 * g)) * (1 - surfaceTensionPenalty);

      // 5. Turbulence / Chaos
      // Add slight randomization (±3%) to mimic chaotic cavity collapse
      hMax = hMax * (0.97 + Math.random() * 0.06);

      // Clamp result
      physicsState.current.waterHeight = Math.max(hMax, 0.0);
      isPhysicsCalculatedRef.current = true;
      
      console.log(`Physics Calc: InputH=${params.dropHeight}, Re=${Re.toFixed(0)}, We=${We.toFixed(0)}, ResultH=${hMax.toFixed(1)}`);
  };

  // Physics Constants for Animation
  const SCALE = 3; // pixels per cm
  const BASE_WATER_LEVEL_Y = 350;
  const SIM_SPEED = 1.5;

  // Handle State Resets
  useEffect(() => {
      if (simState === SimState.IDLE) {
          physicsState.current.currentJetHeight = 0;
          physicsState.current.waterHeight = 0;
          physicsState.current.ringY = 50;
          isPhysicsCalculatedRef.current = false;
          simStartTimeRef.current = 0;
      } else if (simState === SimState.FALLING) {
          // Ensure we start fresh if just entered FALLING
          if (!isPhysicsCalculatedRef.current) {
             physicsState.current.currentJetHeight = 0;
             physicsState.current.waterHeight = 0;
             physicsState.current.ringY = 50;
          }
      }
  }, [simState]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let lastFrameTime = 0;

    const render = (time: number) => {
      // Global Sim Time Management
      if (simState === SimState.FALLING && simStartTimeRef.current === 0) {
         simStartTimeRef.current = time;
         phaseStartTimeRef.current = time;
      }
      
      if (!phaseStartTimeRef.current) phaseStartTimeRef.current = time;
      
      const phaseDeltaTime = (time - phaseStartTimeRef.current) * SIM_SPEED;
      const totalElapsedTime = simState === SimState.IDLE ? 0 : (time - simStartTimeRef.current) * SIM_SPEED;

      // Throttle data updates to ~30fps to save performance
      const shouldUpdateData = time - lastFrameTime > 33;
      if (shouldUpdateData) {
          lastFrameTime = time;
      }

      // Clear Canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw Background Tank
      ctx.fillStyle = '#e0f2fe'; // Light blue water
      ctx.fillRect(0, BASE_WATER_LEVEL_Y, canvas.width, canvas.height - BASE_WATER_LEVEL_Y);
      
      // Draw Water Surface Line
      ctx.beginPath();
      ctx.moveTo(0, BASE_WATER_LEVEL_Y);
      ctx.lineTo(canvas.width, BASE_WATER_LEVEL_Y);
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 2;
      ctx.stroke();

      // --------------------------
      // State Machine Logic
      // --------------------------

      if (simState === SimState.IDLE) {
        simStartTimeRef.current = 0; 
        physicsState.current.ringY = 50;
        drawRing(ctx, canvas.width / 2, physicsState.current.ringY, params);
      
      } else if (simState === SimState.FALLING) {
        const dropDuration = Math.sqrt((2 * params.dropHeight) / 980) * 1000; // ms
        const progress = Math.min(phaseDeltaTime / dropDuration, 1);
        
        const currentY = 50 + (BASE_WATER_LEVEL_Y - 50) * (progress * progress);
        physicsState.current.ringY = currentY;

        drawRing(ctx, canvas.width / 2, currentY, params);
        
        if (shouldUpdateData) onUpdateHeight(0, totalElapsedTime);

        if (progress >= 1) {
            physicsState.current.ringY = BASE_WATER_LEVEL_Y;
            calculatePhysics();
            
            // Transition
            setSimState(SimState.IMPACT);
            phaseStartTimeRef.current = time; // Reset phase timer
        }

      } else if (simState === SimState.IMPACT) {
        const duration = 200; // ms
        
        drawRing(ctx, canvas.width / 2, BASE_WATER_LEVEL_Y + 10, params);
        
        // Splash animation
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.beginPath();
        const closure = Math.max(0, 1 - phaseDeltaTime/duration);
        ctx.ellipse(canvas.width/2, BASE_WATER_LEVEL_Y, params.outerRadius * SCALE + 10, 10 * closure, 0, 0, Math.PI * 2);
        ctx.fill();

        if (shouldUpdateData) onUpdateHeight(0, totalElapsedTime);

        if (phaseDeltaTime > duration) {
            setSimState(SimState.JET_RISING);
            phaseStartTimeRef.current = time;
        }

      } else if (simState === SimState.JET_RISING) {
        const riseTime = 1000; // ms
        // Safety check
        if (physicsState.current.waterHeight === 0) calculatePhysics();
        
        const maxH = physicsState.current.waterHeight;
        
        const p = Math.min(phaseDeltaTime / riseTime, 1);
        const ease = 1 - Math.pow(1 - p, 3); // Ease out cubic
        const currentH = maxH * ease;
        
        physicsState.current.currentJetHeight = currentH;

        drawJet(ctx, canvas.width/2, BASE_WATER_LEVEL_Y, currentH, params.innerRadius * SCALE);
        drawRing(ctx, canvas.width / 2, BASE_WATER_LEVEL_Y + 10 + phaseDeltaTime * 0.05, params);

        if (shouldUpdateData) onUpdateHeight(currentH, totalElapsedTime);

        if (p >= 1) {
            setSimState(SimState.JET_FALLING);
            phaseStartTimeRef.current = time;
        }

      } else if (simState === SimState.JET_FALLING) {
        const fallTime = 1000;
        const maxH = physicsState.current.waterHeight;

        const p = Math.min(phaseDeltaTime / fallTime, 1);
        const currentH = maxH * (1 - p*p); // Ease in quad

        physicsState.current.currentJetHeight = currentH;

        drawJet(ctx, canvas.width/2, BASE_WATER_LEVEL_Y, currentH, params.innerRadius * SCALE);
        drawRing(ctx, canvas.width / 2, BASE_WATER_LEVEL_Y + 60 + phaseDeltaTime * 0.05, params);

        if (shouldUpdateData) onUpdateHeight(currentH, totalElapsedTime);
        
        if (p >= 1) {
            setSimState(SimState.FINISHED);
            onUpdateHeight(0, totalElapsedTime + 50);
        }

      } else if (simState === SimState.FINISHED) {
          drawRing(ctx, canvas.width / 2, BASE_WATER_LEVEL_Y + 120, params);
      }

      requestRef.current = requestAnimationFrame(render);
    };

    requestRef.current = requestAnimationFrame(render);
    return () => {
        if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [simState, params, setSimState, onUpdateHeight]); // Dependencies

  const drawRing = (ctx: CanvasRenderingContext2D, x: number, y: number, p: SimulationParams) => {
    const rIn = p.innerRadius * SCALE;
    const rOut = p.outerRadius * SCALE;
    const height = 8; 

    ctx.fillStyle = '#94a3b8'; 
    ctx.strokeStyle = '#475569';
    
    ctx.fillRect(x - rOut, y, rOut - rIn, height);
    ctx.strokeRect(x - rOut, y, rOut - rIn, height);
    
    ctx.fillRect(x + rIn, y, rOut - rIn, height);
    ctx.strokeRect(x + rIn, y, rOut - rIn, height);
  };

  const drawJet = (ctx: CanvasRenderingContext2D, x: number, y: number, heightCm: number, radiusPx: number) => {
      if (heightCm <= 0) return;
      const hPx = heightCm * SCALE;
      
      const grad = ctx.createLinearGradient(x, y, x, y - hPx);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
      grad.addColorStop(0.5, 'rgba(14, 165, 233, 0.8)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0.2)');

      ctx.fillStyle = grad;
      
      ctx.beginPath();
      ctx.moveTo(x - radiusPx, y);
      ctx.lineTo(x - radiusPx * 0.6, y - hPx);
      ctx.quadraticCurveTo(x, y - hPx - radiusPx, x + radiusPx * 0.6, y - hPx);
      ctx.lineTo(x + radiusPx, y);
      ctx.closePath();
      ctx.fill();

      // Droplets
      ctx.fillStyle = '#bae6fd';
      if (heightCm > 5) {
          const numDrops = Math.floor(heightCm / 5);
          for(let i=0; i<numDrops; i++) {
              const dx = Math.sin(y * i * 0.5) * radiusPx * 2.5; 
              const dy = y - hPx - Math.abs(Math.cos(y * i)) * 30;
              ctx.beginPath();
              ctx.arc(x + dx, dy, 2, 0, Math.PI*2);
              ctx.fill();
          }
      }
  }

  return (
    <div className="relative w-full h-full bg-slate-50 rounded-xl overflow-hidden border border-slate-200 shadow-inner">
      <canvas
        ref={canvasRef}
        width={600}
        height={400}
        className="w-full h-full object-contain block"
      />
      <div className="absolute top-4 left-4 bg-white/80 backdrop-blur p-2 rounded text-xs text-slate-600 pointer-events-none border border-slate-100 shadow-sm">
        <div>Status: {simState}</div>
        <div className="font-mono font-semibold text-blue-600">
            Jet Height: {(physicsState.current.currentJetHeight || 0).toFixed(1)} cm
        </div>
        <div className="text-[10px] text-slate-400 mt-1">
            Drop H: {params.dropHeight}cm | Mass: {params.mass}g
        </div>
      </div>
    </div>
  );
});
