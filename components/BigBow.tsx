
import React, { useRef, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

interface BigBowProps {
  color: string;
  isExploded: boolean;
}

export const BigBow: React.FC<BigBowProps> = ({ color, isExploded }) => {
  const groupRef = useRef<THREE.Group>(null);
  const partsRefs = useRef<THREE.Mesh[]>([]);
  
  // Animation State
  const progressRef = useRef(isExploded ? 0 : 1);

  // --- GEOMETRY GENERATION ---
  const { loopGeo, knotGeo, leftTailGeo, rightTailGeo } = useMemo(() => {
    // 1. Loops (Flattened Torus) - Thicker and wider for "Cute" look
    const loop = new THREE.TorusGeometry(1.2, 0.55, 24, 64); 
    // We will flatten z-scale in the mesh render to make it ribbon-like

    // 2. Knot (Flattened Sphere)
    const knot = new THREE.SphereGeometry(0.8, 32, 32);
    knot.scale(1, 0.7, 0.6);

    // 3. Tails (Curved Tube)
    // The user wants the tails to "Spread Out" significantly, not hang vertically.
    // We define a curve that moves aggressively outwards (X) while dropping.

    // Helper to create a mirrored path
    const createTailPath = (xMult: number) => {
        return new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 0, 0),
            // P1: Push out and forward immediately
            new THREE.Vector3(0.8 * xMult, -0.5, 0.6), 
            // P2: Wide swing
            new THREE.Vector3(2.2 * xMult, -2.0, 1.0), 
            // P3: Flare end well away from center
            new THREE.Vector3(3.5 * xMult, -3.5, 1.4)  
        ]);
    };

    const pathRight = createTailPath(1); // Positive X
    const rightTail = new THREE.TubeGeometry(pathRight, 32, 0.5, 16, false); 

    const pathLeft = createTailPath(-1); // Negative X (Mirrored)
    const leftTail = new THREE.TubeGeometry(pathLeft, 32, 0.5, 16, false);

    return { loopGeo: loop, knotGeo: knot, leftTailGeo: leftTail, rightTailGeo: rightTail };
  }, []);

  // --- MATERIAL ---
  const velvetMaterial = useMemo(() => new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color), // Deep Red
    roughness: 0.7,   // Fabric texture
    metalness: 0.1,
    sheen: 1.5,       // High sheen for velvet
    sheenRoughness: 0.5,
    sheenColor: new THREE.Color('#ffb3b3'), // Pinkish highlight
    clearcoat: 0.0,   
    side: THREE.DoubleSide
  }), [color]);

  useFrame((state, delta) => {
    // Animation Logic
    const target = isExploded ? 0 : 1;
    progressRef.current = THREE.MathUtils.lerp(progressRef.current, target, delta * 2.0);
    const t = progressRef.current;
    const time = state.clock.elapsedTime;

    if (groupRef.current) {
      // POSITIONING ON TREE SURFACE
      // Tree height range: ~ -6 to +7.
      // We place it at Y=5.0 (Upper shoulder area).
      // We push it out to Z=1.6 to sit on the surface (radius is small here).
      const anchorY = 5.0;
      const anchorZ = 1.6;

      groupRef.current.position.set(0, anchorY, anchorZ);
      
      // Tilt back slightly to match cone slope
      groupRef.current.rotation.x = -0.15;

      // Floating Effect
      if (t < 0.5) {
         groupRef.current.position.y += Math.sin(time) * 0.1;
         groupRef.current.position.z += Math.cos(time) * 0.1; // Float away from center
         groupRef.current.rotation.x = 0; // Straighten up when floating
      }
    }

    // Animate Parts Separation
    // Index mapping: 0=Knot, 1=LeftLoop, 2=RightLoop, 3=LeftTail, 4=RightTail
    partsRefs.current.forEach((part, i) => {
        if (!part) return;

        // Base Positions & Rotations (The "Assembled" State relative to group)
        const basePos = new THREE.Vector3();
        const baseRot = new THREE.Euler();
        const scatterPos = new THREE.Vector3();
        const baseScale = new THREE.Vector3(1, 1, 1);

        if (i === 0) { 
            // Knot
            basePos.set(0, 0, 0.5); 
            scatterPos.set(0, 2, 5);
        } else if (i === 1) { 
            // Left Loop
            basePos.set(-1.3, 0.4, 0); 
            baseRot.set(0, -0.3, 0.2); // Angled out
            baseScale.set(1, 1, 0.35); // Flatten
            scatterPos.set(-5, 4, 0);
        } else if (i === 2) { 
            // Right Loop
            basePos.set(1.3, 0.4, 0);
            baseRot.set(0, 0.3, -0.2); // Angled out
            baseScale.set(1, 1, 0.35); // Flatten
            scatterPos.set(5, 4, 0);
        } else if (i === 3) {
            // Left Tail (Mirrored Wide)
            basePos.set(0, 0, 0); // Start from center-ish but geometry handles offset
            // Gentle tilt to follow tree surface
            baseRot.set(0.2, 0, 0); 
            baseScale.set(1, 1, 0.15); // Flatten Z
            scatterPos.set(-4, -6, 4);
        } else if (i === 4) {
            // Right Tail (Wide)
            basePos.set(0, 0, 0);
            baseRot.set(0.2, 0, 0);
            baseScale.set(1, 1, 0.15); // Flatten Z
            scatterPos.set(4, -6, 4);
        }

        // Interpolate Position
        part.position.lerpVectors(scatterPos, basePos, t);
        
        // Interpolate Rotation
        if (t < 0.99) {
            // Tumble when exploded
            part.rotation.set(
                baseRot.x + (1-t) * Math.sin(time + i),
                baseRot.y + (1-t) * Math.cos(time + i),
                baseRot.z + (1-t) * Math.sin(time * 0.5)
            );
        } else {
            part.rotation.copy(baseRot);
        }

        // Interpolate Scale
        const sMultiplier = 0.5 + 0.5 * t;
        part.scale.set(
            baseScale.x * sMultiplier,
            baseScale.y * sMultiplier,
            baseScale.z * sMultiplier
        );
    });

  });

  return (
    <group ref={groupRef}>
      {/* 0. Knot */}
      <mesh 
        ref={el => partsRefs.current[0] = el!} 
        geometry={knotGeo} 
        material={velvetMaterial} 
        castShadow 
      />
      
      {/* 1. Left Loop */}
      <mesh 
        ref={el => partsRefs.current[1] = el!} 
        geometry={loopGeo} 
        material={velvetMaterial} 
        castShadow 
      />
      
      {/* 2. Right Loop */}
      <mesh 
        ref={el => partsRefs.current[2] = el!} 
        geometry={loopGeo} 
        material={velvetMaterial} 
        castShadow 
      />
      
      {/* 3. Left Tail (Using mirrored geometry) */}
      <mesh 
        ref={el => partsRefs.current[3] = el!} 
        geometry={leftTailGeo} 
        material={velvetMaterial} 
        castShadow 
      />

      {/* 4. Right Tail */}
      <mesh 
        ref={el => partsRefs.current[4] = el!} 
        geometry={rightTailGeo} 
        material={velvetMaterial} 
        castShadow 
      />
    </group>
  );
};
