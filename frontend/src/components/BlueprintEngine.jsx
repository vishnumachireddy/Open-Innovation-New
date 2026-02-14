import React, { useMemo, useEffect, useState } from 'react';

const BlueprintEngine = ({ layout, metrics }) => {
    const [drawPulse, setDrawPulse] = useState(0);

    useEffect(() => {
        // Trigger redrafting when layout changes
        setDrawPulse(prev => prev + 1);
    }, [layout]);

    const { rooms, boundary, scale, offset } = useMemo(() => {
        if (!layout || !layout.rooms) return { rooms: [], boundary: null, scale: 1, offset: { x: 0, y: 0 } };

        const padding = 60;
        const width = 800; // SVG Internal Width
        const height = 600; // SVG Internal Height

        // Calc Bounding Box in Feet
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        const posRooms = [];
        let curX = 0, curY = 0, rowMaxY = 0;
        const cols = 2; // Simple grid layout matching Simple3DViewer

        layout.rooms.forEach((room, idx) => {
            const w = room.width_ft;
            const h = room.length_ft;
            const col = idx % cols;
            if (col === 0 && idx > 0) {
                curY += rowMaxY + 4;
                rowMaxY = 0;
                curX = 0;
            }
            const x = curX;
            const y = curY;
            posRooms.push({ ...room, x, y, w, h });

            minX = Math.min(minX, x);
            minY = Math.min(minY, y);
            maxX = Math.max(maxX, x + w);
            maxY = Math.max(maxY, y + h);

            curX += w + 4;
            rowMaxY = Math.max(rowMaxY, h);
        });

        const plotW = maxX - minX;
        const plotH = maxY - minY;

        const scaleX = (width - padding * 2) / plotW;
        const scaleY = (height - padding * 2) / plotH;
        const finalScale = Math.min(scaleX, scaleY);

        const centerOffsetX = (width - plotW * finalScale) / 2;
        const centerOffsetY = (height - plotH * finalScale) / 2;

        return {
            rooms: posRooms,
            boundary: { w: plotW, h: plotH },
            scale: finalScale,
            offset: { x: centerOffsetX, y: centerOffsetY }
        };
    }, [layout]);

    if (!layout) return null;

    return (
        <div style={{ width: '100%', height: '100%', background: '#0b1220', borderRadius: '32px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.1)', position: 'relative' }}>
            <svg viewBox="0 0 800 600" style={{ width: '100%', height: '100%' }}>
                <defs>
                    <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                        <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
                    </pattern>
                    <style>{`
                        @keyframes draft {
                            from { stroke-dashoffset: 1000; }
                            to { stroke-dashoffset: 0; }
                        }
                        .wall {
                            stroke-dasharray: 1000;
                            stroke-dashoffset: 1000;
                            animation: draft 2s cubic-bezier(0.4, 0, 0.2, 1) forwards;
                        }
                        .dim {
                            font-family: 'Inter', system-ui, sans-serif;
                            font-size: 10px;
                            fill: rgba(255,255,255,0.4);
                            font-weight: 500;
                        }
                        .room-label {
                            font-family: 'Inter', system-ui, sans-serif;
                            font-weight: 800;
                            fill: white;
                            text-transform: uppercase;
                            letter-spacing: 1.5px;
                        }
                    `}</style>
                </defs>

                <rect width="800" height="600" fill="url(#grid)" />

                <g transform={`translate(${offset.x}, ${offset.y}) scale(${scale})`}>
                    {/* Plot Boundary */}
                    <rect
                        x="-2" y="-2"
                        width={boundary.w + 4} height={boundary.h + 4}
                        fill="none" stroke="rgba(0, 255, 255, 0.2)"
                        strokeWidth="0.5" strokeDasharray="2,2"
                    />

                    {rooms.map((room, i) => (
                        <g key={`${drawPulse}-${i}`}>
                            {/* Exterior Wall Shadow/Fill */}
                            <rect
                                x={room.x} y={room.y} width={room.w} height={room.h}
                                fill="rgba(255,255,255,0.02)"
                            />

                            {/* Wall Drafting */}
                            <rect
                                x={room.x} y={room.y} width={room.w} height={room.h}
                                fill="none"
                                stroke="white"
                                strokeWidth="0.8"
                                className="wall"
                                style={{ animationDelay: `${i * 0.2}s` }}
                            />

                            {/* Door Markers (Simplified Arc) */}
                            <path
                                d={`M ${room.x + 1} ${room.y} A 3 3 0 0 1 ${room.x + 4} ${room.y - 3}`}
                                fill="none" stroke="#00ffff" strokeWidth="0.3"
                                style={{ opacity: 0.6 }}
                            />

                            {/* Labels */}
                            <text
                                x={room.x + room.w / 2} y={room.y + room.h / 2 - 1}
                                textAnchor="middle" className="room-label" style={{ fontSize: '3px' }}
                            >
                                {room.name}
                            </text>
                            <text
                                x={room.x + room.w / 2} y={room.y + room.h / 2 + 2}
                                textAnchor="middle" style={{ fill: 'rgba(255,255,255,0.5)', fontSize: '2px', fontWeight: 600 }}
                            >
                                {room.width_ft * room.length_ft} SQ FT
                            </text>

                            {/* Dimension Lines */}
                            <g style={{ opacity: 0.3 }}>
                                <line x1={room.x} y1={room.y + room.h + 1.5} x2={room.x + room.w} y2={room.y + room.h + 1.5} stroke="white" strokeWidth="0.1" />
                                <text x={room.x + room.w / 2} y={room.y + room.h + 3} textAnchor="middle" style={{ fill: 'white', fontSize: '1.5px' }}>{room.width_ft}'</text>
                            </g>
                        </g>
                    ))}
                </g>

                {/* Compass & Info */}
                <g transform="translate(740, 60)">
                    <circle r="20" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
                    <text y="-25" textAnchor="middle" fill="white" style={{ fontSize: '10px', fontWeight: 800 }}>N</text>
                    <path d="M 0 -15 L 5 5 L 0 0 L -5 5 Z" fill="#00ffff" />
                </g>

                <text x="40" y="560" fill="rgba(255,255,255,0.5)" style={{ fontSize: '12px', fontWeight: 700 }}>
                    SCALE 1:100 | REVISION A.01
                </text>
            </svg>

            <div style={{ position: 'absolute', top: 32, left: 32, display: 'flex', gap: '8px' }}>
                <div style={{ background: '#00ffff', color: '#000', padding: '6px 14px', borderRadius: '10px', fontSize: '11px', fontWeight: 900 }}>AUTODRAFT ACTIVE</div>
                <div style={{ background: 'rgba(255,255,255,0.1)', color: '#fff', padding: '6px 14px', borderRadius: '10px', fontSize: '11px', fontWeight: 700, border: '1px solid rgba(255,255,255,0.2)' }}>2D TECHNICAL</div>
            </div>
        </div>
    );
};

export default BlueprintEngine;
