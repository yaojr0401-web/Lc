
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

interface LuxuryTreeProps {
  primaryColor: string;
  isExploded: boolean;
}

// Custom Shader for the Foliage Particles
const ParticleShader = {
  vertexShader: `
    uniform float uTime;
    uniform float uProgress; // 0.0 (Scattered) -> 1.0 (Tree)
    
    attribute vec3 aTreePos;
    attribute vec3 aScatterPos;
    attribute float aRandom;
    attribute float aSize;
    
    varying float vAlpha;
    varying vec3 vColor;
    varying float vRandom;
    varying float vHeight;

    // Easing function for smooth transition
    float cubicInOut(float t) {
      return t < 0.5
        ? 4.0 * t * t * t
        : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0;
    }

    void main() {
      vRandom = aRandom;
      
      // Smooth interpolation between states
      float t = cubicInOut(uProgress);
      
      // Mix positions
      vec3 pos = mix(aScatterPos, aTreePos, t);
      vHeight = pos.y; // Pass height for gradient coloring
      
      // Add "Breathing" / Turbulence
      // When scattered (t=0), more float. When tree (t=1), subtle shimmer.
      float floatIntensity = mix(1.5, 0.05, t);
      float floatSpeed = mix(0.5, 2.0, t);
      
      pos.x += sin(uTime * floatSpeed + aRandom * 100.0) * 0.1 * floatIntensity;
      pos.y += cos(uTime * floatSpeed * 0.8 + aRandom * 50.0) * 0.1 * floatIntensity;
      pos.z += sin(uTime * floatSpeed * 0.5 + aRandom * 25.0) * 0.1 * floatIntensity;

      vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
      
      // Size attenuation
      // Increased base size multiplier for fuller look
      gl_PointSize = aSize * (500.0 / -mvPosition.z);
      gl_Position = projectionMatrix * mvPosition;
    }
  `,
  fragmentShader: `
    uniform vec3 uColor;
    uniform vec3 uGoldColor;
    varying float vRandom;
    varying float vHeight;
    
    void main() {
      // Create soft circular particle
      vec2 center = gl_PointCoord - 0.5;
      float dist = length(center);
      if (dist > 0.5) discard;
      
      // Soft edge
      float alpha = 1.0 - smoothstep(0.3, 0.5, dist);
      
      // Color variation: 
      // Base is Deep Emerald (uColor)
      // Mix in a bit of Gold (uGoldColor) at the tips (based on vRandom or height)
      
      // Gradient from bottom (darker) to top (lighter)
      float heightFactor = smoothstep(-6.0, 8.0, vHeight);
      vec3 col = mix(uColor * 0.8, uColor * 1.5, heightFactor);
      
      // Gold highlights (Glitter)
      // If vRandom is high, it's a gold tip
      float goldMix = smoothstep(0.85, 1.0, vRandom);
      col = mix(col, uGoldColor, goldMix * 0.8);

      // Add a hot center for "light" effect only on the gold ones
      if (goldMix > 0.5) {
         col += vec3(0.3) * (1.0 - dist * 2.0);
      }

      gl_FragColor = vec4(col, alpha * 0.9);
    }
  `
};

export const LuxuryTree: React.FC<LuxuryTreeProps> = ({ primaryColor, isExploded }) => {
  const pointsRef = useRef<THREE.Points>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  
  // Reverted to 100k for balanced density
  const count = 100000; 
  
  const { positions, treePositions, scatterPositions, randoms, sizes } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const treePos = new Float32Array(count * 3);
    const scatterPos = new Float32Array(count * 3);
    const rnd = new Float32Array(count);
    const sz = new Float32Array(count);
    
    for (let i = 0; i < count; i++) {
      // --- TREE STATE (Conical Volume) ---
      // We want a solid cone. 
      // Bias height towards bottom for volume (0 to 1)
      const hBias = 1 - Math.pow(Math.random(), 1.5); // More density at bottom
      const y = (hBias * 13) - 6; // Range: -6 to 7
      
      // Cone Radius at height y
      const maxR = 5.5 * (1 - hBias);
      
      // Volumetric filling: uniform distribution within circle cross-section
      // r = R * sqrt(random) ensures uniform area coverage
      const r = maxR * Math.sqrt(Math.random());
      const theta = Math.random() * Math.PI * 2;
      
      // Add some noise to the surface to make it look organic/fluffy
      const noise = (Math.random() - 0.5) * 0.5;
      
      treePos[i * 3] = (r + noise) * Math.cos(theta);
      treePos[i * 3 + 1] = y + noise;
      treePos[i * 3 + 2] = (r + noise) * Math.sin(theta);

      // --- SCATTER STATE (Spherical Cloud) ---
      // Random point in sphere radius 15-35
      const u = Math.random();
      const v = Math.random();
      const thetaS = 2 * Math.PI * u;
      const phiS = Math.acos(2 * v - 1);
      const rS = 15 + Math.random() * 20; 
      
      scatterPos[i * 3] = rS * Math.sin(phiS) * Math.cos(thetaS);
      scatterPos[i * 3 + 1] = rS * Math.sin(phiS) * Math.sin(thetaS);
      scatterPos[i * 3 + 2] = rS * Math.cos(phiS);

      // --- ATTRIBUTES ---
      rnd[i] = Math.random();
      // Variation in particle size: some small (needles), some large (tufts)
      // Increased base size slightly for density
      sz[i] = Math.random() * 0.8 + 0.4;
      
      // Init pos at tree pos
      pos[i * 3] = treePos[i * 3];
      pos[i * 3 + 1] = treePos[i * 3 + 1];
      pos[i * 3 + 2] = treePos[i * 3 + 2];
    }
    
    return {
      positions: pos,
      treePositions: treePos,
      scatterPositions: scatterPos,
      randoms: rnd,
      sizes: sz
    };
  }, [count]);

  // Animation Loop
  const progressRef = useRef(isExploded ? 0 : 1);

  useFrame((state, delta) => {
    if (materialRef.current) {
      // Smoothly interpolate progress
      const target = isExploded ? 0 : 1;
      progressRef.current = THREE.MathUtils.lerp(progressRef.current, target, delta * 1.5);
      
      materialRef.current.uniforms.uProgress.value = progressRef.current;
      materialRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
        <bufferAttribute attach="attributes-aTreePos" count={count} array={treePositions} itemSize={3} />
        <bufferAttribute attach="attributes-aScatterPos" count={count} array={scatterPositions} itemSize={3} />
        <bufferAttribute attach="attributes-aRandom" count={count} array={randoms} itemSize={1} />
        <bufferAttribute attach="attributes-aSize" count={count} array={sizes} itemSize={1} />
      </bufferGeometry>
      <shaderMaterial
        ref={materialRef}
        vertexShader={ParticleShader.vertexShader}
        fragmentShader={ParticleShader.fragmentShader}
        uniforms={{
          uTime: { value: 0 },
          uProgress: { value: 1 },
          uColor: { value: new THREE.Color(primaryColor) },
          uGoldColor: { value: new THREE.Color('#D4AF37') }
        }}
        transparent
        depthWrite={false}
        // Switched to NormalBlending to allow deep colors to show up 
        // instead of washing out to white
        blending={THREE.NormalBlending} 
      />
    </points>
  );
};
