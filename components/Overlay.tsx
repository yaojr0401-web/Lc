
import React from 'react';
import { SceneConfig } from '../types';
import { Snowflake } from 'lucide-react';

interface OverlayProps {
  config: SceneConfig;
  setConfig: React.Dispatch<React.SetStateAction<SceneConfig>>;
}

export const Overlay: React.FC<OverlayProps> = ({ config, setConfig }) => {
  
  const toggleExplode = () => {
    setConfig(prev => ({ ...prev, isExploded: !prev.isExploded }));
  };

  return (
    <div className="absolute top-0 left-0 w-full h-full pointer-events-none flex flex-col justify-between p-6 md:p-8 z-10">
      
      {/* Header - Calligraphic Merry Christmas */}
      <header className="flex flex-col items-center justify-center mt-4 md:mt-6 transition-opacity duration-1000" style={{ opacity: config.isExploded ? 0.3 : 1 }}>
        <h1 className="font-script text-5xl md:text-8xl lg:text-9xl text-transparent bg-clip-text bg-gradient-to-r from-arix-goldLight via-arix-gold to-arix-goldLight drop-shadow-lg text-center p-2 md:p-4 leading-tight">
            Merry Christmas
        </h1>
      </header>

      {/* Greeting Message - Hidden on Mobile to reduce clutter */}
      <div 
        className="absolute top-1/2 left-8 md:left-16 -translate-y-1/2 text-left max-w-[280px] md:max-w-sm transition-opacity duration-1000 hidden md:block"
        style={{ opacity: config.isExploded ? 0.2 : 1 }}
      >
        <h3 className="font-serif text-arix-gold text-xs tracking-[0.3em] uppercase mb-4 opacity-80">
            Season's Greetings
        </h3>
        <p className="font-serif text-arix-gold/90 italic text-xl leading-relaxed border-l-[2px] border-arix-gold/40 pl-6">
            "May the magic of the season fill your heart with timeless joy and golden memories."
        </p>
      </div>

      {/* Spacer */}
      <div className="flex-grow"></div>

      {/* Controls Footer */}
      <footer className="pointer-events-auto w-full max-w-4xl mx-auto flex flex-col items-center gap-6 md:gap-8 pb-8 md:pb-12">
        
        {/* Morph Button */}
        <button 
            onClick={toggleExplode}
            className={`
                group relative px-6 py-3 md:px-8 md:py-4 flex items-center justify-center gap-3
                border border-arix-gold/40 rounded-sm transition-all duration-700
                ${config.isExploded ? 'bg-arix-gold/20 scale-105' : 'bg-black/40 hover:bg-arix-gold/10'}
                backdrop-blur-sm active:scale-95 touch-manipulation
            `}
        >
            <Snowflake 
                size={20} 
                className={`text-arix-gold transition-transform duration-1000 ${config.isExploded ? 'rotate-180' : ''}`} 
            />
            <span className="font-serif text-xs tracking-[0.2em] uppercase text-arix-gold whitespace-nowrap">
                {config.isExploded ? 'Restore Shape' : 'Unleash Magic'}
            </span>
            
            {/* Glow effect */}
            <div className={`absolute inset-0 bg-arix-gold/10 blur-xl transition-opacity duration-500 ${config.isExploded ? 'opacity-100' : 'opacity-0'}`} />
        </button>

        <div className="text-center">
            <p className="text-arix-gold/40 text-[9px] md:text-[10px] tracking-[0.4em] font-serif uppercase">
                Limited Edition Experience • 2025
            </p>
        </div>

      </footer>
    </div>
  );
};
