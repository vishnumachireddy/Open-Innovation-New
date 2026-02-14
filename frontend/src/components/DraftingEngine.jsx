import React, { useMemo, useState, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Grid, Html, OrthographicCamera } from '@react-three/drei';

/**
 * AnimatedLine Component
 * Draws a single architectural line that grows over time.
 */
const AnimatedLine = ({ start, end, isVisible, onComplete, speed = 0.5 }) => {
    const [progress, setProgress] = useState(0);
    const lineRef = useRef();

    const geometry = useMemo(() => {
        const geo = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(...start),
            new THREE.Vector3(...end)
        ]);
        return geo;
    }, [start, end]);

    useFrame(() => {
        if (!isVisible || progress >= 1) return;
        const next = Math.min(progress + 0.05 * speed, 1);
        setProgress(next);
        if (next >= 1) onComplete();
    });

    // Calculate current end point based on progress for the animation
    const currentEndPoint = [
        start[0] + (end[0] - start[0]) * progress,
        start[1] + (end[1] - start[1]) * progress,
        start[2] + (end[2] - start[2]) * progress
    ];

    const currentGeometry = useMemo(() => {
        return new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(...start),
            new THREE.Vector3(...currentEndPoint)
        ]);
    }, [start, currentEndPoint]);

    return (
        <line ref={lineRef} geometry={currentGeometry}>
            <lineBasicMaterial color="#00eaff" transparent opacity={0.9} linewidth={2} />
        </line>
    );
};

