
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';

interface PixelToysProps {
  isExploded: boolean;
}

// 7 Signature Colors for the "Treasures"
const CHARACTERS = [
  { name: 'Bear', color: '#D69E68', earType: 'round' },   // Brown Bear
  { name: 'LadyBear', color: '#F2C4C4', earType: 'round' }, // Pink Bear
  { name: 'Cat', color: '#99D9C9', earType: 'pointy' },   // Mint Cat
  { name: 'Rabbit', color: '#C9A0DC', earType: 'long' },  // Lavender Rabbit
  { name: 'Dog', color: '#F7D466', earType: 'floppy' },   // Yellow Dog
  { name: 'Turtle', color: '#A3D95B', earType: 'round' }, // Lime Turtle
  { name: 'Fox', color: '#F2A7B5', earType: 'pointy' }    // Pink Fox
];

const VOXEL_SIZE = 0.15;

export const PixelToys: React.FC<PixelToysProps> = ({ isExploded }) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const progressRef = useRef(isExploded ? 0 : 1);

  // Total instances = (Voxels per toy) * (Toy Count)
  // We estimate max 60 voxels per toy. We will place 3 sets of 7 toys = 21 toys.
  // 21 * 60 = ~1260 instances.
  const TOY_SETS = 3;
  
  const { layout, totalVoxels } = useMemo(() => {
    const instances = [];
    
    // Helper to add a voxel relative to character center
    const addVoxel = (x: number, y: number, z: number, color: string, charIndex: number, toyId: number) => {
      instances.push({ x, y, z, color, charIndex, toyId });
    };

    let globalToyIndex = 0;

    for (let set = 0; set < TOY_SETS; set++) {
      CHARACTERS.forEach((char, i) => {
        const toyId = globalToyIndex++;
        
        // --- BUILD VOXEL SHAPE ---
        // 1. Face (5x4 block)
        for(let vx = -2; vx <= 2; vx++) {
            for(let vy = -2; vy <= 1; vy++) {
                // Front face and side depth
                addVoxel(vx, vy, 0, char.color, i, toyId);
                addVoxel(vx, vy, -1, char.color, i, toyId); 
            }
        }

        // 2. Eyes (Black) & Nose
        addVoxel(-1, -1, 1, '#1a1a1a', i, toyId); // Left Eye
        addVoxel(1, -1, 1, '#1a1a1a', i, toyId);  // Right Eye
        addVoxel(0, -2, 1, '#FFDDDD', i, toyId);  // Snout
        addVoxel(0, -2, 2, '#331111', i, toyId);  // Nose Tip

        // 3. Ears based on type
        if (char.earType === 'round') {
            // Bear/Turtle ears
            addVoxel(-2, 2, 0, char.color, i, toyId);
            addVoxel(-3, 1, 0, char.color, i, toyId);
            addVoxel(2, 2, 0, char.color, i, toyId);
            addVoxel(3, 1, 0, char.color, i, toyId);
        } else if (char.earType === 'pointy') {
            // Cat/Fox ears
            addVoxel(-2, 2, 0, char.color, i, toyId);
            addVoxel(-2, 3, 0, char.color, i, toyId);
            addVoxel(2, 2, 0, char.color, i, toyId);
            addVoxel(2, 3, 0, char.color, i, toyId);
        } else if (char.earType === 'long') {
            // Rabbit ears
            addVoxel(-1, 2, 0, char.color, i, toyId);
            addVoxel(-1, 3, 0, char.color, i, toyId);
            addVoxel(-2, 4, 0, char.color, i, toyId);
            
            addVoxel(1, 2, 0, char.color, i, toyId);
            addVoxel(1, 3, 0, char.color, i, toyId);
            addVoxel(2, 4, 0, char.color, i, toyId);
        } else if (char.earType === 'floppy') {
            // Dog ears (down)
            addVoxel(-3, 0, 0, char.color, i, toyId);
            addVoxel(-3, -1, 0, char.color, i, toyId);
            addVoxel(3, 0, 0, char.color, i, toyId);
            addVoxel(3, -1, 0, char.color, i, toyId);
        }
      });
    }

    return { layout: instances, totalVoxels: instances.length };
  }, []);

  // Compute Instance Matrices & Colors
  // We need static buffers for colors, but dynamic matrix updates
  const { colorArray, baseTransforms } = useMemo(() => {
    const cArray = new Float32Array(totalVoxels * 3);
    const transforms: any[] = [];
    
    // Spiral Logic for the Toys
    const totalToys = TOY_SETS * CHARACTERS.length;
    const heightStep = 10 / totalToys;
    
    layout.forEach((voxel, index) => {
        const col = new THREE.Color(voxel.color);
        cArray[index * 3] = col.r;
        cArray[index * 3 + 1] = col.g;
        cArray[index * 3 + 2] = col.b;

        // Calculate Character Center Position on Tree
        // Start from bottom (-4) to top (6)
        // Adjust ordering so they spiral nicely
        const toyY = -4 + voxel.toyId * heightStep; 
        const toyRadius = 5.5 * (1 - (toyY + 5) / 14) + 0.5; // Tapering
        const toyAngle = voxel.toyId * 2.5; // Spiral angle

        const treeCenter = new THREE.Vector3(
            Math.cos(toyAngle) * toyRadius,
            toyY,
            Math.sin(toyAngle) * toyRadius
        );

        // Face Outwards: Look at camera or away from center
        const lookDir = new THREE.Vector3().copy(treeCenter).setY(0).normalize();
        const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), lookDir);

        // Scatter Position (Random floating island)
        const scatterCenter = new THREE.Vector3(
            (Math.random() - 0.5) * 25,
            (Math.random() - 0.5) * 25,
            (Math.random() - 0.5) * 25
        );
        // Push scatter further if it's too close
        if (scatterCenter.length() < 10) scatterCenter.multiplyScalar(2);

        transforms.push({
            voxelLocalPos: new THREE.Vector3(voxel.x * VOXEL_SIZE, voxel.y * VOXEL_SIZE, voxel.z * VOXEL_SIZE),
            treeCenter,
            scatterCenter,
            rotation: quat,
            randomPhase: Math.random() * 10
        });
    });

    return { colorArray: cArray, baseTransforms: transforms };
  }, [layout, totalVoxels]);

  // Apply colors once
  useFrame(() => {
    if (meshRef.current) {
        meshRef.current.geometry.setAttribute('color', new THREE.InstancedBufferAttribute(colorArray, 3));
    }
  });

  const tempObj = new THREE.Object3D();

  useFrame((state, delta) => {
    if (!meshRef.current) return;

    // Animation Lerp
    const target = isExploded ? 0 : 1;
    progressRef.current = THREE.MathUtils.lerp(progressRef.current, target, delta * 1.5);
    const t = progressRef.current;
    
    // Ease
    const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    layout.forEach((voxel, i) => {
        const tr = baseTransforms[i];
        
        // Current Center of the Character
        const currentCenter = new THREE.Vector3().lerpVectors(tr.scatterCenter, tr.treeCenter, ease);

        // Floating Effect when scattered
        if (t < 0.9) {
            currentCenter.y += Math.sin(state.clock.elapsedTime + tr.randomPhase) * 0.3 * (1-t);
            // Gentle rotation when floating
            const rotTime = state.clock.elapsedTime * 0.2;
            currentCenter.applyAxisAngle(new THREE.Vector3(0,1,0), rotTime * (1-t));
        }

        // Voxel Position = Character Center + (Local Offset * Rotation)
        const finalPos = tr.voxelLocalPos.clone();
        
        // When scattered, maybe tumble the character?
        // Let's keep them upright for cuteness, just rotate around Y
        finalPos.applyQuaternion(tr.rotation);
        
        // Add to center
        finalPos.add(currentCenter);

        tempObj.position.copy(finalPos);
        tempObj.rotation.setFromQuaternion(tr.rotation);
        
        // Scale animation on appear
        const scale = 1.0;
        tempObj.scale.setScalar(scale);

        tempObj.updateMatrix();
        meshRef.current!.setMatrixAt(i, tempObj.matrix);
    });

    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, totalVoxels]} frustumCulled={false}>
      {/* Rounded Box for high-quality voxel look */}
      <boxGeometry args={[VOXEL_SIZE * 0.95, VOXEL_SIZE * 0.95, VOXEL_SIZE * 0.95]} />
      <meshStandardMaterial 
        vertexColors 
        roughness={0.2} 
        metalness={0.1}
        envMapIntensity={1.0}
      />
    </instancedMesh>
  );
};
