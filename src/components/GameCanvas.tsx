'use client';

import { useRef, useMemo, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Text, Html, Float, Stars, Environment } from '@react-three/drei';
import * as THREE from 'three';
import type { Building } from '@/types';

interface BuildingProps {
  building: Building;
  isSelected?: boolean;
  onClick?: () => void;
  isDamaged?: boolean;
}

function Building({ building, isSelected, onClick, isDamaged }: BuildingProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  
  const height = building.level * 0.5 + 0.5;
  const maxHeight = 4;
  const normalizedHeight = Math.min(height, maxHeight);
  
  useFrame(() => {
    if (meshRef.current && isSelected) {
      meshRef.current.rotation.y += 0.01;
    }
  });
  
  const color = useMemo(() => {
    if (isDamaged) return '#ff0000';
    return building.color;
  }, [building.color, isDamaged]);
  
  return (
    <group position={building.position as [number, number, number]}>
      <mesh
        ref={meshRef}
        onClick={onClick}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
        position={[0, normalizedHeight / 2, 0]}
        scale={isSelected ? 1.1 : 1}
      >
        <boxGeometry args={[0.8, normalizedHeight, 0.8]} />
        <meshStandardMaterial 
          color={color} 
          metalness={0.3} 
          roughness={0.7}
          emissive={isSelected ? color : '#000000'}
          emissiveIntensity={hovered || isSelected ? 0.3 : 0}
        />
      </mesh>
      
      <mesh position={[0, normalizedHeight + 0.3, 0]}>
        <boxGeometry args={[0.3, 0.3, 0.3]} />
        <meshStandardMaterial color="#ffd700" metalness={0.8} roughness={0.2} />
      </mesh>
      
      {(hovered || isSelected) && (
        <Html position={[0, normalizedHeight + 1, 0]} center>
          <div className="bg-black/80 text-white px-3 py-2 rounded-lg text-xs whitespace-nowrap">
            <div className="font-bold">{building.name}</div>
            <div>Level: {building.level}</div>
            <div>HP: {Math.round(building.health)}/{building.maxHealth}</div>
            <div>DMG: {building.damage}</div>
          </div>
        </Html>
      )}
    </group>
  );
}

interface BaseSceneProps {
  buildings: Building[];
  selectedBuildingId?: string;
  onBuildingClick?: (id: string) => void;
  damagedBuildingIds?: string[];
}

function BaseScene({ buildings, selectedBuildingId, onBuildingClick, damagedBuildingIds }: BaseSceneProps) {
  return (
    <>
      <ambientLight intensity={0.4} />
      <directionalLight position={[10, 10, 5]} intensity={1} castShadow />
      <pointLight position={[-10, 5, -10]} intensity={0.5} color="#4ecdc4" />
      
      <Stars radius={100} depth={50} count={2000} factor={4} fade speed={1} />
      
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial color="#1a1a2e" metalness={0.2} roughness={0.8} />
      </mesh>
      
      <gridHelper args={[30, 30, '#16213e', '#0f3460']} position={[0, 0.01, 0]} />
      
      {buildings.map((building) => (
        <Building
          key={building.id}
          building={building}
          isSelected={selectedBuildingId === building.id}
          onClick={() => onBuildingClick?.(building.id)}
          isDamaged={damagedBuildingIds?.includes(building.id)}
        />
      ))}
      
      <Float speed={1} rotationIntensity={0.1} floatIntensity={0.5}>
        <Text
          position={[0, 6, 0]}
          fontSize={0.5}
          color="#ffd700"
          anchorX="center"
          anchorY="middle"
          font="/fonts/inter-bold.woff"
        >
          BASE
        </Text>
      </Float>
    </>
  );
}

interface GameCanvasProps {
  buildings: Building[];
  selectedBuildingId?: string;
  onBuildingClick?: (id: string) => void;
  damagedBuildingIds?: string[];
}

export default function GameCanvas({ buildings, selectedBuildingId, onBuildingClick, damagedBuildingIds }: GameCanvasProps) {
  return (
    <div className="w-full h-full">
      <Canvas
        camera={{ position: [8, 8, 8], fov: 50 }}
        shadows
        gl={{ antialias: true }}
      >
        <BaseScene
          buildings={buildings}
          selectedBuildingId={selectedBuildingId}
          onBuildingClick={onBuildingClick}
          damagedBuildingIds={damagedBuildingIds}
        />
        <OrbitControls
          enablePan={true}
          enableZoom={true}
          enableRotate={true}
          minDistance={5}
          maxDistance={20}
          maxPolarAngle={Math.PI / 2.1}
        />
        <Environment preset="night" />
      </Canvas>
    </div>
  );
}
