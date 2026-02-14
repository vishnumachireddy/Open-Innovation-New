import { useState, useMemo, useEffect, useCallback } from 'react'
import MapComponent from './components/MapComponent'
import DraftingEngine from './components/DraftingEngine'
import Blueprint3DWrapper from './components/Blueprint3DWrapper'
import AIBlueprint from './components/AIBlueprint'
import LiveDraftingEngine from './components/LiveDraftingEngine'
import HolographicViewer from './components/HolographicViewer'
import BlueprintEngine from './components/BlueprintEngine'
import axios from 'axios'
import {
    Ruler, Calculator, Home, Hammer, Banknote, Layers, Box, FileText,
    Menu, X, ChevronRight, TrendingUp, Package, Shield, Info, Download,
    User, LogOut, Settings as SettingsIcon, Globe, Sparkles, Lock
} from 'lucide-react'

// --- Restoration: Shared Components ---

const StatCard = ({ title, value, icon: Icon, color, trend }) => (
    <div style={{
        background: 'white', padding: '24px', borderRadius: '20px',
        boxShadow: '0 4px 20px rgba(0,0,0,0.03)', border: '1px solid #f1f5f9',
        display: 'flex', flexDirection: 'column', gap: '12px', transition: 'transform 0.2s',
        cursor: 'default'
    }} onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-4px)'}
        onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ padding: '10px', borderRadius: '12px', background: `${color}15`, color: color }}>
                <Icon size={24} />
            </div>
            {trend && <span style={{ fontSize: '12px', color: '#10b981', fontWeight: 600, background: '#f0fdf4', padding: '4px 8px', borderRadius: '20px' }}>{trend}</span>}
        </div>
        <div>
            <div style={{ fontSize: '14px', color: '#64748b', fontWeight: 500 }}>{title}</div>
            <div style={{ fontSize: '24px', fontWeight: 800, color: '#0f172a', marginTop: '4px' }}>{value}</div>
        </div>
    </div>
);

const MaterialCard = ({ name, amount, unit, icon, color }) => (
    <div style={{
        background: 'white', padding: '20px', borderRadius: '16px',
        border: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', gap: '16px'
    }}>
        <div style={{ fontSize: '24px' }}>{icon}</div>
        <div style={{ flex: 1 }}>
            <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{name}</div>
            <div style={{ fontSize: '18px', fontWeight: 700, color: '#0f172a' }}>{amount} <span style={{ fontSize: '12px', color: '#94a3b8' }}>{unit}</span></div>
        </div>
        <div style={{ width: '4px', height: '32px', borderRadius: '2px', background: color }}></div>
    </div>
);

// --- Shared Components ---

const ThreeDLegend = ({ rooms }) => (
    <div style={{
        position: 'absolute', top: 24, right: 24, background: 'rgba(15,23,42,0.8)',
        padding: '20px', borderRadius: '20px', backdropFilter: 'blur(10px)',
        border: '1px solid rgba(255,255,255,0.1)', color: 'white', width: '200px',
        zIndex: 100
    }}>
        <div style={{ fontSize: '11px', fontWeight: 800, color: '#3b82f6', textTransform: 'uppercase', marginBottom: '12px', letterSpacing: '1px' }}>Legend</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {rooms.map((room, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px' }}>
                    <div style={{ width: 12, height: 12, borderRadius: '4px', background: room.color }}></div>
                    <span style={{ fontWeight: 500 }}>{room.name}</span>
                </div>
            ))}
        </div>
    </div>
);