const DraftingEngine = ({ layout, floors = 1 }) => {
    const [activeLineIdx, setActiveLineIdx] = useState(0);
    const [layoutKey, setLayoutKey] = useState(0);

    useEffect(() => {
        setActiveLineIdx(0);
        setLayoutKey(prev => prev + 1);
    }, [layout, floors]);

    const wallLines = useMemo(() => {
        if (!layout) return [];
        const lines = [];
        const maxDim = Math.max(...layout.rooms.map(r => Math.max(r.width_ft, r.length_ft)));
        const scale = 14 / maxDim;
        const cols = 2;
        const wallHeight = 4;

        let curX = 0, curZ = 0, rowMaxZ = 0;
        const roomData = [];

        layout.rooms.forEach((room, idx) => {
            const w = room.width_ft * scale;
            const d = room.length_ft * scale;
            const col = idx % cols;
            if (col === 0 && idx > 0) {
                curZ += rowMaxZ + 1.2;
                rowMaxZ = 0;
                curX = 0;
            }
            const x = curX;
            const z = curZ;
            roomData.push({ x, z, w, d, name: room.name });
            curX += w + 1.2;
            rowMaxZ = Math.max(rowMaxZ, d);
        });

        const allX = roomData.map(r => r.x + r.w / 2);
        const allZ = roomData.map(r => r.z + r.d / 2);
        const centerX = (Math.min(...allX) + Math.max(...allX)) / 2;
        const centerZ = (Math.min(...allZ) + Math.max(...allZ)) / 2;

        roomData.forEach((room, rIdx) => {
            const x1 = room.x - centerX;
            const z1 = room.z - centerZ;
            const x2 = x1 + room.w;
            const z2 = z1 + room.d;
            const y0 = 0;
            const y1 = wallHeight;

            // Architectural Drafting Order per room
            // 1. Footprint (Floor Lines)
            lines.push({ start: [x1, y0, z1], end: [x2, y0, z1], room: room.name });
            lines.push({ start: [x2, y0, z1], end: [x2, y0, z2], room: room.name });
            lines.push({ start: [x2, y0, z2], end: [x1, y0, z2], room: room.name });
            lines.push({ start: [x1, y0, z2], end: [x1, y0, z1], room: room.name });

            // 2. Vertical Posts
            lines.push({ start: [x1, y0, z1], end: [x1, y1, z1], room: room.name });
            lines.push({ start: [x2, y0, z1], end: [x2, y1, z1], room: room.name });
            lines.push({ start: [x1, y0, z2], end: [x1, y1, z2], room: room.name });
            lines.push({ start: [x2, y0, z2], end: [x2, y1, z2], room: room.name });

            // 3. Header Lines (Ceiling)
            lines.push({ start: [x1, y1, z1], end: [x2, y1, z1], room: room.name });
            lines.push({ start: [x2, y1, z1], end: [x2, y1, z2], room: room.name });
            lines.push({ start: [x2, y1, z2], end: [x1, y1, z2], room: room.name });
            lines.push({ start: [x1, y1, z2], end: [x1, y1, z1], room: room.name });
        });

        return lines;
    }, [layout]);

    const handleLineComplete = (idx) => {
        if (idx === activeLineIdx) {
            setActiveLineIdx(prev => prev + 1);
        }
    };

    if (!layout) return null;

    return (
        <div style={{ height: '100%', width: '100%', borderRadius: '32px', overflow: 'hidden', position: 'relative', background: '#070d1f' }}>
            <Canvas gl={{ antialias: true }}>
                {/* Fixed Isometric Orthographic Setup */}
                <OrthographicCamera
                    makeDefault
                    position={[40, 32.7, 40]}
                    zoom={15}
                    near={0.1}
                    far={1000}
                />

                <ambientLight intensity={0.5} />

                <Grid
                    args={[100, 100]}
                    position={[0, -0.01, 0]}
                    cellSize={1}
                    sectionSize={5}
                    sectionColor="#00eaff"
                    sectionThickness={0.5}
                    cellColor="#004488"
                    cellThickness={0.1}
                    infiniteGrid
                />

                <OrbitControls
                    enableRotate={true}
                    enablePan={true}
                    maxPolarAngle={Math.PI / 2.1}
                    minPolarAngle={0}
                    rotateSpeed={0.5}
                />

                <group key={layoutKey}>
                    {wallLines.map((line, idx) => (
                        <AnimatedLine
                            key={`${layoutKey}-${idx}`}
                            start={line.start}
                            end={line.end}
                            isVisible={idx <= activeLineIdx}
                            onComplete={() => handleLineComplete(idx)}
                            speed={2.0} // Faster drafting sequence
                        />
                    ))}
                </group>

                {/* Technical Room Labels appear after room drawing reaches a certain point */}
                {layout.rooms.map((room, i) => {
                    // Logic to show label: show after the first few lines of the room are done
                    // Each room has 12 lines. Show label when at least half are done.
                    const roomStartLine = i * 12;
                    const isVisible = activeLineIdx >= roomStartLine + 11;

                    return isVisible ? (
                        <Html key={i} position={[0, 5, 0]} center>
                            <div style={{
                                color: '#00eaff', fontSize: '10px', fontWeight: 900,
                                textTransform: 'uppercase', letterSpacing: '2px',
                                animation: 'fadeIn 0.5s forwards'
                            }}>
                                {room.name}
                            </div>
                        </Html>
                    ) : null;
                })}
            </Canvas>

            {/* Technical HUD Overlay */}
            <div style={{ position: 'absolute', top: 32, left: 32, pointerEvents: 'none' }}>
                <div style={{
                    background: '#00eaff', color: '#000', padding: '6px 14px', borderRadius: '12px',
                    fontSize: '11px', fontWeight: 900, boxShadow: '0 0 20px rgba(0,234,255,0.4)',
                    display: 'flex', alignItems: 'center', gap: '8px'
                }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#000', animation: 'pulse 1s infinite' }} />
                    ARCHITECTURAL VECTOR DRAFTING
                </div>
                <div style={{ marginTop: '12px', background: 'rgba(7,13,31,0.8)', border: '1px solid #00eaff', color: '#00eaff', padding: '10px 16px', borderRadius: '16px', fontSize: '12px', fontWeight: 800 }}>
                    <div style={{ opacity: 0.6, fontSize: '10px', textTransform: 'uppercase' }}>Line-by-Line System</div>
                    MODE: ISOMETRIC VECTOR • REV 5.0
                </div>
            </div>

            <style>{`
                @keyframes pulse {
                    0% { transform: scale(1); opacity: 1; }
                    50% { transform: scale(1.3); opacity: 0.5; }
                    100% { transform: scale(1); opacity: 1; }
                }
                @keyframes fadeIn {
                    from { opacity: 0; transform: scale(0.9); }
                    to { opacity: 1; transform: scale(1); }
                }
            `}</style>
        </div>
    );
};

export default DraftingEngine;
