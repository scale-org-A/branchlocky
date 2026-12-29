import React, { useState, useEffect } from 'react';
import { Upload, Settings, CheckCircle2, AlertCircle, Loader2, Download, FileArchive, RefreshCw } from 'lucide-react';

export default function BranchlockObfuscator() {
    const [activeTab, setActiveTab] = useState('upload');
    const [uploadedFile, setUploadedFile] = useState(null);
    const [uploadedFileId, setUploadedFileId] = useState(null);
    const [result, setResult] = useState(null);
    const [dragActive, setDragActive] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);

    const [settings, setSettings] = useState({
        demo: false,
        android: false,
        debug_mode: false,
        remove_empty_directories: true,
        no_watermark: false,
        no_compress: false,
        disable_class_limit: false,
        load_inner_jars: true,
        name_iterator: 'alphanumeric',
        target_version: 61,
        random_seed: '',
    });

    const [tasks, setTasks] = useState({
        references: false,
        string_encryption: { enabled: false, min_length: 0 },
        flow_obfuscation: { enabled: false, coverage: 50 },
        number_obfuscation: { enabled: false, min_value: 0 },
        signature_obfuscation: false,
        reflection_obfuscation: false,
        crash_tools: false,
        watermark: false,
        demo_watermark: false,
    });

    const [ranges, setRanges] = useState({
        include: '',
        exclude: 'my/custom/package/**,ezylang/**,samjakob/**,org/jetbrains/**,me/fergs/bstats/**,me/fergs/commandapi/**,me/tofaa/entitylib/**,gg/**,bombs/**,extensions/**,me/fergs/packages/**,com/**,org/**,me/fergs/enchantpackage2/managers/BlockChangeManager',
        libraries: '',
    });

    useEffect(() => {
        const generateSeed = () => Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
        setSettings(prev => ({ ...prev, random_seed: generateSeed() }));
    }, []);

    const generateNewSeed = () => {
        const newSeed = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
        setSettings(prev => ({ ...prev, random_seed: newSeed }));
    };

    const handleDrag = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(e.type !== 'dragleave');
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
        if (e.dataTransfer.files[0]?.name.endsWith('.jar')) {
            setUploadedFile(e.dataTransfer.files[0]);
        }
    };

    const uploadJar = async () => {
        if (!uploadedFile) return;
        setIsUploading(true);
        const formData = new FormData();
        formData.append('jarFile', uploadedFile);
        try {
            const response = await fetch('/upload', { method: 'POST', body: formData });
            const data = await response.json();
            if (response.ok) {
                setUploadedFileId(data.fileId);
                setResult({ type: 'success', message: 'JAR uploaded successfully!' });
                setTimeout(() => setResult(null), 3000);
            }
        } catch (error) {
            setResult({ type: 'error', message: 'Upload failed: ' + error.message });
        }
        setIsUploading(false);
    };

    const obfuscateJar = async () => {
        if (!uploadedFileId) {
            setResult({ type: 'error', message: 'Please upload a JAR first' });
            return;
        }
        setIsProcessing(true);
        const options = {
            ...settings,
            include: ranges.include.split(',').map(s => s.trim()).filter(s => s),
            exclude: ranges.exclude.split(',').map(s => s.trim()).filter(s => s),
            libraries: ranges.libraries.split(',').map(s => s.trim()).filter(s => s),
            tasks: {},
        };
        Object.keys(tasks).forEach(key => {
            const task = tasks[key];
            if (typeof task === 'boolean' && task) {
                options.tasks[key] = { enabled: true };
            } else if (typeof task === 'object' && task.enabled) {
                options.tasks[key] = task;
            }
        });
        try {
            const response = await fetch('/obfuscate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ fileId: uploadedFileId, options }),
            });
            const data = await response.json();
            if (response.ok && data.success) {
                setResult({
                    type: 'success',
                    message: 'Obfuscation completed!',
                    downloadUrl: `/download/${data.outputFile}`,
                    logs: data.stdout || data.stderr,
                });
            } else {
                setResult({ type: 'error', message: data.error || 'Failed' });
            }
        } catch (error) {
            setResult({ type: 'error', message: 'Error: ' + error.message });
        }
        setIsProcessing(false);
    };

    const Tab = ({ id, label, icon: Icon }) => (
        <button onClick={() => setActiveTab(id)} className={`flex items-center gap-2 px-6 py-2 rounded-full font-semibold transition-all ${activeTab === id ? 'bg-purple-600 text-white shadow-lg' : 'text-gray-300 hover:text-white'}`}>
            <Icon size={18} /> {label}
        </button>
    );

    const Checkbox = ({ id, label, checked, onChange, tooltip }) => (
        <div onClick={() => document.getElementById(id).click()} title={tooltip} className={`flex items-center gap-3 px-4 py-3 rounded-lg cursor-pointer transition-all border-l-4 ${checked ? 'bg-purple-600/30 border-purple-400' : 'bg-purple-900/20 border-transparent hover:bg-purple-900/40'}`}>
            <div className={`w-5 h-5 rounded transition-all ${checked ? 'bg-purple-500' : 'bg-purple-900'}`}>{checked && <CheckCircle2 size={20} className="text-white -m-2.5" />}</div>
            <input id={id} type="checkbox" checked={checked} onChange={onChange} className="hidden" />
            <span className={`font-medium transition ${checked ? 'text-purple-300' : 'text-gray-300'}`}>{label}</span>
        </div>
    );

    return (
        <div style={{ background: 'linear-gradient(135deg, rgb(43,2,56), rgb(68,17,84), rgb(95,40,113))' }} className="min-h-screen p-8">
            <div className="max-w-5xl mx-auto">
                <div className="text-center mb-12">
                    <div className="flex items-center justify-center gap-3 mb-4">
                        <FileArchive size={40} style={{ color: '#9C73A9' }} />
                        <h1 className="text-5xl font-bold" style={{ color: '#9C73A9' }}>Branchlock Obfuscator</h1>
                    </div>
                    <p className="text-gray-400">Professional JAR obfuscation</p>
                </div>

                {result && result.type !== 'processing' && (
                    <div className={`mb-6 p-4 rounded-xl flex gap-3 ${result.type === 'success' ? 'bg-green-900/30 border border-green-600/50' : 'bg-red-900/30 border border-red-600/50'}`}>
                        {result.type === 'success' ? <CheckCircle2 size={20} className="text-green-400" /> : <AlertCircle size={20} className="text-red-400" />}
                        <div className="flex-1">
                            <p className={result.type === 'success' ? 'text-green-300' : 'text-red-300'}>{result.message}</p>
                            {result.downloadUrl && <a href={result.downloadUrl} download className="inline-block mt-2 px-6 py-2 bg-gradient-to-r from-green-600 to-green-700 rounded-full text-white font-semibold hover:shadow-lg transition"><Download size={16} className="inline mr-2" />Download</a>}
                        </div>
                    </div>
                )}

                <div style={{ background: 'rgba(68,17,84,0.4)', borderColor: 'rgba(124,73,141,0.3)' }} className="flex gap-2 mb-8 p-2 rounded-full border">
                    <Tab id="upload" label="Upload" icon={Upload} />
                    <Tab id="settings" label="Settings" icon={Settings} />
                    <Tab id="tasks" label="Tasks" icon={CheckCircle2} />
                    <Tab id="ranges" label="Ranges" icon={AlertCircle} />
                </div>

                <div style={{ background: 'rgba(68,17,84,0.3)', borderColor: 'rgba(124,73,141,0.3)' }} className="rounded-2xl border p-8">
                    {activeTab === 'upload' && (
                        <div className="space-y-6">
                            <h2 className="text-2xl font-bold text-white">Upload JAR</h2>
                            <div onDragEnter={handleDrag} onDragLeave={handleDrag} onDragOver={handleDrag} onDrop={handleDrop} style={{ borderColor: dragActive ? '#9C73A9' : '#7C498D', background: dragActive ? 'rgba(156,115,169,0.1)' : 'rgba(95,40,113,0.1)' }} className="border-3 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all">
                                <FileArchive size={48} style={{ color: '#9C73A9' }} className="mx-auto mb-4" />
                                <h3 className="text-xl font-semibold text-white mb-2">Drop JAR here</h3>
                                <p className="text-gray-400 mb-4">or click to browse</p>
                                <input type="file" accept=".jar" onChange={(e) => e.target.files[0] && setUploadedFile(e.target.files[0])} className="hidden" id="fileInput" />
                                <label htmlFor="fileInput" className="inline-block px-6 py-2 rounded-full font-semibold cursor-pointer transition-all" style={{ background: 'linear-gradient(135deg, #7C498D, #5F2871)', color: 'white' }}>Choose File</label>
                            </div>
                            {uploadedFile && <div className="bg-purple-900/30 rounded-lg p-4 flex justify-between items-center border" style={{ borderColor: 'rgba(124,73,141,0.5)' }}><div><p className="text-white font-medium">{uploadedFile.name}</p><p className="text-gray-400 text-sm">{(uploadedFile.size / 1024 / 1024).toFixed(2)} MB</p></div><button onClick={() => setUploadedFile(null)} className="text-red-400 hover:text-red-500 text-xl">✕</button></div>}
                            <button onClick={uploadJar} disabled={!uploadedFile || isUploading} className="w-full py-3 rounded-full font-semibold text-white transition-all disabled:opacity-50" style={{ background: 'linear-gradient(135deg, #7C498D, #5F2871)' }}>{isUploading ? <>Uploading...</> : <>Upload JAR</>}</button>
                        </div>
                    )}

                    {activeTab === 'settings' && (
                        <div className="space-y-6">
                            <h2 className="text-2xl font-bold text-white">Settings</h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <Checkbox id="demo" label="Demo Mode" checked={settings.demo} onChange={(e) => setSettings({...settings, demo: e.target.checked})} />
                                <Checkbox id="android" label="Android Project" checked={settings.android} onChange={(e) => setSettings({...settings, android: e.target.checked})} />
                                <Checkbox id="debug_mode" label="Debug Mode" checked={settings.debug_mode} onChange={(e) => setSettings({...settings, debug_mode: e.target.checked})} />
                                <Checkbox id="no_compress" label="No Compress" checked={settings.no_compress} onChange={(e) => setSettings({...settings, no_compress: e.target.checked})} />
                                <Checkbox id="remove_empty_directories" label="Remove Empty Directories" checked={settings.remove_empty_directories} onChange={(e) => setSettings({...settings, remove_empty_directories: e.target.checked})} />
                                <Checkbox id="no_watermark" label="No Watermark" checked={settings.no_watermark} onChange={(e) => setSettings({...settings, no_watermark: e.target.checked})} />
                                <Checkbox id="disable_class_limit" label="Disable Class Limit" checked={settings.disable_class_limit} onChange={(e) => setSettings({...settings, disable_class_limit: e.target.checked})} />
                                <Checkbox id="load_inner_jars" label="Load Inner JARs" checked={settings.load_inner_jars} onChange={(e) => setSettings({...settings, load_inner_jars: e.target.checked})} />
                            </div>
                            <div className="pt-6 border-t" style={{ borderColor: 'rgba(124,73,141,0.3)' }}>
                                <label className="block text-sm font-semibold mb-2" style={{ color: '#9C73A9' }}>Random Seed</label>
                                <div className="flex gap-2">
                                    <input type="text" value={settings.random_seed} onChange={(e) => setSettings({...settings, random_seed: e.target.value})} className="flex-1 p-3 rounded-lg font-mono text-sm" style={{ background: 'rgba(95,40,113,0.5)', color: 'white', border: '1px solid rgba(124,73,141,0.5)' }} />
                                    <button onClick={generateNewSeed} className="px-4 py-3 rounded-full text-white transition" style={{ background: 'linear-gradient(135deg, #7C498D, #5F2871)' }}><RefreshCw size={16} /></button>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'tasks' && (
                        <div className="space-y-6">
                            <h2 className="text-2xl font-bold text-white">Tasks</h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <Checkbox id="references" label="References Obfuscation" checked={tasks.references} onChange={(e) => setTasks({...tasks, references: e.target.checked})} />
                                <div><Checkbox id="string_encryption" label="String Encryption" checked={tasks.string_encryption.enabled} onChange={(e) => setTasks({...tasks, string_encryption: {...tasks.string_encryption, enabled: e.target.checked}})} />{tasks.string_encryption.enabled && <div className="ml-6 mt-3 p-3 rounded-lg border" style={{ background: 'rgba(95,40,113,0.2)', borderColor: 'rgba(124,73,141,0.5)' }}><label className="text-sm font-medium block mb-2" style={{ color: '#9C73A9' }}>Min Length</label><input type="number" value={tasks.string_encryption.min_length} onChange={(e) => setTasks({...tasks, string_encryption: {...tasks.string_encryption, min_length: parseInt(e.target.value)}})} className="w-full p-2 rounded text-sm" style={{ background: 'rgba(95,40,113,0.5)', color: 'white', border: '1px solid rgba(124,73,141,0.5)' }} /></div>}</div>
                                <div><Checkbox id="flow_obfuscation" label="Flow Obfuscation" checked={tasks.flow_obfuscation.enabled} onChange={(e) => setTasks({...tasks, flow_obfuscation: {...tasks.flow_obfuscation, enabled: e.target.checked}})} />{tasks.flow_obfuscation.enabled && <div className="ml-6 mt-3 p-3 rounded-lg border" style={{ background: 'rgba(95,40,113,0.2)', borderColor: 'rgba(124,73,141,0.5)' }}><label className="text-sm font-medium block mb-2" style={{ color: '#9C73A9' }}>Coverage (%)</label><input type="number" value={tasks.flow_obfuscation.coverage} onChange={(e) => setTasks({...tasks, flow_obfuscation: {...tasks.flow_obfuscation, coverage: parseInt(e.target.value)}})} min="0" max="100" className="w-full p-2 rounded text-sm" style={{ background: 'rgba(95,40,113,0.5)', color: 'white', border: '1px solid rgba(124,73,141,0.5)' }} /></div>}</div>
                                <div><Checkbox id="number_obfuscation" label="Number Obfuscation" checked={tasks.number_obfuscation.enabled} onChange={(e) => setTasks({...tasks, number_obfuscation: {...tasks.number_obfuscation, enabled: e.target.checked}})} />{tasks.number_obfuscation.enabled && <div className="ml-6 mt-3 p-3 rounded-lg border" style={{ background: 'rgba(95,40,113,0.2)', borderColor: 'rgba(124,73,141,0.5)' }}><label className="text-sm font-medium block mb-2" style={{ color: '#9C73A9' }}>Min Value</label><input type="number" value={tasks.number_obfuscation.min_value} onChange={(e) => setTasks({...tasks, number_obfuscation: {...tasks.number_obfuscation, min_value: parseInt(e.target.value)}})} className="w-full p-2 rounded text-sm" style={{ background: 'rgba(95,40,113,0.5)', color: 'white', border: '1px solid rgba(124,73,141,0.5)' }} /></div>}</div>
                                <Checkbox id="signature_obfuscation" label="Signature Obfuscation" checked={tasks.signature_obfuscation} onChange={(e) => setTasks({...tasks, signature_obfuscation: e.target.checked})} />
                                <Checkbox id="reflection_obfuscation" label="Reflection Obfuscation" checked={tasks.reflection_obfuscation} onChange={(e) => setTasks({...tasks, reflection_obfuscation: e.target.checked})} />
                                <Checkbox id="crash_tools" label="Crash Tools" checked={tasks.crash_tools} onChange={(e) => setTasks({...tasks, crash_tools: e.target.checked})} />
                                <Checkbox id="watermark" label="Watermark" checked={tasks.watermark} onChange={(e) => setTasks({...tasks, watermark: e.target.checked})} />
                                <Checkbox id="demo_watermark" label="Demo Watermark" checked={tasks.demo_watermark} onChange={(e) => setTasks({...tasks, demo_watermark: e.target.checked})} />
                            </div>
                        </div>
                    )}

                    {activeTab === 'ranges' && (
                        <div className="space-y-6">
                            <h2 className="text-2xl font-bold text-white">Ranges</h2>
                            <div><label className="block text-sm font-medium mb-2" style={{ color: '#9C73A9' }}>Include Patterns</label><input type="text" value={ranges.include} onChange={(e) => setRanges({...ranges, include: e.target.value})} placeholder="e.g., com.example.**" className="w-full p-3 rounded-lg" style={{ background: 'rgba(95,40,113,0.5)', color: 'white', border: '1px solid rgba(124,73,141,0.5)' }} /></div>
                            <div><label className="block text-sm font-medium mb-2" style={{ color: '#9C73A9' }}>Exclude Patterns</label><textarea value={ranges.exclude} onChange={(e) => setRanges({...ranges, exclude: e.target.value})} rows="4" className="w-full p-3 rounded-lg font-mono text-sm" style={{ background: 'rgba(95,40,113,0.5)', color: 'white', border: '1px solid rgba(124,73,141,0.5)' }} /></div>
                            <div><label className="block text-sm font-medium mb-2" style={{ color: '#9C73A9' }}>Libraries</label><input type="text" value={ranges.libraries} onChange={(e) => setRanges({...ranges, libraries: e.target.value})} placeholder="e.g., libs/lib1.jar" className="w-full p-3 rounded-lg" style={{ background: 'rgba(95,40,113,0.5)', color: 'white', border: '1px solid rgba(124,73,141,0.5)' }} /></div>
                        </div>
                    )}
                </div>

                <div className="mt-8">
                    <button onClick={obfuscateJar} disabled={!uploadedFileId || isProcessing} className="w-full py-4 rounded-full font-bold text-lg text-white transition-all disabled:opacity-50" style={{ background: 'linear-gradient(135deg, #7C498D, #5F2871)' }}>{isProcessing ? 'Processing...' : 'Obfuscate JAR'}</button>
                </div>
            </div>
        </div>
    );
}

