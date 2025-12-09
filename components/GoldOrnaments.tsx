
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

interface GoldOrnamentsProps {
  color: string;
  isExploded: boolean;
}

const tempObject = new THREE.Object3D();
const tempPos = new THREE.Vector3();
const tempQuat = new THREE.Quaternion();

// Data structure for an ornament instance
interface OrnamentData {
  treePos: THREE.Vector3;
  scatterPos: THREE.Vector3;
  rotation: THREE.Euler;
  scale: number;
  phaseOffset: number;
}

export const GoldOrnaments: React.FC<GoldOrnamentsProps> = ({ color, isExploded }) => {
  const sphereRef = useRef<THREE.InstancedMesh>(null);
  const boxRef = useRef<THREE.InstancedMesh>(null);

  // Reverted to 150 for balanced density
  const sphereCount = 150;
  const boxCount = 40;

  // --- GENERATE DATA FOR SPHERES (Ornaments) ---
  const spheresData = useMemo(() => {
    const d: OrnamentData[] = [];
    const height = 11;
    const baseRadius = 5.0;
    // Golden angle for perfect spiral distribution
    const phi = Math.PI * (3 - Math.sqrt(5)); 

    for (let i = 0; i < sphereCount; i++) {
      // 1. Tree Position (Spiral)
      const y = -5.0 + (i / sphereCount) * height; // Bottom to top
      const radius = ((height - (y + 5.0)) / height) * baseRadius; 
      
      // Adjust theta multiplier for density packing
      const theta = phi * i * 20; 
      
      const x = radius * Math.cos(theta);
      const z = radius * Math.sin(theta);
      
      // Push out slightly from the "foliage" surface
      const offset = 1.05; 
      const treePos = new THREE.Vector3(x * offset, y, z * offset);
      
      // 2. Scatter Position (Random Sphere)
      const u = Math.random();
      const v = Math.random();
      const thetaS = 2 * Math.PI * u;
      const phiS = Math.acos(2 * v - 1);
      const rS = 20 + Math.random() * 15;
      
      const scatterPos = new THREE.Vector3(
        rS * Math.sin(phiS) * Math.cos(thetaS),
        rS * Math.sin(phiS) * Math.sin(thetaS),
        rS * Math.cos(phiS)
      );

      d.push({ 
        treePos, 
        scatterPos, 
        rotation: new THREE.Euler(Math.random()*Math.PI, Math.random()*Math.PI, 0),
        scale: 0.25 + Math.random() * 0.35, // Slightly varied size
        phaseOffset: Math.random() * 10
      });
    }
    return d;
  }, [sphereCount]);

  // --- GENERATE DATA FOR BOXES (Heavy Gifts) ---
  const boxesData = useMemo(() => {
    const d: OrnamentData[] = [];
    
    for (let i = 0; i < boxCount; i++) {
      // 1. Tree Position (Clustered at bottom)
      const angle = (i / boxCount) * Math.PI * 2;
      // Jitter radius to look piled up
      const r = 3.5 + Math.random() * 2.5; 
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      const y = -5.5 - Math.random() * 1.0; // Under the tree

      const treePos = new THREE.Vector3(x, y, z);
      
      // 2. Scatter Position (Further out)
      const rS = 30 + Math.random() * 10;
      const thetaS = Math.random() * Math.PI * 2;
      const phiS = Math.random() * Math.PI;
      
      const scatterPos = new THREE.Vector3(
         rS * Math.sin(phiS) * Math.cos(thetaS),
         rS * Math.sin(phiS) * Math.sin(thetaS),
         rS * Math.cos(phiS)
      );

      d.push({
        treePos,
        scatterPos,
        rotation: new THREE.Euler(0, Math.random() * Math.PI, 0),
        scale: 0.6 + Math.random() * 0.4,
        phaseOffset: Math.random() * 10
      });
    }
    return d;
  }, [boxCount]);

  // Animation Progress Ref
  const progressRef = useRef(isExploded ? 0 : 1);

  useFrame((state, delta) => {
    // Determine Target
    const target = isExploded ? 0 : 1;
    
    // Smooth Lerp
    progressRef.current = THREE.MathUtils.lerp(progressRef.current, target, delta * 2.0);
    const t = progressRef.current;
    const time = state.clock.elapsedTime;

    // --- UPDATE SPHERES (Lightweight) ---
    if (sphereRef.current) {
        spheresData.forEach((item, i) => {
            // Cubic easing for position
            // Light objects float easily, so linear-ish is fine, maybe slight ease out
            tempPos.lerpVectors(item.scatterPos, item.treePos, t);
            
            // Floating effect
            const floatY = Math.sin(time * 1.5 + item.phaseOffset) * 0.2;
            if (t < 0.9) tempPos.y += floatY; // Only float when not fully secured on tree

            tempObject.position.copy(tempPos);
            
            // Rotation: Spin when scattered, stable when tree
            tempObject.rotation.set(
                item.rotation.x + (1-t) * time * 0.5,
                item.rotation.y + (1-t) * time * 0.5,
                item.rotation.z
            );
            
            // Scale: Pop in effect
            tempObject.scale.setScalar(item.scale * (0.8 + 0.2 * t));
            
            tempObject.updateMatrix();
            sphereRef.current!.setMatrixAt(i, tempObject.matrix);
        });
        sphereRef.current.instanceMatrix.needsUpdate = true;
    }

    // --- UPDATE BOXES (Heavy) ---
    if (boxRef.current) {
        boxesData.forEach((item, i) => {
            // Heavy objects lag behind slightly or move with more "weight" (slower lerp conceptually, but here we just use the same t with different offsets)
            
            // Position
            tempPos.lerpVectors(item.scatterPos, item.treePos, t);
            
            // Heavy floating (slower, less amplitude)
            if (t < 0.9) {
                tempPos.y += Math.sin(time * 0.5 + item.phaseOffset) * 0.1; 
                // Slow rotation tumble
                tempObject.rotation.set(
                    item.rotation.x + (1-t) * time * 0.2, 
                    item.rotation.y + (1-t) * time * 0.1, 
                    item.rotation.z
                );
            } else {
                 // Reset rotation for gifts on ground
                 tempObject.rotation.copy(item.rotation);
            }

            tempObject.position.copy(tempPos);
            tempObject.scale.setScalar(item.scale);
            
            tempObject.updateMatrix();
            boxRef.current!.setMatrixAt(i, tempObject.matrix);
        });
        boxRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* 1. Ornaments (Spheres) - High Polish Gold */}
      <instancedMesh ref={sphereRef} args={[undefined, undefined, sphereCount]} castShadow receiveShadow>
        <sphereGeometry args={[1, 32, 32]} />
        <meshStandardMaterial
          color={color}
          // Restore realistic metallic shading
          roughness={0.02} 
          metalness={1.0} 
          envMapIntensity={2.5} 
        />
      </instancedMesh>

      {/* 2. Gifts (Boxes) - Matte Gold or Contrasting Texture */}
      <instancedMesh ref={boxRef} args={[undefined, undefined, boxCount]} castShadow receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          color="#F4C430" // Saffron / Gold Light
          roughness={0.3}
          metalness={0.8}
          envMapIntensity={1.5}
        />
      </instancedMesh>
    </group>
  );
};
