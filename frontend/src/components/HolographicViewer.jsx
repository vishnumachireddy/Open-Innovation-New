import React, { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment, Grid, Html, OrthographicCamera } from '@react-three/drei';

const HolographicViewer = ({ layout, floors = 1 }) => {
    const floorArray = Array.from({ length: floors }, (_, i) => i);

    const { positions, centerX, centerZ, plotDim } = useMemo(() => {
        if (!layout) return { positions: [], centerX: 0, centerZ: 0, plotDim: { w: 0, h: 0 } };

        // Match the sizing logic for room positions
        const maxDim = Math.max(...layout.rooms.map(r => Math.max(r.width_ft, r.length_ft)));
        const scaleFactor = 14 / maxDim; // Scale factor to fit viewport
        const cols = 2;
        const pos = [];
        let curX = 0, curZ = 0, rowMaxZ = 0;

        layout.rooms.forEach((room, idx) => {
            const w = room.width_ft * scaleFactor;
            const d = room.length_ft * scaleFactor;
            const col = idx % cols;
            if (col === 0 && idx > 0) {
                curZ += rowMaxZ + 1.2;
                rowMaxZ = 0;
                curX = 0;
            }
            pos.push({ x: curX + w / 2, z: curZ + d / 2, w, d });
            curX += w + 1.2;
            rowMaxZ = Math.max(rowMaxZ, d);
        });

        const allX = pos.map(p => p.x);
        const allZ = pos.map(p => p.z);
        return {
            positions: pos,
            centerX: (Math.min(...allX) + Math.max(...allX)) / 2,
            centerZ: (Math.min(...allZ) + Math.max(...allZ)) / 2,
            plotDim: { w: (Math.max(...allX) - Math.min(...allX)) + 4, h: (Math.max(...allZ) - Math.min(...allZ)) + 4 }
        };
    }, [layout]);

    if (!layout) return <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#00eaff', background: '#070d1f' }}>Initialize Hologram...</div>;

    const wallHeight = 3.5;

    return (
        <div style={{ height: '100%', width: '100%', borderRadius: '32px', overflow: 'hidden', position: 'relative', background: '#070d1f' }}>
            <Canvas shadows gl={{ antialias: true }}>
                {/* Fixed Isometric Perspective (Orthographic) */}
                <OrthographicCamera
                    makeDefault
                    position={[50, 50, 50]}
                    zoom={15}
                    near={0.1}
                    far={1000}
                />

                <ambientLight intensity={0.4} />
                <pointLight position={[20, 30, 20]} intensity={2.5} color="#00eaff" />

                {/* Glowing Grid Floor */}
                <Grid
                    args={[100, 100]}
                    position={[0, -0.01, 0]}
                    cellSize={2}
                    sectionSize={10}
                    sectionColor="#00eaff"
                    sectionThickness={1.5}
                    cellColor="#004488"
                    cellThickness={0.5}
                    infiniteGrid
                    fadeDistance={150}
                    fadeStrength={5}
                />

                <OrbitControls
                    enableRotate={true}
                    enablePan={true}
                    maxPolarAngle={Math.PI / 2.1}
                    minPolarAngle={0}
                    rotateSpeed={0.5}
                />

                {floorArray.map(floorIdx => (
                    <group key={floorIdx} position={[0, floorIdx * wallHeight, 0]}>
                        {layout.rooms.map((room, idx) => {
                            const w = positions[idx].w;
                            const d = positions[idx].d;
                            const x = positions[idx].x - centerX;
                            const z = positions[idx].z - centerZ;

                            return (
                                <group key={`${floorIdx}-${idx}`} position={[x, wallHeight / 2, z]}>
                                    {/* Holographic Wireframe Block */}
                                    <mesh>
                                        <boxGeometry args={[w, wallHeight, d]} />
                                        <meshBasicMaterial
                                            color="#00eaff"
                                            wireframe
                                            transparent
                                            opacity={0.8}
                                        />
                                    </mesh>

                                    {/* Spatial Fill (Translucent cyan glow) */}
                                    <mesh>
                                        <boxGeometry args={[w * 0.99, wallHeight * 0.99, d * 0.99]} />
                                        <meshStandardMaterial
                                            color="#006688"
                                            transparent
                                            opacity={0.15}
                                            emissive="#00eaff"
                                            emissiveIntensity={0.2}
                                        />
                                    </mesh>

                                    {/* Floating 3D Label */}
                                    {floorIdx === floors - 1 && (
                                        <Html position={[0, wallHeight / 2 + 1, 0]} center distanceFactor={25}>
                                            <div style={{
                                                color: '#00eaff',
                                                fontSize: '11px',
                                                fontWeight: 900,
                                                textTransform: 'uppercase',
                                                letterSpacing: '1.5px',
                                                whiteSpace: 'nowrap',
                                                pointerEvents: 'none',
                                                textShadow: '0 0 10px rgba(0,234,255,0.8)'
                                            }}>
                                                {room.name}
                                                <div style={{ fontSize: '9px', opacity: 0.6, textAlign: 'center' }}>
                                                    {room.width_ft * room.length_ft} FT²
                                                </div>
                                            </div>
                                        </Html>
                                    )}
                                </group>
                            );
                        })}
                    </group>
                ))}

                <Environment preset="night" />
            </Canvas>

            {/* UI Overlay Labels */}
            <div style={{ position: 'absolute', top: 32, left: 32, display: 'flex', gap: '12px' }}>
                <div style={{ background: '#00eaff', color: '#000', padding: '6px 14px', borderRadius: '12px', fontSize: '11px', fontWeight: 900, boxShadow: '0 0 20px rgba(0,234,255,0.4)' }}>HOLOGRAPHIC MODE</div>
                <div style={{ background: 'rgba(7,13,31,0.8)', border: '1px solid #00eaff', color: '#00eaff', padding: '6px 14px', borderRadius: '12px', fontSize: '11px', fontWeight: 700 }}>ISOMETRIC PROJECTION</div>
            </div>

            <div style={{ position: 'absolute', bottom: 32, left: 32, color: 'rgba(0,234,255,0.5)', fontSize: '12px', fontWeight: 800, letterSpacing: '2px' }}>
                PROJECT: CONSTRUCTIQ-ALPHA-v2.0
            </div>
        </div>
    );
};

export default HolographicViewer;
