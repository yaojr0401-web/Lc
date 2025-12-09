
import React, { useState } from 'react';
import { Scene } from './components/Scene';
import { Overlay } from './components/Overlay';
import { SceneConfig } from './types';

function App() {
  const [config, setConfig] = useState<SceneConfig>({
    rotationSpeed: 0.2,
    bloomIntensity: 2.5,
    lightIntensity: 1.5,
    goldColor: '#D4AF37', // Arix Signature Gold
    emeraldColor: '#00401A', // Deep Rich Emerald
    ribbonColor: '#8A0303', // Velvet Red
    isExploded: false
  });

  return (
    <div className="relative w-full h-[100dvh] overflow-hidden bg-black selection:bg-arix-gold selection:text-black touch-none">
      <Scene config={config} />
      <Overlay config={config} setConfig={setConfig} />
      
      {/* Decorative corners - hidden on very small screens to save space */}
      <div className="hidden md:block fixed top-0 left-0 w-8 h-8 border-l-2 border-t-2 border-arix-gold pointer-events-none m-4 opacity-50" />
      <div className="hidden md:block fixed top-0 right-0 w-8 h-8 border-r-2 border-t-2 border-arix-gold pointer-events-none m-4 opacity-50" />
      <div className="hidden md:block fixed bottom-0 left-0 w-8 h-8 border-l-2 border-b-2 border-arix-gold pointer-events-none m-4 opacity-50" />
      <div className="hidden md:block fixed bottom-0 right-0 w-8 h-8 border-r-2 border-b-2 border-arix-gold pointer-events-none m-4 opacity-50" />
    </div>
  );
}

export default App;
