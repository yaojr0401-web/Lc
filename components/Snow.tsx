
import React, { useRef, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

export const Snow = () => {
  const count = 2000;
  const mesh = useRef<THREE.Points>(null);
  
  const shaderArgs = useMemo(() => ({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color('#FFFFFF') }
    },
    vertexShader: `
      uniform float uTime;
      attribute float aSize;
      attribute float aSpeed;
      attribute vec3 aRandom;
      
      varying float vAlpha;
      
      void main() {
        vec3 pos = position;
        
        // Falling motion: continuous loop
        // We use a large modulo range to keep them falling for a long time before resetting
        float fallSpeed = aSpeed * 1.5;
        float yOffset = mod(uTime * fallSpeed, 40.0);
        pos.y = 20.0 - yOffset;
        
        // Wrap around X/Z slightly to keep volume full if camera moves, 
        // though strictly the y-wrap is most important.
        
        // Swaying motion (wind)
        pos.x += sin(uTime * 0.5 + aRandom.x * 10.0) * 0.5;
        pos.z += cos(uTime * 0.3 + aRandom.z * 10.0) * 0.5;
        
        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        
        // Size attenuation
        gl_PointSize = aSize * (200.0 / -mvPosition.z);
        gl_Position = projectionMatrix * mvPosition;
        
        // Soft edges fade
        float dist = length(pos.xz);
        // Fade out if too far from center horizontally
        vAlpha = 1.0 - smoothstep(15.0, 25.0, dist);
        // Fade in at top and out at bottom
        float yAlpha = smoothstep(-15.0, -10.0, pos.y) * smoothstep(20.0, 15.0, pos.y);
        vAlpha *= yAlpha;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      varying float vAlpha;
      
      void main() {
        // Circle shape
        vec2 center = gl_PointCoord - 0.5;
        float dist = length(center);
        if (dist > 0.5) discard;
        
        // Soft diffuse look
        float alpha = (1.0 - dist * 2.0) * vAlpha * 0.6;
        gl_FragColor = vec4(uColor, alpha);
      }
    `
  }), []);

  const { positions, sizes, speeds, randoms } = useMemo(() => {
    const p = new Float32Array(count * 3);
    const s = new Float32Array(count);
    const sp = new Float32Array(count);
    const r = new Float32Array(count * 3);
    
    for(let i=0; i<count; i++) {
        // Wide distribution
        p[i*3] = (Math.random() - 0.5) * 40; // x
        p[i*3+1] = (Math.random() - 0.5) * 40; // y (initial random offset)
        p[i*3+2] = (Math.random() - 0.5) * 40; // z
        
        s[i] = Math.random() * 0.8 + 0.4; // size
        sp[i] = Math.random() * 1.0 + 0.5; // speed multiplier
        
        r[i*3] = Math.random();
        r[i*3+1] = Math.random();
        r[i*3+2] = Math.random();
    }
    return { positions: p, sizes: s, speeds: sp, randoms: r };
  }, []);

  useFrame((state) => {
    if (mesh.current && mesh.current.material) {
        (mesh.current.material as THREE.ShaderMaterial).uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  return (
    <points ref={mesh}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
        <bufferAttribute attach="attributes-aSize" count={count} array={sizes} itemSize={1} />
        <bufferAttribute attach="attributes-aSpeed" count={count} array={speeds} itemSize={1} />
        <bufferAttribute attach="attributes-aRandom" count={count} array={randoms} itemSize={3} />
      </bufferGeometry>
      <shaderMaterial 
        args={[shaderArgs]} 
        transparent 
        depthWrite={false} 
        blending={THREE.NormalBlending}
      />
    </points>
  )
}