const LoadingOverlay = () => (
    <div style={{
        position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.4)',
        backdropFilter: 'blur(12px)', zIndex: 9999, display: 'flex',
        alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '20px'
    }}>
        <div style={{
            width: '60px', height: '60px', border: '4px solid #3b82f6',
            borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite'
        }}></div>
        <div style={{ color: 'white', fontWeight: 700, fontSize: '18px', letterSpacing: '1px' }}>PROCESSING SITE DATA...</div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
);
function App() {
    const [polygonCoords, setPolygonCoords] = useState([]);
    const [projectData, setProjectData] = useState(null);
    const [sketchData, setSketchData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [activeTab, setActiveTab] = useState('dashboard');
    const [numFloors, setNumFloors] = useState(1);
    const [user, setUser] = useState(null);
    const [showAuth, setShowAuth] = useState(false);
    const [projectStage, setProjectStage] = useState(0); // 0: Start, 1: Boundary, 2: Estimation, 3: Blueprint, 4: 3D/Design

    const handleSketchAnalysis = (data) => {
        setSketchData(data);
        // Feed into existing engine structure
        setProjectData({
            layout_plan: {
                rooms: data.rooms,
                bhk_type: data.metrics.detected_rooms > 3 ? "Luxury 4BHK" : "Premium 3BHK",
                efficiency_ratio: 0.82
            },
            cost_estimate: {
                total_estimated_cost: data.metrics.total_area_sqft * 2200,
                material_cost: data.metrics.total_area_sqft * 1400,
                labor_cost: data.metrics.total_area_sqft * 500,
                finishing_cost: data.metrics.total_area_sqft * 300
            },
            material_estimate: {
                cement_bags: Math.round(data.metrics.total_area_sqft * 0.4),
                steel_kg: Math.round(data.metrics.total_area_sqft * 4),
                bricks_count: Math.round(data.metrics.total_area_sqft * 20),
                sand_tons: Math.round(data.metrics.total_area_sqft * 0.05),
                aggregate_tons: Math.round(data.metrics.total_area_sqft * 0.03),
                paint_liters: Math.round(data.metrics.total_area_sqft * 0.15)
            },
            area_metrics: {
                buildable_area_sqft: data.metrics.total_area_sqft
            }
        });
        setProjectStage(2); // Estimation generated from sketch
        setActiveTab('3d_semantic');
    };

    const handlePolygonComplete = useCallback((coords) => {
        if (JSON.stringify(coords) !== JSON.stringify(polygonCoords)) {
            setPolygonCoords(coords);
            if (coords.length >= 3 && projectStage < 1) setProjectStage(1);
        }
    }, [polygonCoords, projectStage]);

    const generatePlan = async () => {
        if (polygonCoords.length < 3) return alert("Select site boundary on the map first.");
        setLoading(true);
        try {
            const response = await axios.post('http://localhost:8000/api/generate-plan', {
                coordinates: polygonCoords,
                floors: numFloors
            });
            setProjectData(response.data);
            setProjectStage(2);
            setActiveTab('analysis');
        } catch (error) {
            alert("Connection error. Is backend server reachable?");
        } finally {
            setLoading(false);
        }
    };

    const exportPDF = () => alert("Preparing high-fidelity PDF report...");

    const resetProject = () => {
        setPolygonCoords([]);
        setProjectData(null);
        setProjectStage(0);
        setActiveTab('dashboard');
        setNumFloors(1);
    };

    const navItems = [
        { id: 'dashboard', label: 'Overview', icon: Home, stage: 0 },
        { id: 'map', label: 'Site Boundary', icon: Globe, stage: 0 },
        { id: 'sketch', label: 'AI Sketch', icon: Sparkles, stage: 0 },
        { id: 'analysis', label: 'BOQ Analysis', icon: Calculator, stage: 2 },
        { id: '3d_semantic', label: 'Drafting Console', icon: Sparkles, stage: 2 },
        { id: '3d', label: '3D Drafting', icon: Box, stage: 2 },
        { id: 'hologram', label: '3D Hologram', icon: Sparkles, stage: 2 },
        { id: '2d_blueprint', label: '2D Drafting', icon: Ruler, stage: 2 },
        { id: 'blueprint3d', label: 'Blueprint 3D', icon: Layers, stage: 2 },
        { id: 'reports', label: 'Exports', icon: FileText, stage: 2 },
    ];

    const styles = {
        app: { display: 'flex', height: '100vh', width: '100vw', background: '#f8fafc', overflow: 'hidden', fontFamily: "'Outfit', sans-serif" },
        sidebar: { width: 280, background: '#0f172a', padding: '32px 20px', display: 'flex', flexDirection: 'column', gap: '40px' },
        main: { flex: 1, padding: '40px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '32px' },
        navLink: (active, disabled) => ({
            display: 'flex', alignItems: 'center', gap: '16px', padding: '14px 20px', borderRadius: '14px',
            background: active ? '#3b82f6' : 'transparent', color: active ? 'white' : (disabled ? '#334155' : '#94a3b8'),
            cursor: disabled ? 'not-allowed' : 'pointer', border: 'none', transition: 'all 0.2s', fontWeight: 600, fontSize: '15px',
            position: 'relative', overflow: 'hidden'
        }),
        header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
        card: { background: 'white', borderRadius: '24px', padding: '32px', boxShadow: '0 4px 24px rgba(0,0,0,0.04)', border: '1px solid #f1f5f9' },
        hero: {
            background: 'linear-gradient(135deg, #3b82f6 0%, #1e40af 100%)',
            borderRadius: '24px', padding: '40px', color: 'white', position: 'relative', overflow: 'hidden'
        }
    };

    return (
        <div style={styles.app}>
            <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
            {loading && <LoadingOverlay />}

            <aside style={styles.sidebar}>
                <div style={{ color: 'white', display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ background: '#3b82f6', width: 40, height: 40, borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Hammer size={24} />
                    </div>
                    <span style={{ fontSize: '22px', fontWeight: 800 }}>ConstructIQ</span>
                </div>

                <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {navItems.map(item => {
                        const disabled = projectStage < item.stage;
                        return (
                            <button
                                key={item.id}
                                disabled={disabled}
                                onClick={() => setActiveTab(item.id)}
                                style={styles.navLink(activeTab === item.id, disabled)}
                            >
                                <item.icon size={20} />
                                {item.label}
                                {disabled && <Lock size={12} style={{ marginLeft: 'auto', opacity: 0.5 }} />}
                            </button>
                        );
                    })}
                </nav>

                <div style={{ marginTop: 'auto', padding: '20px', background: '#1e293b', borderRadius: '20px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>JD</div>
                    <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '12px', fontWeight: 700, color: 'white' }}>Jane Doe</div>
                        <div style={{ fontSize: '10px', color: '#94a3b8' }}>Pro Architect</div>
                    </div>
                    <SettingsIcon size={18} color="#94a3b8" />
                </div>
            </aside>

            <main style={styles.main}>
                <header style={styles.header}>
                    <div>
                        <div style={{ color: '#64748b', fontSize: '14px', fontWeight: 500 }}>Welcome back, Jane</div>
                        <h1 style={{ margin: '4px 0 0', fontSize: '28px', fontWeight: 800, color: '#0f172a' }}>{navItems.find(n => n.id === activeTab)?.label}</h1>
                    </div>
                    <div style={{ display: 'flex', gap: '16px' }}>
                        <button onClick={resetProject} style={{ padding: '12px 24px', borderRadius: '14px', border: '1px solid #e2e8f0', background: 'white', fontWeight: 600, cursor: 'pointer' }}>New Project</button>
                        <button onClick={() => setShowAuth(true)} style={{ padding: '12px 24px', borderRadius: '14px', border: 'none', background: '#3b82f6', color: 'white', fontWeight: 700, cursor: 'pointer', boxShadow: '0 8px 20px rgba(59,130,246,0.3)' }}>Login Console</button>
                    </div>
                </header>

                <div style={{ flex: 1 }}>
                    {activeTab === 'dashboard' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
                            <div style={styles.hero}>
                                <div style={{ position: 'relative', zIndex: 1 }}>
                                    <h2 style={{ fontSize: '32px', fontWeight: 800, margin: '0 0 12px' }}>Design the Future of Living</h2>
                                    <p style={{ opacity: 0.9, maxWidth: '480px', lineHeight: '1.6', marginBottom: '24px' }}>
                                        Start your next infrastructure project by identifying site boundaries on the map.
                                        Our AI engine will calculate multi-floor BOQ and materials in real-time.
                                    </p>
                                    <button onClick={() => setActiveTab('map')} style={{ padding: '12px 28px', borderRadius: '14px', background: 'white', color: '#3b82f6', border: 'none', fontWeight: 700, cursor: 'pointer' }}>Start Mapping</button>
                                </div>
                                <div style={{ position: 'absolute', right: '-40px', bottom: '-40px', opacity: 0.2 }}>
                                    <div style={{ width: 300, height: 300, background: 'rgba(255,255,255,0.4)', borderRadius: '50%' }}></div>
                                </div>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '24px' }}>
                                <StatCard title="Active Projects" value="12" icon={Layers} color="#3b82f6" trend="+2.4%" />
                                <StatCard title="Est. Savings" value="₹2.4M" icon={Banknote} color="#10b981" />
                                <StatCard title="Avg. Efficiency" value="84.2%" icon={TrendingUp} color="#f59e0b" />
                                <StatCard title="Safety Index" value="9.8/10" icon={Shield} color="#8b5cf6" />
                            </div>
                        </div>
                    )}

                    {activeTab === 'map' && (
                        <div style={{ height: 'calc(100vh - 250px)', display: 'grid', gridTemplateColumns: '1fr 320px', gap: '32px' }}>
                            <div style={{ background: '#e2e8f0', borderRadius: '32px', overflow: 'hidden', border: '8px solid white', boxShadow: '0 20px 40px rgba(0,0,0,0.05)', position: 'relative' }}>
                                <MapComponent onPolygonComplete={handlePolygonComplete} />
                                {polygonCoords.length > 0 && (
                                    <div style={{ position: 'absolute', bottom: 32, left: '50%', transform: 'translateX(-50%)', background: 'white', padding: '24px', borderRadius: '24px', boxShadow: '0 20px 50px rgba(0,0,0,0.2)', display: 'flex', gap: '24px', alignItems: 'center', zIndex: 1000, border: '1px solid #f1f5f9' }}>
                                        <div>
                                            <div style={{ fontSize: '12px', color: '#64748b', fontWeight: 700, marginBottom: '8px' }}>Storey Count</div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                                <button onClick={() => setNumFloors(Math.max(1, numFloors - 1))} style={{ width: 32, height: 32, borderRadius: '50%', background: '#f1f5f9', border: 'none', cursor: 'pointer' }}>-</button>
                                                <span style={{ fontSize: '18px', fontWeight: 800, width: '20px', textAlign: 'center' }}>{numFloors}</span>
                                                <button onClick={() => setNumFloors(Math.min(10, numFloors + 1))} style={{ width: 32, height: 32, borderRadius: '50%', background: '#f1f5f9', border: 'none', cursor: 'pointer' }}>+</button>
                                            </div>
                                        </div>
                                        <button onClick={generatePlan} style={{ padding: '14px 32px', borderRadius: '16px', border: 'none', background: '#3b82f6', color: 'white', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px' }}>
                                            Build {numFloors}F Plan <ChevronRight size={18} />
                                        </button>
                                    </div>
                                )}
                            </div>
                            <div style={styles.card}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
                                    <Info size={20} color="#3b82f6" />
                                    <h3 style={{ margin: 0 }}>Site Settings</h3>
                                </div>
                                <p style={{ color: '#64748b', lineHeight: '1.6', fontSize: '14px' }}>Identification of land boundaries is required to calculate the buildable area according to local zoning norms.</p>
                                <div style={{ background: '#f8fafc', padding: '20px', borderRadius: '16px', marginTop: '24px' }}>
                                    <div style={{ fontSize: '11px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', marginBottom: '12px' }}>Selected Region</div>
                                    <div style={{ fontSize: '14px', fontWeight: 600 }}>{polygonCoords.length || 0} vertices identified</div>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'sketch' && (
                        <AIBlueprint onAnalysisComplete={handleSketchAnalysis} />
                    )}

                    {activeTab === '3d_semantic' && projectData && (
                        <div style={{ height: 'calc(100vh - 200px)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '32px', overflow: 'hidden' }}>
                            <LiveDraftingEngine layout={projectData.layout_plan} />
                        </div>
                    )}

                    {activeTab === 'analysis' && projectData && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '24px' }}>
                                <StatCard title="Estimated Cost" value={`₹${projectData.cost_estimate.total_estimated_cost.toLocaleString()}`} icon={Banknote} color="#3b82f6" />
                                <StatCard title="Buildable Area" value={`${(projectData.area_metrics.buildable_area_sqft * numFloors).toLocaleString()} sqft`} icon={Ruler} color="#10b981" />
                                <StatCard title="BHK Typology" value={projectData.layout_plan.bhk_type} icon={Home} color="#f59e0b" />
                                <StatCard title="Efficiency" value={`${(projectData.layout_plan.efficiency_ratio * 100).toFixed(1)}%`} icon={TrendingUp} color="#8b5cf6" />
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px' }}>
                                <div style={styles.card}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                                        <h3 style={{ margin: 0 }}>Materials Consumption</h3>
                                        <Package size={20} color="#94a3b8" />
                                    </div>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                                        <MaterialCard name="Cement Bags" amount={projectData.material_estimate.cement_bags.toLocaleString()} unit="bags" icon="🏗️" color="#cbd5e1" />
                                        <MaterialCard name="Reinforcement" amount={projectData.material_estimate.steel_kg.toLocaleString()} unit="kg" icon="⛓️" color="#94a3b8" />
                                        <MaterialCard name="Bricks / Blocks" amount={projectData.material_estimate.bricks_count.toLocaleString()} unit="qty" icon="🧱" color="#f87171" />
                                        <MaterialCard name="Coarse Sand" amount={projectData.material_estimate.sand_tons.toLocaleString()} unit="tons" icon="⌛" color="#fbbf24" />
                                        <MaterialCard name="Aggregates" amount={projectData.material_estimate.aggregate_tons.toLocaleString()} unit="tons" icon="🪨" color="#334155" />
                                        <MaterialCard name="Interior Paint" amount={projectData.material_estimate.paint_liters.toLocaleString()} unit="liters" icon="🎨" color="#3b82f6" />
                                    </div>
                                </div>

                                <div style={styles.card}>
                                    <h3 style={{ margin: '0 0 24px' }}>Cost Breakdown</h3>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                        {[
                                            { label: 'Fundamental Works', value: projectData.cost_estimate.material_cost, color: '#3b82f6' },
                                            { label: 'Skilled Labor', value: projectData.cost_estimate.labor_cost, color: '#10b981' },
                                            { label: 'Finishing Works', value: projectData.cost_estimate.finishing_cost, color: '#f59e0b' }
                                        ].map((item, i) => (
                                            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '16px', background: '#f8fafc', borderRadius: '16px' }}>
                                                <div style={{ width: 40, height: 40, borderRadius: '10px', background: `${item.color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: item.color }}>
                                                    <Banknote size={18} />
                                                </div>
                                                <div style={{ flex: 1 }}>
                                                    <div style={{ fontSize: '13px', fontWeight: 700 }}>{item.label}</div>
                                                    <div style={{ fontSize: '11px', color: '#64748b' }}>Project phase estimate</div>
                                                </div>
                                                <div style={{ fontWeight: 800, fontSize: '15px' }}>₹{item.value.toLocaleString()}</div>
                                            </div>
                                        ))}
                                        <div style={{ marginTop: '12px', padding: '20px', background: '#0f172a', borderRadius: '16px', color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <div style={{ fontWeight: 700 }}>Total (GST Inc.)</div>
                                            <div style={{ fontSize: '20px', fontWeight: 800 }}>₹{projectData.cost_estimate.total_estimated_cost.toLocaleString()}</div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === '3d' && projectData && (
                        <div style={{ height: 'calc(100vh - 200px)', position: 'relative' }}>
                            {/* Master Live Isometric Drafting Engine */}
                            <DraftingEngine layout={projectData.layout_plan} floors={numFloors} />

                            <div style={{ position: 'absolute', top: 24, left: 24, zIndex: 10 }}>
                                <div style={{ background: '#00eaff', color: '#000', padding: '6px 14px', borderRadius: '12px', fontSize: '11px', fontWeight: 900, boxShadow: '0 0 20px rgba(0,234,255,0.4)', marginBottom: '8px', width: 'fit-content' }}>
                                    LIVE DRAFTING ACTIVE
                                </div>
                                <div style={{ background: 'rgba(7,13,31,0.6)', backdropFilter: 'blur(8px)', padding: '10px 16px', borderRadius: '16px', border: '1px solid rgba(0,234,255,0.2)' }}>
                                    <div style={{ color: '#00eaff', fontSize: '16px', fontWeight: 900 }}>Master Technical Draft</div>
                                    <div style={{ color: 'rgba(0,234,255,0.6)', fontSize: '11px', fontWeight: 600 }}>ISOMETRIC • SEQUENTIAL REVEAL • VECTOR</div>
                                </div>
                            </div>

                            <ThreeDLegend rooms={projectData.layout_plan.rooms} />
                        </div>
                    )}

                    {activeTab === 'hologram' && projectData && (
                        <div style={{ height: 'calc(100vh - 200px)', position: 'relative' }}>
                            <HolographicViewer layout={projectData.layout_plan} floors={numFloors} />
                        </div>
                    )}

                    {activeTab === '2d_blueprint' && projectData && (
                        <div style={{ height: 'calc(100vh - 200px)', position: 'relative' }}>
                            <BlueprintEngine layout={projectData.layout_plan} metrics={projectData.area_metrics} />
                        </div>
                    )}



                    {activeTab === 'blueprint3d' && projectData && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                            <div style={{ background: 'linear-gradient(90deg, #3b82f6, #8b5cf6)', padding: '16px 24px', borderRadius: '16px', color: 'white' }}>
                                <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 800 }}>Advanced Interior Designer</h2>
                                <p style={{ margin: '4px 0 0', opacity: 0.9, fontSize: '13px' }}>Modify walls and add assets from the catalog across the blueprint.</p>
                            </div>
                            <Blueprint3DWrapper />
                        </div>
                    )}

                    {activeTab === 'reports' && projectData && (
                        <div style={{ height: 'calc(100vh - 250px)', background: '#fff', borderRadius: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', border: '1px solid #e2e8f0' }}>
                            <div style={{ maxWidth: 460, padding: 40 }}>
                                <div style={{ width: 80, height: 80, background: '#f0f9ff', color: '#0ea5e9', borderRadius: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px' }}>
                                    <FileText size={40} />
                                </div>
                                <h1 style={{ fontSize: '32px', fontWeight: 800, color: '#0f172a', margin: '0 0 16px' }}>Project BOQ Ready</h1>
                                <p style={{ color: '#64748b', lineHeight: '1.6', marginBottom: '32px' }}>
                                    Your comprehensive engineering report with material scaling for {numFloors} floors,
                                    satellite site positioning, and cost indexing is generated.
                                </p>
                                <button onClick={exportPDF} style={{ padding: '16px 40px', borderRadius: '18px', border: 'none', background: '#0f172a', color: 'white', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '12px', margin: '0 auto' }}>
                                    <Download size={20} /> Download PDF Analysis
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                <footer style={{ marginTop: '40px', padding: '24px', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#94a3b8', fontSize: '11px' }}>
                    <div>© 2026 ConstructIQ Engineering Systems. All rights reserved.</div>
                    <div style={{ maxWidth: '600px', textAlign: 'right' }}>
                        ⚠️ **Disclaimer:** AI-assisted estimation only. Final structural design must be verified by a licensed civil engineer.
                        Satellite measurements are approximate. Rates based on average Indian market values.
                    </div>
                </footer>
            </main>

            {showAuth && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000 }}>
                    <div style={{ background: 'white', padding: '48px', borderRadius: '32px', width: 440, boxShadow: '0 25px 60px rgba(0,0,0,0.2)' }}>
                        <h2 style={{ fontSize: '28px', fontWeight: 800, margin: '0 0 8px' }}>Login to Pro Console</h2>
                        <p style={{ color: '#64748b', marginBottom: '32px' }}>Access your saved sites and collaboration tools.</p>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                            <div>
                                <label style={{ fontSize: '13px', fontWeight: 700, color: '#1e293b', display: 'block', marginBottom: '8px' }}>Work Email</label>
                                <input placeholder="name@company.com" style={{ width: '100%', padding: '14px', borderRadius: '14px', border: '1px solid #e2e8f0', background: '#f8fafc' }} />
                            </div>
                            <div>
                                <label style={{ fontSize: '13px', fontWeight: 700, color: '#1e293b', display: 'block', marginBottom: '8px' }}>Security Token</label>
                                <input type="password" placeholder="••••••••" style={{ width: '100%', padding: '14px', borderRadius: '14px', border: '1px solid #e2e8f0', background: '#f8fafc' }} />
                            </div>
                        </div>

                        <div style={{ marginTop: '40px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            <button onClick={() => setShowAuth(false)} style={{ padding: '16px', borderRadius: '16px', border: 'none', background: '#3b82f6', color: 'white', fontWeight: 700, cursor: 'pointer' }}>Sign In to Workspace</button>
                            <button onClick={() => setShowAuth(false)} style={{ padding: '16px', borderRadius: '16px', border: 'none', background: 'transparent', color: '#64748b', fontWeight: 600, cursor: 'pointer' }}>Cancel</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default App;
