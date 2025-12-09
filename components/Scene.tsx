
import React, { useRef, useMemo, useLayoutEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { 
  OrbitControls, 
  PerspectiveCamera, 
  Environment, 
  MeshReflectorMaterial
} from '@react-three/drei';
import { EffectComposer, Bloom, Vignette, Noise } from '@react-three/postprocessing';
import * as THREE from 'three';
import { LuxuryTree } from './LuxuryTree';
import { GoldOrnaments } from './GoldOrnaments';
import { Ribbon } from './Ribbon';
import { Snow } from './Snow';
import { BigBow } from './BigBow';
import { CuteRabbits } from './CuteRabbits';
import { SceneConfig } from '../types';

interface SceneProps {
  config: SceneConfig;
}

const RotatingGroup: React.FC<{ speed: number; children: React.ReactNode }> = ({ speed, children }) => {
  const ref = useRef<THREE.Group>(null);
  useFrame((state, delta) => {
    if (ref.current) {
      ref.current.rotation.y += delta * speed;
    }
  });
  return <group ref={ref}>{children}</group>;
};

const Floor = () => {
    return (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -6, 0]}>
            <planeGeometry args={[100, 100]} />
            <MeshReflectorMaterial
                blur={[300, 100]}
                resolution={1024}
                mixBlur={1}
                mixStrength={50}
                roughness={0.8}
                depthScale={1.2}
                minDepthThreshold={0.4}
                maxDepthThreshold={1.4}
                color="#021005"
                metalness={0.6}
                mirror={0} 
            />
        </mesh>
    )
}

const StarTopper: React.FC<{ isExploded: boolean; color: string }> = ({ isExploded, color }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const progressRef = useRef(isExploded ? 0 : 1);

  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    const points = 5;
    const outerRadius = 1.2;
    const innerRadius = 0.5;
    
    for (let i = 0; i < points * 2; i++) {
      const angle = (i * Math.PI) / points - Math.PI / 2;
      const r = i % 2 === 0 ? outerRadius : innerRadius;
      if (i === 0) shape.moveTo(Math.cos(angle) * r, Math.sin(angle) * r);
      else shape.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
    }
    shape.closePath();

    const extrudeSettings = {
      steps: 1,
      depth: 0.3,
      bevelEnabled: true,
      bevelThickness: 0.15,
      bevelSize: 0.1,
      bevelSegments: 4
    };
    
    const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    geo.center();
    return geo;
  }, []);

  useFrame((state, delta) => {
    const target = isExploded ? 0 : 1;
    progressRef.current = THREE.MathUtils.lerp(progressRef.current, target, delta * 2.0);
    const t = progressRef.current;

    if (meshRef.current) {
        // Float away when exploded
        const time = state.clock.elapsedTime;
        const baseY = 7.8;
        
        // Position
        meshRef.current.position.y = THREE.MathUtils.lerp(baseY + 5.0 + Math.sin(time)*0.5, baseY, t);
        meshRef.current.position.x = THREE.MathUtils.lerp(Math.sin(time)*2, 0, t);
        
        // Rotate
        meshRef.current.rotation.y += delta * (0.5 + (1-t) * 1.0);
        meshRef.current.rotation.z = THREE.MathUtils.lerp(Math.sin(time)*0.5, 0, t);
        
        // Pulse Scale
        const pulse = 1 + Math.sin(time * 2) * 0.05;
        meshRef.current.scale.setScalar(pulse);
    }
  });

  return (
    <mesh ref={meshRef} geometry={geometry} castShadow>
        <meshStandardMaterial 
            color={color}
            emissive={color}
            emissiveIntensity={2.0}
            roughness={0.2}
            metalness={1.0}
        />
    </mesh>
  );
};

// Auto-adjusts camera for mobile portrait mode
const ResponsiveCameraControls = () => {
    const { camera, size } = useThree();
    
    useLayoutEffect(() => {
        const isPortrait = size.width < size.height;
        // Move camera back significantly in portrait mode to fit the whole tree vertically
        const targetZ = isPortrait ? 28 : 18; 
        const targetY = isPortrait ? 1 : 2; 

        camera.position.set(0, targetY, targetZ);
        camera.updateProjectionMatrix();
    }, [size, camera]);

    return null;
}

export const Scene: React.FC<SceneProps> = ({ config }) => {
  return (
    <Canvas shadows dpr={[1, 2]}>
      <PerspectiveCamera makeDefault fov={45} />
      <ResponsiveCameraControls />
      
      {/* Lighting - Cinematic Dark Mood */}
      <ambientLight intensity={0.2} color="#001005" />
      <spotLight 
        position={[10, 20, 10]} 
        angle={0.3} 
        penumbra={1} 
        intensity={config.lightIntensity * 2} 
        castShadow 
        shadow-bias={-0.0001}
        color="#fffaed"
      />
      <pointLight position={[-10, 5, -10]} intensity={1} color={config.emeraldColor} />
      
      {/* Environment Reflections */}
      <Environment preset="night" />

      {/* Main Content Group */}
      <RotatingGroup speed={config.isExploded ? 0.05 : config.rotationSpeed}>
        <LuxuryTree primaryColor={config.emeraldColor} isExploded={config.isExploded} />
        <GoldOrnaments color={config.goldColor} isExploded={config.isExploded} />
        <Ribbon color={config.ribbonColor} isExploded={config.isExploded} />
        <StarTopper isExploded={config.isExploded} color={config.goldColor} />
        <BigBow color={config.ribbonColor} isExploded={config.isExploded} />
        <CuteRabbits isExploded={config.isExploded} />
      </RotatingGroup>

      <Snow />
      <Floor />

      {/* Post Processing */}
      <EffectComposer disableNormalPass>
        <Bloom 
            luminanceThreshold={0.8} 
            mipmapBlur 
            intensity={config.bloomIntensity} 
            radius={0.6}
        />
        <Noise opacity={0.02} />
        <Vignette eskil={false} offset={0.1} darkness={1.1} />
      </EffectComposer>
      
      <OrbitControls 
        enablePan={false} 
        minPolarAngle={Math.PI / 4} 
        maxPolarAngle={Math.PI / 2}
        minDistance={10}
        maxDistance={40}
      />
    </Canvas>
  );
};
