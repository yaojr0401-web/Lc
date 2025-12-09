
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

interface RibbonProps {
  color: string;
  isExploded: boolean;
}

export const Ribbon: React.FC<RibbonProps> = ({ color, isExploded }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.MeshStandardMaterial>(null);
  
  // Animation progress
  const progressRef = useRef(isExploded ? 0 : 1);

  // Generate Geometry Data
  const { geometry } = useMemo(() => {
    // Configuration
    const segments = 400;
    const width = 0.6;
    const turns = 5.5;
    const heightRange = { min: -5.5, max: 7.5 };
    const baseRadius = 5.8;

    // Buffers
    // A ribbon is a strip of triangles. 2 vertices per segment step.
    const vertexCount = segments * 2;
    const indices: number[] = [];
    const positions = new Float32Array(vertexCount * 3);
    const normals = new Float32Array(vertexCount * 3); // Not strictly used by shader for lighting if we override, but good to have
    const uvs = new Float32Array(vertexCount * 2);
    
    // Custom Attributes for Morphing
    const aTreePos = new Float32Array(vertexCount * 3);
    const aTreeNormal = new Float32Array(vertexCount * 3);
    const aScatterPos = new Float32Array(vertexCount * 3);
    const aScatterNormal = new Float32Array(vertexCount * 3);

    // --- 1. GENERATE TREE CURVE (Spiral) ---
    const getTreePoint = (t: number) => {
      // t from 0 to 1
      const y = THREE.MathUtils.lerp(heightRange.min, heightRange.max, t);
      const r = (1 - t) * baseRadius + 0.2; // Taper to top
      const theta = t * turns * Math.PI * 2;
      return new THREE.Vector3(Math.cos(theta) * r, y, Math.sin(theta) * r);
    };

    // --- 2. GENERATE SCATTER CURVE (Chaotic Spline) ---
    // We create a random CatmullRom curve that floats around
    const scatterPoints = [];
    for (let i = 0; i < 8; i++) {
        scatterPoints.push(new THREE.Vector3(
            (Math.random() - 0.5) * 30,
            (Math.random() - 0.5) * 30,
            (Math.random() - 0.5) * 30
        ));
    }
    const scatterCurve = new THREE.CatmullRomCurve3(scatterPoints);
    scatterCurve.closed = false;

    // --- 3. BUILD RIBBON ---
    for (let i = 0; i < segments; i++) {
      const t = i / (segments - 1);
      
      // -- TREE STATE CALCS --
      const p = getTreePoint(t);
      const pNext = getTreePoint(Math.min(t + 0.01, 1));
      const tangent = new THREE.Vector3().subVectors(pNext, p).normalize();
      
      // Calculate "Out" vector for ribbon width (Perpendicular to tangent and Up)
      // Ideally, ribbon faces outward from the cone center.
      // Cone center at height y is (0, y, 0). Vector from center to p is (p.x, 0, p.z).
      const radial = new THREE.Vector3(p.x, 0, p.z).normalize();
      // But we want the ribbon flat against the cone surface?
      // Actually, a ribbon usually lies flat ON the surface.
      // So the "Normal" of the ribbon is the Radial vector.
      // The "Binormal" (width direction) is Tangent x Normal.
      const normalT = radial.clone(); 
      const binormalT = new THREE.Vector3().crossVectors(tangent, normalT).normalize();

      // -- SCATTER STATE CALCS --
      const pS = scatterCurve.getPoint(t);
      const tangentS = scatterCurve.getTangent(t);
      // Arbitrary up for scatter
      const normalS = new THREE.Vector3(0, 1, 0).applyAxisAngle(tangentS, t * 10); // twist it
      const binormalS = new THREE.Vector3().crossVectors(tangentS, normalS).normalize();


      // -- VERTICES GENERATION --
      // Left Vertex (Index 2*i)
      const idxL = i * 2;
      const idxR = i * 2 + 1;

      // Tree Positions
      const posTL = new THREE.Vector3().copy(p).addScaledVector(binormalT, -width/2);
      const posTR = new THREE.Vector3().copy(p).addScaledVector(binormalT, width/2);
      
      // Scatter Positions
      const posSL = new THREE.Vector3().copy(pS).addScaledVector(binormalS, -width/2);
      const posSR = new THREE.Vector3().copy(pS).addScaledVector(binormalS, width/2);

      // Fill Arrays
      // Tree
      aTreePos.set([posTL.x, posTL.y, posTL.z], idxL * 3);
      aTreePos.set([posTR.x, posTR.y, posTR.z], idxR * 3);
      aTreeNormal.set([normalT.x, normalT.y, normalT.z], idxL * 3);
      aTreeNormal.set([normalT.x, normalT.y, normalT.z], idxR * 3);
      
      // Scatter
      aScatterPos.set([posSL.x, posSL.y, posSL.z], idxL * 3);
      aScatterPos.set([posSR.x, posSR.y, posSR.z], idxR * 3);
      aScatterNormal.set([normalS.x, normalS.y, normalS.z], idxL * 3);
      aScatterNormal.set([normalS.x, normalS.y, normalS.z], idxR * 3);

      // Initial Position (Tree)
      positions.set([posTL.x, posTL.y, posTL.z], idxL * 3);
      positions.set([posTR.x, posTR.y, posTR.z], idxR * 3);

      // UVs
      uvs.set([0, t], idxL * 2);
      uvs.set([1, t], idxR * 2);

      // Indices
      if (i < segments - 1) {
        const a = idxL;
        const b = idxR;
        const c = idxL + 2;
        const d = idxR + 2;
        // Two triangles per segment
        indices.push(a, b, c);
        indices.push(b, d, c);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setIndex(indices);
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3)); // Placeholder
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    
    geo.setAttribute('aTreePos', new THREE.BufferAttribute(aTreePos, 3));
    geo.setAttribute('aTreeNormal', new THREE.BufferAttribute(aTreeNormal, 3));
    geo.setAttribute('aScatterPos', new THREE.BufferAttribute(aScatterPos, 3));
    geo.setAttribute('aScatterNormal', new THREE.BufferAttribute(aScatterNormal, 3));

    return { geometry: geo };
  }, []);

  // Frame Loop for Uniforms
  useFrame((state, delta) => {
    // Smooth transition
    const target = isExploded ? 0 : 1;
    progressRef.current = THREE.MathUtils.lerp(progressRef.current, target, delta * 1.5);

    if (materialRef.current && materialRef.current.userData.shader) {
      materialRef.current.userData.shader.uniforms.uProgress.value = progressRef.current;
      materialRef.current.userData.shader.uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  const onBeforeCompile = (shader: THREE.Shader) => {
    // Add uniforms
    shader.uniforms.uProgress = { value: 1 };
    shader.uniforms.uTime = { value: 0 };
    
    // Vertex Shader Modifications
    shader.vertexShader = `
      uniform float uProgress;
      uniform float uTime;
      attribute vec3 aTreePos;
      attribute vec3 aTreeNormal;
      attribute vec3 aScatterPos;
      attribute vec3 aScatterNormal;
      
      // Easing function
      float cubicInOut(float t) {
        return t < 0.5
          ? 4.0 * t * t * t
          : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0;
      }

      ${shader.vertexShader}
    `;

    // Replace <beginnormal_vertex> to handle morphing normals
    shader.vertexShader = shader.vertexShader.replace(
      '#include <beginnormal_vertex>',
      `
      float t = cubicInOut(uProgress);
      vec3 objectNormal = mix(aScatterNormal, aTreeNormal, t);
      
      // Add subtle wave to normal for fabric effect
      // objectNormal.x += sin(uv.y * 20.0 + uTime) * 0.1;
      
      #ifdef USE_TANGENT
        vec3 objectTangent = vec3( tangent.xyz );
      #endif
      `
    );

    // Replace <begin_vertex> to handle morphing positions
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      vec3 transformed = vec3(0.0);
      
      // Morph position
      vec3 pos = mix(aScatterPos, aTreePos, t);
      
      // Add floating movement when scattered
      if (t < 0.95) {
        float floatStr = (1.0 - t) * 2.0;
        pos.x += sin(uTime * 0.5 + pos.y) * 0.2 * floatStr;
        pos.y += cos(uTime * 0.3 + pos.x) * 0.2 * floatStr;
      }

      transformed = pos;
      `
    );

    materialRef.current!.userData.shader = shader;
  };

  return (
    <mesh ref={meshRef} geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial
        ref={materialRef}
        color={color}
        roughness={0.6} // Velvet-like: not too shiny, not too dull
        metalness={0.3} // Subtle sheen
        side={THREE.DoubleSide}
        onBeforeCompile={onBeforeCompile}
      />
    </mesh>
  );
};
