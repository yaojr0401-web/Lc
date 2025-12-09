import React, { useRef, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';

interface CuteRabbitsProps {
  isExploded: boolean;
}

// Voxel Rabbit Component
const VoxelRabbit: React.FC<{
  position: [number, number, number];
  rotation: [number, number, number];
  color: string;
  isExploded: boolean;
  delay: number;
  scale: number;
}> = ({ position, rotation, color, isExploded, delay, scale }) => {
  const groupRef = useRef<THREE.Group>(null);
  const progressRef = useRef(isExploded ? 0 : 1);
  
  // Voxel Settings
  const mat = useMemo(() => new THREE.MeshStandardMaterial({
    color: color,
    roughness: 0.3,
    metalness: 0.1,
  }), [color]);

  const earMat = useMemo(() => new THREE.MeshStandardMaterial({
    color: color,
    roughness: 0.3,
    metalness: 0.1,
  }), [color]);
  
  const eyeMat = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#111111',
    roughness: 0.1,
  }), []);

  const noseMat = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#ffaaaa',
    roughness: 0.5,
  }), []);

  // Santa Hat Materials
  const hatRedMat = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#D60000',
    roughness: 0.3,
    metalness: 0.1,
  }), []);

  const hatWhiteMat = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    roughness: 0.8, // Fluffier
    metalness: 0.0,
  }), []);

  useFrame((state, delta) => {
    // Animation Logic
    const target = isExploded ? 0 : 1;
    progressRef.current = THREE.MathUtils.lerp(progressRef.current, target, delta * 2.0);
    const t = progressRef.current;
    const time = state.clock.elapsedTime;

    if (groupRef.current) {
        // Base Transforms
        const [bx, by, bz] = position;
        const [rx, ry, rz] = rotation;

        // Exploded Float Logic
        const floatY = by + 8.0 + Math.sin(time * 0.8 + delay) * 2.0;
        const floatX = bx * 3.0; 
        const floatZ = bz * 2.0;

        groupRef.current.position.set(
            THREE.MathUtils.lerp(floatX, bx, t),
            THREE.MathUtils.lerp(floatY, by, t),
            THREE.MathUtils.lerp(floatZ, bz, t)
        );

        // Rotation Logic
        const floatRotY = ry + time * 0.5;
        const floatRotZ = Math.sin(time + delay) * 0.2;
        
        groupRef.current.rotation.set(
            THREE.MathUtils.lerp(Math.sin(time)*0.2, rx, t),
            THREE.MathUtils.lerp(floatRotY, ry, t),
            THREE.MathUtils.lerp(floatRotZ, rz, t)
        );
        
        // Cute Bounce/Nudge when on ground
        if (t > 0.9) {
             // Subtle "breathing" or nudging
             groupRef.current.scale.setScalar(scale * (1 + Math.sin(time * 3 + delay) * 0.01));
        }
    }
  });

  return (
    <group ref={groupRef} scale={[scale, scale, scale]}>
        {/* Head */}
        <RoundedBox args={[0.7, 0.6, 0.6]} radius={0.05} smoothness={4} position={[0, 0.6, 0]} material={mat} castShadow />
        {/* Body */}
        <RoundedBox args={[0.5, 0.5, 0.5]} radius={0.05} smoothness={4} position={[0, 0.1, 0]} material={mat} castShadow />
        {/* Feet */}
        <RoundedBox args={[0.2, 0.15, 0.3]} radius={0.02} smoothness={2} position={[0.15, -0.15, 0.2]} material={mat} castShadow />
        <RoundedBox args={[0.2, 0.15, 0.3]} radius={0.02} smoothness={2} position={[-0.15, -0.15, 0.2]} material={mat} castShadow />
        {/* Eyes */}
        <RoundedBox args={[0.08, 0.08, 0.05]} radius={0.01} position={[0.18, 0.65, 0.3]} material={eyeMat} />
        <RoundedBox args={[0.08, 0.08, 0.05]} radius={0.01} position={[-0.18, 0.65, 0.3]} material={eyeMat} />
        {/* Nose */}
        <RoundedBox args={[0.08, 0.05, 0.05]} radius={0.01} position={[0, 0.55, 0.32]} material={noseMat} />

        {/* Santa Hat */}
        <group position={[0, 0.92, 0]} rotation={[-0.2, 0, 0]}>
            {/* White Trim */}
            <RoundedBox args={[0.8, 0.18, 0.7]} radius={0.05} position={[0, 0, 0]} material={hatWhiteMat} castShadow />
            {/* Red Stack 1 */}
            <RoundedBox args={[0.6, 0.2, 0.55]} radius={0.05} position={[0, 0.18, 0]} material={hatRedMat} castShadow />
            {/* Red Stack 2 */}
            <RoundedBox args={[0.45, 0.18, 0.45]} radius={0.04} position={[0, 0.36, -0.05]} material={hatRedMat} castShadow />
            {/* Drooping Tip */}
            <RoundedBox args={[0.3, 0.15, 0.3]} radius={0.03} position={[0, 0.5, -0.2]} rotation={[-0.4, 0, 0]} material={hatRedMat} castShadow />
            <RoundedBox args={[0.2, 0.15, 0.2]} radius={0.03} position={[0, 0.55, -0.35]} rotation={[-0.8, 0, 0]} material={hatRedMat} castShadow />
            {/* Pom Pom */}
            <RoundedBox args={[0.22, 0.22, 0.22]} radius={0.1} position={[0, 0.45, -0.55]} material={hatWhiteMat} castShadow />
        </group>

        {/* Lop Ears */}
        {/* Left Ear */}
        <group position={[0.35, 0.8, 0]}>
            <RoundedBox args={[0.15, 0.3, 0.2]} radius={0.02} position={[0.05, 0, 0]} material={earMat} />
            <RoundedBox args={[0.15, 0.3, 0.2]} radius={0.02} position={[0.1, -0.25, 0]} material={earMat} />
            <RoundedBox args={[0.15, 0.2, 0.2]} radius={0.02} position={[0.1, -0.45, 0.05]} material={earMat} />
        </group>
        {/* Right Ear */}
        <group position={[-0.35, 0.8, 0]}>
             <RoundedBox args={[0.15, 0.3, 0.2]} radius={0.02} position={[-0.05, 0, 0]} material={earMat} />
             <RoundedBox args={[0.15, 0.3, 0.2]} radius={0.02} position={[-0.1, -0.25, 0]} material={earMat} />
             <RoundedBox args={[0.15, 0.2, 0.2]} radius={0.02} position={[-0.1, -0.45, 0.05]} material={earMat} />
        </group>
        {/* Tail */}
        <RoundedBox args={[0.15, 0.15, 0.15]} radius={0.05} position={[0, 0.0, -0.25]} material={mat} />
    </group>
  );
};

