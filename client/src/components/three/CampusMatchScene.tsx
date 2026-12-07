import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Line, Sphere, Icosahedron, Octahedron } from '@react-three/drei';
import * as THREE from 'three';

interface NodeDef {
  id: string;
  position: [number, number, number];
  color: string;
  size: number;
  kind: 'campus' | 'lost' | 'found';
}

const NODES: NodeDef[] = [
  // Three college hub nodes (deep teal/cyan)
  { id: 'vit', position: [-2.1, 0.9, 0.2], color: '#14B8A6', size: 0.34, kind: 'campus' },
  { id: 'cusat', position: [2.0, 1.1, -0.4], color: '#38BDF8', size: 0.3, kind: 'campus' },
  { id: 'amrita', position: [0.1, -1.5, 0.3], color: '#2DD4BF', size: 0.32, kind: 'campus' },
  // Lost & Found item nodes orbiting around campus hubs
  { id: 'lost-1', position: [-1.1, 0.1, 0.8], color: '#FB7185', size: 0.19, kind: 'lost' },
  { id: 'found-1', position: [-0.3, 0.55, 0.75], color: '#2DD4BF', size: 0.2, kind: 'found' },
  { id: 'lost-2', position: [1.1, 0.25, 0.5], color: '#FB7185', size: 0.17, kind: 'lost' },
  { id: 'found-2', position: [1.5, -0.45, 0.35], color: '#2DD4BF', size: 0.18, kind: 'found' },
  { id: 'lost-3', position: [-0.85, -0.95, -0.25], color: '#FB7185', size: 0.16, kind: 'lost' },
  { id: 'found-3', position: [0.75, -0.9, -0.2], color: '#2DD4BF', size: 0.18, kind: 'found' }
];

const EDGES: Array<[number, number, string]> = [
  [0, 3, '#334155'],
  [0, 4, '#334155'],
  [3, 4, '#2DD4BF'], // Active match pair 1
  [1, 5, '#334155'],
  [1, 6, '#334155'],
  [5, 6, '#38BDF8'], // Active match pair 2
  [2, 7, '#334155'],
  [2, 8, '#334155'],
  [7, 8, '#14B8A6'], // Active match pair 3
  [0, 1, '#1E293B'],
  [1, 2, '#1E293B'],
  [2, 0, '#1E293B']
];

function PulseOrb({ start, end }: { start: [number, number, number]; end: [number, number, number] }) {
  const ref = useRef<THREE.Mesh>(null);
  const vStart = useMemo(() => new THREE.Vector3(...start), [start]);
  const vEnd = useMemo(() => new THREE.Vector3(...end), [end]);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = (Math.sin(clock.getElapsedTime() * 1.6) + 1) / 2;
    ref.current.position.lerpVectors(vStart, vEnd, t);
  });

  return (
    <mesh ref={ref}>
      <sphereGeometry args={[0.065, 12, 12]} />
      <meshBasicMaterial color="#5EEAD4" />
    </mesh>
  );
}

function NetworkRig({ isMobile }: { isMobile: boolean }) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y += delta * 0.14;
    const targetX = state.pointer.y * 0.16;
    const targetZ = -state.pointer.x * 0.1;
    groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetX, 0.04);
    groupRef.current.rotation.z = THREE.MathUtils.lerp(groupRef.current.rotation.z, targetZ, 0.04);
  });

  const detail = isMobile ? 12 : 24;

  return (
    <group ref={groupRef}>
      {EDGES.map(([aIdx, bIdx, color], idx) => (
        <Line
          key={idx}
          points={[NODES[aIdx].position, NODES[bIdx].position]}
          color={color}
          lineWidth={color === '#334155' || color === '#1E293B' ? 1 : 2.2}
          transparent
          opacity={color === '#1E293B' ? 0.35 : 0.8}
        />
      ))}

      <PulseOrb start={NODES[3].position} end={NODES[4].position} />
      <PulseOrb start={NODES[5].position} end={NODES[6].position} />
      <PulseOrb start={NODES[7].position} end={NODES[8].position} />

      {NODES.map((node) => (
        <Float key={node.id} speed={1.5} rotationIntensity={0.4} floatIntensity={0.35}>
          <group position={node.position}>
            {node.kind === 'campus' && (
              <Icosahedron args={[node.size, isMobile ? 0 : 1]}>
                <meshStandardMaterial
                  color={node.color}
                  roughness={0.25}
                  metalness={0.35}
                  emissive={node.color}
                  emissiveIntensity={0.25}
                />
              </Icosahedron>
            )}
            {node.kind === 'lost' && (
              <Octahedron args={[node.size, 0]}>
                <meshStandardMaterial
                  color={node.color}
                  roughness={0.3}
                  metalness={0.2}
                  emissive={node.color}
                  emissiveIntensity={0.3}
                />
              </Octahedron>
            )}
            {node.kind === 'found' && (
              <Sphere args={[node.size, detail, detail]}>
                <meshStandardMaterial
                  color={node.color}
                  roughness={0.2}
                  metalness={0.3}
                  emissive={node.color}
                  emissiveIntensity={0.3}
                />
              </Sphere>
            )}
          </group>
        </Float>
      ))}
    </group>
  );
}

export default function CampusMatchScene({ isMobile = false }: { isMobile?: boolean }) {
  return (
    <Canvas
      dpr={isMobile ? [1, 1.25] : [1, 1.75]}
      camera={{ position: [0, 0.2, 6.2], fov: 42 }}
      gl={{ antialias: !isMobile, alpha: true, powerPreference: 'high-performance' }}
      aria-label="Interactive 3D visualization of multi-college campuses and automated lost-and-found item matching"
    >
      <ambientLight intensity={0.65} />
      <directionalLight position={[5, 6, 5]} intensity={1.3} color="#F8FAFC" />
      <pointLight position={[-4, -3, 4]} intensity={0.9} color="#14B8A6" />
      <NetworkRig isMobile={isMobile} />
    </Canvas>
  );
}
