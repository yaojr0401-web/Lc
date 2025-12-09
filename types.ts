
export interface SceneConfig {
  rotationSpeed: number;
  bloomIntensity: number;
  lightIntensity: number;
  goldColor: string;
  emeraldColor: string;
  ribbonColor: string;
  isExploded: boolean;
}

export enum InteractionState {
  IDLE = 'IDLE',
  ROTATING = 'ROTATING',
  ZOOMED = 'ZOOMED'
}