const CuteGift: React.FC<{
    position: [number, number, number];
    isExploded: boolean;
}> = ({ position, isExploded }) => {
    const groupRef = useRef<THREE.Group>(null);
    const progressRef = useRef(isExploded ? 0 : 1);

    useFrame((state, delta) => {
        const target = isExploded ? 0 : 1;
        progressRef.current = THREE.MathUtils.lerp(progressRef.current, target, delta * 2.0);
        const t = progressRef.current;
        const time = state.clock.elapsedTime;
        
        if (groupRef.current) {
            const [bx, by, bz] = position;
            
            // Explode upwards and spin
            const floatY = by + 5.0 + Math.sin(time);
            
            groupRef.current.position.set(
                bx,
                THREE.MathUtils.lerp(floatY, by, t),
                bz
            );
            
            groupRef.current.rotation.y = THREE.MathUtils.lerp(time, 0, t);
            groupRef.current.rotation.x = THREE.MathUtils.lerp(time * 0.5, 0, t);
        }
    });

    const boxMat = new THREE.MeshStandardMaterial({ color: '#81D8D0', roughness: 0.2 }); // Tiffany Blue
    const ribbonMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.4 });

    return (
        <group ref={groupRef} scale={[1.2, 1.2, 1.2]}>
            <RoundedBox args={[1, 0.8, 1]} radius={0.05} material={boxMat} castShadow />
            {/* Ribbon Cross */}
            <mesh position={[0, 0, 0]} scale={[1.02, 1.02, 0.15]} material={ribbonMat} castShadow>
                <boxGeometry args={[1, 0.8, 1]} />
            </mesh>
            <mesh position={[0, 0, 0]} scale={[0.15, 1.02, 1.02]} material={ribbonMat} castShadow>
                <boxGeometry args={[1, 0.8, 1]} />
            </mesh>
            {/* Bow on Top */}
            <mesh position={[0, 0.45, 0]} rotation={[0,0,0]} material={ribbonMat}>
                <torusGeometry args={[0.2, 0.05, 16, 32]} />
            </mesh>
            <mesh position={[0, 0.45, 0]} rotation={[0,Math.PI/2,0]} material={ribbonMat}>
                <torusGeometry args={[0.2, 0.05, 16, 32]} />
            </mesh>
        </group>
    )
}

