import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface ThreeDLoadingScreenProps {
  message?: string;
  progress?: number;
}

export const ThreeDLoadingScreen: React.FC<ThreeDLoadingScreenProps> = ({
  message = 'ব্রাদার স্টোর লোড হচ্ছে...',
  progress,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Check if WebGL is available
    let renderer: THREE.WebGLRenderer | null = null;
    let animId: number;

    try {
      const width = container.clientWidth || 200;
      const height = container.clientHeight || 200;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
      camera.position.z = 5;

      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      container.appendChild(renderer.domElement);

      // Cyber Glowing Ring Group
      const group = new THREE.Group();
      scene.add(group);

      // Outer Torus Ring
      const ringGeo = new THREE.TorusGeometry(1.6, 0.05, 16, 100);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x10b981,
        wireframe: true,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      group.add(ringMesh);

      // Second inclined ring
      const ringGeo2 = new THREE.TorusGeometry(1.3, 0.04, 16, 80);
      const ringMat2 = new THREE.MeshBasicMaterial({
        color: 0x06b6d4,
        wireframe: false,
      });
      const ringMesh2 = new THREE.Mesh(ringGeo2, ringMat2);
      ringMesh2.rotation.x = Math.PI / 3;
      group.add(ringMesh2);

      // Orbiting Cyber Particles
      const particleCount = 120;
      const particleGeo = new THREE.BufferGeometry();
      const positions = new Float32Array(particleCount * 3);
      for (let i = 0; i < particleCount * 3; i += 3) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(Math.random() * 2 - 1);
        const radius = 1.4 + Math.random() * 0.8;
        positions[i] = radius * Math.sin(phi) * Math.cos(theta);
        positions[i + 1] = radius * Math.sin(phi) * Math.sin(theta);
        positions[i + 2] = radius * Math.cos(phi);
      }
      particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const particleMat = new THREE.PointsMaterial({
        color: 0x34d399,
        size: 0.04,
        transparent: true,
        opacity: 0.8,
      });
      const particles = new THREE.Points(particleGeo, particleMat);
      group.add(particles);

      // Central Polyhedron / Core Diamond
      const coreGeo = new THREE.OctahedronGeometry(0.7, 0);
      const coreMat = new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        wireframe: true,
      });
      const coreMesh = new THREE.Mesh(coreGeo, coreMat);
      group.add(coreMesh);

      // Animation loop
      const animate = () => {
        animId = requestAnimationFrame(animate);
        group.rotation.y += 0.015;
        group.rotation.x += 0.008;
        coreMesh.rotation.y -= 0.025;
        ringMesh2.rotation.z += 0.01;
        if (renderer) renderer.render(scene, camera);
      };
      animate();
    } catch {
      // Fallback gracefully to CSS 3D animation if WebGL unsupported
    }

    return () => {
      cancelAnimationFrame(animId);
      if (renderer && renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
        renderer.dispose();
      }
    };
  }, []);

  return (
    <div className="flex flex-col items-center justify-center p-8 space-y-5 select-none">
      {/* 3D WebGL Canvas or Holographic Frame */}
      <div className="relative w-44 h-44 flex items-center justify-center">
        {/* Glow backdrop */}
        <div className="absolute inset-0 rounded-full bg-emerald-500/15 blur-2xl animate-pulse" />

        {/* 3D WebGL Mount */}
        <div ref={mountRef} className="absolute inset-0 w-full h-full flex items-center justify-center" />

        {/* Center 3D Holographic Logo Badge */}
        <div className="relative z-10 w-16 h-16 rounded-full bg-slate-950/90 border-2 border-emerald-400/80 shadow-lg shadow-emerald-500/50 flex items-center justify-center animate-float3D overflow-hidden p-0.5">
          <img
            src="/assets/aistudio/Brother_Store_RK_1MB_d40c9314.jpg"
            alt="Brother Store RK Logo"
            className="w-full h-full object-cover rounded-full"
          />
        </div>
      </div>

      {/* Typography with 3D cyber styling */}
      <div className="text-center space-y-1.5 max-w-sm">
        <h3 className="text-base sm:text-lg font-black text-3d-cyber tracking-wider font-['Orbitron',sans-serif]">
          {message}
        </h3>
        <p className="text-xs font-mono text-emerald-400/80 flex items-center justify-center gap-1.5">
          <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span>BROTHER STORE VERIFIED ENGINE</span>
        </p>
      </div>

      {/* Progress Bar (Optional) */}
      {typeof progress === 'number' && (
        <div className="w-56 h-1.5 rounded-full bg-slate-800 overflow-hidden border border-emerald-500/30">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-300 ease-out"
            style={{ width: `${Math.min(Math.max(progress, 0), 100)}%` }}
          />
        </div>
      )}
    </div>
  );
};
