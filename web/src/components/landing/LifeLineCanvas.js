'use client';
import { Component, useEffect, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Edges, RoundedBox } from '@react-three/drei';

class CanvasErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

const MILESTONES = [
  { x: -7.5, color: '#2B4EFF' },
  { x: -4.5, color: '#FFC229' },
  { x: -1.5, color: '#2EE6A6' },
  { x: 1.5, color: '#BBA6FF' },
  { x: 4.5, color: '#FFC229' },
  { x: 7.5, color: '#2EE6A6' },
];

function CameraRig({ progress }) {
  useFrame(({ camera }) => {
    const targetX = -6 + progress * 12;
    camera.position.x += (targetX - camera.position.x) * 0.08;
    camera.lookAt(targetX * 0.6, 0.3, 0);
  });
  return null;
}

function Scene({ progress }) {
  return (
    <>
      <ambientLight intensity={1.1} />
      <directionalLight position={[5, 8, 5]} intensity={1.1} />
      <CameraRig progress={progress} />

      <RoundedBox args={[18, 0.45, 2.2]} radius={0.18} position={[0, -0.35, 0]}>
        <meshToonMaterial color="#FFFFFF" />
        <Edges color="#000000" threshold={15} />
      </RoundedBox>

      {MILESTONES.map((m, idx) => (
        <RoundedBox key={idx} args={[1.35, 1.35, 1.35]} radius={0.22} position={[m.x, 0.55, 0]}>
          <meshToonMaterial color={m.color} />
          <Edges color="#000000" threshold={15} />
        </RoundedBox>
      ))}
    </>
  );
}

export default function LifeLineCanvas({ progress = 0 }) {
  const [supported, setSupported] = useState(true);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setReduced(true);
      return;
    }
    try {
      const c = document.createElement('canvas');
      if (!c.getContext('webgl') && !c.getContext('webgl2')) {
        setSupported(false);
      }
    } catch {
      setSupported(false);
    }
  }, []);

  const fallback = (
    <div className="h-full w-full rounded-[24px] nb-border bg-[#EEF3FF] flex items-center justify-center p-6 text-center">
      <div className="flex flex-wrap justify-center gap-3">
        {['Quote', 'Proposal', 'Issue', 'Premiums', 'Loan', 'Maturity'].map((label, i) => (
          <span
            key={label}
            className={`rounded-[16px] nb-border px-4 py-2 font-display font-bold ${
              i % 2 === 0 ? 'bg-[#FFC229]' : 'bg-[#2EE6A6]'
            }`}
          >
            {label}
          </span>
        ))}
      </div>
    </div>
  );

  if (!supported || reduced) {
    return fallback;
  }

  return (
    <CanvasErrorBoundary fallback={fallback}>
      <Canvas dpr={[1, 1.5]} camera={{ position: [-6, 2.2, 6.5], fov: 42 }}>
        <Scene progress={progress} />
      </Canvas>
    </CanvasErrorBoundary>
  );
}
