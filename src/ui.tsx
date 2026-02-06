import React, { useState, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import './ui.css';
import { ValidationReport } from './types';

// Helper to generate channel name
// Helper to generate channel name
const generateChannelName = () => {
    return "jussforwards";
};

// Generate ID for requests
const generateId = () => {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
};

const App = () => {
    // --- Tabs State ---
    const [activeTab, setActiveTab] = useState<'comparator' | 'connection'>('connection');

    // --- Comparator State ---
    const [templateId, setTemplateId] = useState<string | null>(null);
    const [templateName, setTemplateName] = useState<string>('');
    const [designId, setDesignId] = useState<string | null>(null);
    const [designName, setDesignName] = useState<string>('');
    const [libraryCount, setLibraryCount] = useState<number>(0);
    const [report, setReport] = useState<ValidationReport | null>(null);

    // --- Connection State ---
    const [isConnected, setIsConnected] = useState<boolean>(false);
    const [serverPort, setServerPort] = useState<string>('3055');
    const [channelId, setChannelId] = useState<string>('');
    const [connectionStatusMsg, setConnectionStatusMsg] = useState<string>('Not connected');
    const [isConnecting, setIsConnecting] = useState<boolean>(false);

    // Progress for MCP commands
    const [mcpProgress, setMcpProgress] = useState<{ message: string, progress: number, status: string } | null>(null);

    // WebSocket Ref
    const socketRef = useRef<WebSocket | null>(null);
    const pendingRequestsRef = useRef<Map<string, { resolve: Function, reject: Function }>>(new Map());

    // --- Common State ---
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [progressCount, setProgressCount] = useState<number>(0);
    const [systemError, setSystemError] = useState<string | null>(null);

    // --- WebSocket Logic ---
    const connectToServer = (port: number) => {
        if (isConnected && socketRef.current) return;

        setIsConnecting(true);
        setConnectionStatusMsg('Connecting...');

        try {
            const socket = new WebSocket(`ws://localhost:${port}`);
            socketRef.current = socket;

            socket.onopen = () => {
                const newChannel = generateChannelName();
                setChannelId(newChannel);
                console.log("Joining channel:", newChannel);

                socket.send(JSON.stringify({
                    type: "join",
                    channel: newChannel.trim(),
                }));
            };

            socket.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);

                    if (data.type === 'system') {
                        if (data.message && data.message.result) {
                            setIsConnected(true);
                            setIsConnecting(false);
                            setConnectionStatusMsg(`Connected to port ${port}`);
                        }
                    } else if (data.type === 'error') {
                        console.error('Socket error:', data.message);
                        setConnectionStatusMsg(`Error: ${data.message}`);
                        socket.close();
                    }

                    handleSocketMessage(data);
                } catch (e) {
                    console.error('Error parsing socket message', e);
                }
            };

            socket.onclose = () => {
                setIsConnected(false);
                setIsConnecting(false);
                setConnectionStatusMsg('Disconnected');
                socketRef.current = null;
            };

            socket.onerror = (err) => {
                console.error('Socket error', err);
                setIsConnected(false);
                setIsConnecting(false);
                setConnectionStatusMsg('Connection failed');
            };

        } catch (e: any) {
            setConnectionStatusMsg(`Error: ${e.message}`);
            setIsConnecting(false);
        }
    };

    const disconnectFromServer = () => {
        if (socketRef.current) {
            socketRef.current.close();
            socketRef.current = null;
            setIsConnected(false);
            setConnectionStatusMsg('Disconnected');
        }
    };

    const handleSocketMessage = (payload: any) => {
        const data = payload.message;
        if (!data) return;

        // If response to our request (if we implemented sending requests from plugin to AI)
        if (data.id && pendingRequestsRef.current.has(data.id)) {
            const { resolve, reject } = pendingRequestsRef.current.get(data.id)!;
            pendingRequestsRef.current.delete(data.id);
            if (data.error) reject(new Error(data.error));
            else resolve(data.result);
            return;
        }

        // Standard Command from AI
        if (data.command) {
            console.log("Forwarding command to code.ts:", data.command, data.id);
            parent.postMessage({ pluginMessage: { type: 'notify', message: `CMD: ${data.command}` } }, '*');
            // Forward to code.ts
            parent.postMessage({
                pluginMessage: {
                    type: 'execute-command',
                    id: data.id,
                    command: data.command,
                    params: data.params,
                }
            }, '*');
        }
    };

    const sendSuccessResponse = (id: string, result: any) => {
        if (!socketRef.current || !channelId) {
            console.error("Cannot send response: disconnected or no channel", { socket: !!socketRef.current, channelId });
            return;
        }
        console.log("Sending success response to socket:", id, result);
        parent.postMessage({ pluginMessage: { type: 'notify', message: `Sending Resp: ${id.substring(0, 4)}` } }, '*');
        socketRef.current.send(JSON.stringify({
            id,
            type: 'message',
            channel: channelId,
            message: { id, result }
        }));
    };

    const sendErrorResponse = (id: string, error: string) => {
        if (!socketRef.current || !channelId) return;
        socketRef.current.send(JSON.stringify({
            id,
            error
        }));
    };

    const sendProgressUpdateToServer = (progressData: any) => {
        if (!socketRef.current || !channelId) return;
        socketRef.current.send(JSON.stringify({
            id: progressData.commandId,
            type: 'progress_update',
            channel: channelId,
            message: {
                id: progressData.commandId,
                type: 'progress_update',
                data: progressData
            }
        }));
    };

    // Save settings when port changes
    const onServerPortChange = (val: string) => {
        setServerPort(val);
        parent.postMessage({ pluginMessage: { type: 'update-settings', payload: { serverPort: parseInt(val) || 3055 } } }, '*');
    };

    // --- Message Listener (from code.ts) ---
    useEffect(() => {
        window.onmessage = (event) => {
            const msg = event.data.pluginMessage;
            if (!msg) return;

            // Comparator Messages
            if (msg.type === 'template-set') {
                setTemplateId(msg.payload.id);
                setTemplateName(msg.payload.name);
            }
            if (msg.type === 'design-set') {
                setDesignId(msg.payload.id);
                setDesignName(msg.payload.name);
            }
            if (msg.type === 'library-set') setLibraryCount(msg.payload.count);
            if (msg.type === 'progress') setProgressCount(msg.payload.count);
            if (msg.type === 'report') {
                setIsLoading(false);
                setReport(msg.payload);
            }
            if (msg.type === 'comparison-error') {
                setIsLoading(false);
                setSystemError(msg.payload.message);
            }

            // MCP Command Results
            if (msg.type === 'command-result') {
                console.log("Received command-result from code.ts:", msg.id, msg.result);
                sendSuccessResponse(msg.id, msg.result);
            }
            if (msg.type === 'command-error') {
                sendErrorResponse(msg.id, msg.error);
            }
            if (msg.type === 'command_progress') {
                setMcpProgress({ message: msg.message, progress: msg.progress, status: msg.status });
                sendProgressUpdateToServer(msg);
                if (msg.status === 'completed') {
                    setTimeout(() => setMcpProgress(null), 3000);
                }
            }

            // Settings & Auto Connect
            if (msg.type === 'init-settings') {
                if (msg.settings && msg.settings.serverPort) {
                    setServerPort(msg.settings.serverPort.toString());
                }
            }
            if (msg.type === 'auto-connect') {
                // Determine port from current state or default. 
                // Note: state might not be updated yet if init-settings came just before. 
                // Using ref for port might be safer but for now relying on default or let user click if it fails.
                // We'll rely on serverPort state being updated effectively.
                // Since this comes on 'run', we can try connecting if not connected.
                const targetPort = msg.settings?.serverPort || 3055;
                if (!isConnected && !isConnecting) {
                    connectToServer(targetPort);
                }
            }
        };
    }, [channelId]); // Depend on channelId to ensure socket sending works

    // --- Actions ---
    const copyChannelId = () => {
        const textArea = document.createElement("textarea");
        textArea.value = channelId;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand("copy"); // Fallback for plugin env
        document.body.removeChild(textArea);
        // Could show a toast here
    };

    const onSetTemplate = () => parent.postMessage({ pluginMessage: { type: 'set-template' } }, '*');
    const onSetDesign = () => parent.postMessage({ pluginMessage: { type: 'set-design' } }, '*');
    const onSetLibrary = () => parent.postMessage({ pluginMessage: { type: 'set-library' } }, '*');

    const onCompare = () => {
        if (templateId && designId) {
            setIsLoading(true);
            setProgressCount(0);
            setReport(null);
            setSystemError(null);
            parent.postMessage({
                pluginMessage: {
                    type: 'compare',
                    payload: { templateId, designId }
                }
            }, '*');
        }
    };

    const onClearMarkers = () => {
        parent.postMessage({ pluginMessage: { type: 'clear-markers' } }, '*');
        setReport(null);
    };

    const onCancel = () => {
        parent.postMessage({ pluginMessage: { type: 'cancel' } }, '*');
    };

    const isReadyToCompare = templateId && designId;

    return (
        <div className="container">
            {/* Tabs */}
            <div className="tabs">
                <div
                    className={`tab ${activeTab === 'connection' ? 'active' : ''}`}
                    onClick={() => setActiveTab('connection')}
                >
                    Connection
                </div>
                <div
                    className={`tab ${activeTab === 'comparator' ? 'active' : ''}`}
                    onClick={() => setActiveTab('comparator')}
                >
                    Comparator
                </div>
            </div>

            {/* Connection Tab */}
            <div className={`tab-content ${activeTab === 'connection' ? 'active' : ''}`}>
                <div className="section">
                    <h3>WebSocket Server</h3>
                    <div className="input-row">
                        <input
                            type="number"
                            value={serverPort}
                            onChange={(e) => onServerPortChange(e.target.value)}
                            disabled={isConnected}
                            min="1024"
                            max="65535"
                        />
                        <button
                            className={isConnected ? "secondary" : "primary"}
                            onClick={() => isConnected ? disconnectFromServer() : connectToServer(parseInt(serverPort))}
                            disabled={isConnecting}
                        >
                            {isConnected ? "Disconnect" : (isConnecting ? "..." : "Connect")}
                        </button>
                    </div>

                    <div className={`status-indicator ${isConnected ? 'connected' : 'disconnected'}`}>
                        <div className="status-icon"></div>
                        <span>{connectionStatusMsg}</span>
                    </div>

                    {mcpProgress && (
                        <div className="section" style={{ marginTop: '10px' }}>
                            <div className="progress-bar-container" style={{ background: '#444', borderRadius: '4px', width: '100%', height: '8px', marginBottom: '4px' }}>
                                <div className="progress-bar-fill" style={{ width: `${mcpProgress.progress}%`, background: '#18a0fb', height: '100%', borderRadius: '4px', transition: 'width 0.2s' }}></div>
                            </div>
                            <div style={{ fontSize: '11px', color: '#ccc', display: 'flex', justifyContent: 'space-between' }}>
                                <span>{mcpProgress.message}</span>
                                <span>{Math.round(mcpProgress.progress)}%</span>
                            </div>
                        </div>
                    )}

                    {isConnected && (
                        <div className="section">
                            <h3>Channel ID</h3>
                            <p className="hint">Copy this ID to Claude to connect.</p>
                            <div className="copy-row">
                                <span className="channel-id">{channelId}</span>
                                <button className="secondary small" onClick={copyChannelId}>Copy</button>
                            </div>
                        </div>
                    )}
                </div>

                <div className="section">
                    <h3>Tools</h3>
                    <button className="primary" onClick={() => parent.postMessage({ pluginMessage: { type: 'generate-login-page' } }, '*')}>
                        Generate Login Page
                    </button>
                </div>
            </div>

            {/* Comparator Tab */}
            <div className={`tab-content ${activeTab === 'comparator' ? 'active' : ''}`}>
                <div className="section">
                    <h3>1. Select Template</h3>
                    <div className="selection-row">
                        <div className="selection-info">
                            <span className="label">Template:</span>
                            <span className={`value ${templateId ? 'set' : 'empty'}`}>
                                {templateId ? templateName : 'None selected'}
                            </span>
                        </div>
                        <button className="secondary small" onClick={onSetTemplate}>
                            Set from Selection
                        </button>
                    </div>
                </div>

                <div className="section">
                    <h3>2. Select Design</h3>
                    <div className="selection-row">
                        <div className="selection-info">
                            <span className="label">Design:</span>
                            <span className={`value ${designId ? 'set' : 'empty'}`}>
                                {designId ? designName : 'None selected'}
                            </span>
                        </div>
                        <button className="secondary small" onClick={onSetDesign}>
                            Set from Selection
                        </button>
                    </div>
                </div>

                <div className="section actions">
                    <button
                        className="primary"
                        disabled={!isReadyToCompare || isLoading}
                        onClick={onCompare}
                    >
                        {isLoading ? `Scanning... (${progressCount})` : 'Compare Designs'}
                    </button>
                    {report && report.errors.length > 0 && (
                        <button className="secondary" onClick={onClearMarkers}>Clear Markers</button>
                    )}
                </div>

                {/* Error & Reports */}
                {systemError && (
                    <div className="error-banner">
                        <span className="error-icon">❌</span>
                        <span>{systemError}</span>
                    </div>
                )}
                {report && (
                    <div className={`report ${report.errors.length === 0 ? 'success' : ''}`} style={{ marginTop: '16px' }}>
                        <div className="report-header">
                            {report.errors.length === 0 ? (
                                <span className="success-text">✅ Designs Match!</span>
                            ) : (
                                <span>Found {report.errors.length} differences</span>
                            )}
                        </div>
                        {report.errors.length > 0 && (
                            <ul className="error-list">
                                {report.errors.map((error, idx) => (
                                    <li key={idx} className="error-item">
                                        <span className="error-icon">⚠️</span>
                                        <div className="error-content">
                                            <strong>{error.nodeName}</strong>
                                            <span>{error.message}</span>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                )}
            </div>

            <div className="footer">
                <button className="danger-text" onClick={onCancel}>Close Plugin</button>
            </div>
        </div>
    );
};

const container = document.getElementById('react-page');
if (container) {
    const root = createRoot(container);
    root.render(<App />);
}