const AppleCake: React.FC<{
    position: [number, number, number];
    isExploded: boolean;
}> = ({ position, isExploded }) => {
    const groupRef = useRef<THREE.Group>(null);
    const progressRef = useRef(isExploded ? 0 : 1);

    useFrame((state, delta) => {
        const target = isExploded ? 0 : 1;
        progressRef.current = THREE.MathUtils.lerp(progressRef.current, target, delta * 2.0);
        const t = progressRef.current;
        const time = state.clock.elapsedTime;
        
        if (groupRef.current) {
            const [bx, by, bz] = position;
            // Float
            const floatY = by + 5.0 + Math.sin(time + 2.0);
            
            groupRef.current.position.set(
                bx,
                THREE.MathUtils.lerp(floatY, by, t),
                bz
            );
            
            groupRef.current.rotation.y = THREE.MathUtils.lerp(time, 0, t);
            groupRef.current.rotation.z = THREE.MathUtils.lerp(Math.sin(time) * 0.5, 0, t);
        }
    });

    return (
        <group ref={groupRef} scale={[1.0, 1.0, 1.0]}>
             {/* Plate */}
             <mesh position={[0, 0.05, 0]} receiveShadow>
                 <cylinderGeometry args={[0.6, 0.5, 0.05, 32]} />
                 <meshStandardMaterial color="#FFFFFF" roughness={0.1} />
             </mesh>
             {/* Cake Body */}
             <mesh position={[0, 0.4, 0]} castShadow>
                 <sphereGeometry args={[0.4, 32, 32]} />
                 <meshStandardMaterial color="#D90000" roughness={0.1} metalness={0.1} />
             </mesh>
             {/* Stem */}
             <mesh position={[0, 0.8, 0]}>
                 <cylinderGeometry args={[0.02, 0.02, 0.2]} />
                 <meshStandardMaterial color="#5C4033" />
             </mesh>
             {/* Leaf */}
             <mesh position={[0.1, 0.8, 0]} rotation={[0, 0, -0.5]}>
                 <sphereGeometry args={[0.1, 8, 8]} />
                 <meshStandardMaterial color="#4CAF50" />
             </mesh>
        </group>
    )
}

export const CuteRabbits: React.FC<CuteRabbitsProps> = ({ isExploded }) => {
  // Placement: 
  // Two rabbits side by side, Z=7.5 (Front of tree), X= +/- 0.6
  // Gift Box in front of them Z=8.8, X=0
  // Apple Cake to the right, X=1.6, Z=8.0
  
  const SCALE = 1.5;
  const Y_POS = -5.6; // Floor adjusted

  const rabbits = useMemo(() => [
      { 
          color: "#FFFFFF", 
          pos: [-0.65, Y_POS, 7.5], 
          rot: [0, -0.2, 0], // Tilt right (towards center)
          delay: 0 
      },
      { 
          color: "#FFB7C5", 
          pos: [0.65, Y_POS, 7.5], 
          rot: [0, 0.2, 0], // Tilt left (towards center)
          delay: 0.5 
      },
  ], []);

  return (
    <group>
      {rabbits.map((r, i) => (
          <VoxelRabbit 
            key={i}
            position={r.pos as [number, number, number]}
            rotation={r.rot as [number, number, number]}
            color={r.color}
            isExploded={isExploded}
            delay={r.delay}
            scale={SCALE}
          />
      ))}
      <CuteGift position={[0, Y_POS + 0.3, 8.8]} isExploded={isExploded} />
      <AppleCake position={[1.6, Y_POS - 0.2, 8.0]} isExploded={isExploded} />
    </group>
  );
};