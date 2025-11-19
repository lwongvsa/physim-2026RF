export interface SimulationParams {
  dropHeight: number; // cm
  innerRadius: number; // cm
  outerRadius: number; // cm
  mass: number; // g
}

export interface SimulationDataPoint {
  time: number; // ms
  height: number; // cm
}

export interface ExperimentResult {
  id: number;
  timestamp: string;
  params: SimulationParams;
  maxHeight: number;
  duration: number;
}

export enum SimState {
  IDLE = 'IDLE',
  FALLING = 'FALLING',
  IMPACT = 'IMPACT',
  JET_RISING = 'JET_RISING',
  JET_FALLING = 'JET_FALLING',
  FINISHED = 'FINISHED'
}

export interface PhysicsExplanation {
  markdown: string;
}
