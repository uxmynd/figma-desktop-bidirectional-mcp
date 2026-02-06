import { ValidationReport, ValidationError } from './types';
import { drawErrorMarkers, clearMarkers } from './marker';
import { handleCommand } from './mcpFunctions';

figma.showUI(__html__, { width: 340, height: 600 });

// State to hold references
let templateNodeId: string | null = null;
let designNodeId: string | null = null;
let allowedComponentKeys: Set<string> = new Set();
// Track if library validation is active
let isLibraryCheckActive = false;
let serverPort = 3055; // Default port for MCP

// Helper to get formatted name
const getNodeName = (id: string | null) => {
    if (!id) return '';
    const node = figma.getNodeById(id);
    return node ? node.name : 'Unknown';
};

figma.ui.onmessage = async (msg) => {
    // --- Selection Handlers ---
    if (msg.type === 'set-template') {
        const selection = figma.currentPage.selection;
        if (selection.length > 0) {
            templateNodeId = selection[0].id;
            figma.ui.postMessage({
                type: 'template-set',
                payload: { id: templateNodeId, name: selection[0].name }
            });
            figma.notify(`Template set to "${selection[0].name}"`);
        } else {
            figma.notify('Please select a frame to be the Template.');
        }
    }

    if (msg.type === 'set-design') {
        const selection = figma.currentPage.selection;
        if (selection.length > 0) {
            designNodeId = selection[0].id;
            figma.ui.postMessage({
                type: 'design-set',
                payload: { id: designNodeId, name: selection[0].name }
            });
            figma.notify(`Design set to "${selection[0].name}"`);
        } else {
            figma.notify('Please select a frame to be the Design.');
        }
    }

    if (msg.type === 'set-library') {
        const selection = figma.currentPage.selection;
        if (selection.length > 0) {
            const libraryFrame = selection[0];
            allowedComponentKeys.clear();
            let count = 0;

            // Recursive function to find components
            const findComponents = (node: SceneNode | BaseNode) => {
                if (node.type === 'COMPONENT' || node.type === 'COMPONENT_SET') {
                    if (node.key) {
                        allowedComponentKeys.add(node.key);
                        count++;
                    }
                }
                // Handle Instances acting as source (nested libs?) - Usually we want Main Components.
                // If the user pastes instances from a library, we can grab their mainComponent key too.
                if (node.type === 'INSTANCE') {
                    if (node.mainComponent && node.mainComponent.key) {
                        allowedComponentKeys.add(node.mainComponent.key);
                        count++;
                    }
                }

                if ('children' in node) {
                    for (const child of node.children) {
                        findComponents(child);
                    }
                }
            };

            findComponents(libraryFrame);

            isLibraryCheckActive = count > 0;

            figma.ui.postMessage({
                type: 'library-set',
                payload: { count }
            });
            figma.notify(`Library set! Whitelisted ${count} components.`);
        } else {
            figma.notify('Please select a frame containing valid components.');
        }
    }

    // --- Comparison Logic ---
    if (msg.type === 'compare') {
        figma.notify('Validating designs...');
        console.log('Compare started with payload:', msg.payload);
        const { templateId, designId } = msg.payload;
        const templateNode = figma.getNodeById(templateId) as SceneNode;
        const designNode = figma.getNodeById(designId) as SceneNode;

        const errors: ValidationError[] = [];

        if (!templateNode || !designNode) {
            console.error('Nodes not found:', { templateId, designId });
            figma.notify('Could not find source nodes. Have they been deleted?');
            return;
        }

        await clearMarkers();

        // Progress Tracking
        let nodesChecked = 0;
        const reportProgress = () => {
            // Report every node for the first 10 to give immediate feedback, then every 10
            if (nodesChecked <= 10 || nodesChecked % 10 === 0) {
                figma.ui.postMessage({ type: 'progress', payload: { count: nodesChecked } });
            }
        };

        // Helper to yield execution to keep UI responsive
        const yieldExecution = (() => {
            let lastYield = Date.now();
            return async () => {
                const now = Date.now();
                if (now - lastYield > 20) { // Yield every 20ms
                    await new Promise(resolve => setTimeout(resolve, 1)); // Yield 1ms
                    lastYield = Date.now();
                }
            };
        })();

        // Recursive comparison function
        const compareNodesAsync = async (template: SceneNode, design: SceneNode) => {
            nodesChecked++;
            reportProgress();
            await yieldExecution(); // Check if we need to yield

            // --- Library Validation ---
            if (isLibraryCheckActive && design.type === 'INSTANCE') {
                // Check if this instance belongs to the allowed set
                // Note: We check the design structure recursively.
                if (design.mainComponent && design.mainComponent.key) {
                    if (!allowedComponentKeys.has(design.mainComponent.key)) {
                        errors.push({
                            nodeId: design.id,
                            nodeName: design.name,
                            message: `Component not from allowed library.`,
                            ruleType: 'library'
                        });
                    }
                }
            }


            // 1. Position/Dimensions (Relative to parent, or just size)
            // We focus on Size for now. Position might vary if auto-layout handles it.
            if (Math.abs(template.width - design.width) > 0.5) {
                errors.push({
                    nodeId: design.id,
                    nodeName: design.name,
                    message: `Width mismatch: Expected ${Math.round(template.width)}, got ${Math.round(design.width)}`,
                    ruleType: 'size'
                });
            }
            if (Math.abs(template.height - design.height) > 0.5) {
                errors.push({
                    nodeId: design.id,
                    nodeName: design.name,
                    message: `Height mismatch: Expected ${Math.round(template.height)}, got ${Math.round(design.height)}`,
                    ruleType: 'size'
                });
            }

            // 2. Fills (Simple check for Solid colors)
            if ('fills' in template && 'fills' in design) {
                const tFills = template.fills as Paint[];
                const dFills = design.fills as Paint[];
                // Very basic check: count and first color (if solid)
                if (tFills.length !== dFills.length) {
                    errors.push({
                        nodeId: design.id,
                        nodeName: design.name,
                        message: `Fill count mismatch.`,
                        ruleType: 'style'
                    });
                } else if (tFills.length > 0 && tFills[0].type === 'SOLID' && dFills[0].type === 'SOLID') {
                    const c1 = tFills[0].color;
                    const c2 = dFills[0].color;
                    if (Math.abs(c1.r - c2.r) > 0.01 || Math.abs(c1.g - c2.g) > 0.01 || Math.abs(c1.b - c2.b) > 0.01) {
                        errors.push({
                            nodeId: design.id,
                            nodeName: design.name,
                            message: `Color mismatch.`,
                            ruleType: 'style'
                        });
                    }
                }
            }

            // 3. Text Properties
            if (template.type === 'TEXT' && design.type === 'TEXT') {
                const tFont = template.fontName === figma.mixed ? 'Mixed' : JSON.stringify(template.fontName);
                const dFont = design.fontName === figma.mixed ? 'Mixed' : JSON.stringify(design.fontName);

                if (tFont !== dFont) {
                    errors.push({
                        nodeId: design.id,
                        nodeName: design.name,
                        message: `Font mismatch.`,
                        ruleType: 'typography'
                    });
                }

                const tSize = template.fontSize === figma.mixed ? 'Mixed' : template.fontSize;
                const dSize = design.fontSize === figma.mixed ? 'Mixed' : design.fontSize;

                if (tSize !== dSize) {
                    errors.push({
                        nodeId: design.id,
                        nodeName: design.name,
                        message: `Font size mismatch: Expected ${tSize}, got ${dSize}`,
                        ruleType: 'typography'
                    });
                }
            }

            // 4. Children Recursion with improved matching
            if ('children' in template && 'children' in design) {
                const tChildrenArray = [...template.children];
                const dChildrenArray = [...design.children];

                // Track which template children have been matched
                const matchedTemplateIndices = new Set<number>();

                // Strategy 1: Match by name (exact match)
                const tChildrenByName = new Map<string, { node: SceneNode; index: number }>();
                tChildrenArray.forEach((child, idx) => tChildrenByName.set(child.name, { node: child, index: idx }));

                for (const dChild of dChildrenArray) {
                    const tMatch = tChildrenByName.get(dChild.name);
                    if (tMatch && !matchedTemplateIndices.has(tMatch.index)) {
                        matchedTemplateIndices.add(tMatch.index);
                        await compareNodesAsync(tMatch.node, dChild);
                    }
                }

                // Strategy 2: Match remaining by index (same position in children array)
                let usedIndexFallback = false;
                for (let i = 0; i < dChildrenArray.length; i++) {
                    const dChild = dChildrenArray[i];
                    // Skip if already matched by name
                    if (tChildrenByName.has(dChild.name) && matchedTemplateIndices.has(tChildrenByName.get(dChild.name)!.index)) {
                        continue;
                    }

                    // Try to match by index if template has a child at same index
                    if (i < tChildrenArray.length && !matchedTemplateIndices.has(i)) {
                        const tChild = tChildrenArray[i];
                        // Only match by index if types are compatible
                        if (tChild.type === dChild.type) {
                            matchedTemplateIndices.add(i);
                            usedIndexFallback = true;
                            await compareNodesAsync(tChild, dChild);
                        }
                    }
                }

                // Strategy 3: Match remaining by position proximity (x, y coordinates)
                let usedPositionFallback = false;
                for (const dChild of dChildrenArray) {
                    // Skip if already matched
                    if (tChildrenByName.has(dChild.name) && matchedTemplateIndices.has(tChildrenByName.get(dChild.name)!.index)) {
                        continue;
                    }

                    // Find closest unmatched template child by position
                    let closestMatch: { node: SceneNode; index: number; distance: number } | null = null;
                    for (let i = 0; i < tChildrenArray.length; i++) {
                        if (matchedTemplateIndices.has(i)) continue;
                        const tChild = tChildrenArray[i];
                        if (tChild.type !== dChild.type) continue;

                        const dx = tChild.x - dChild.x;
                        const dy = tChild.y - dChild.y;
                        const distance = Math.sqrt(dx * dx + dy * dy);

                        // Only match if within reasonable proximity (50 pixels)
                        if (distance < 50 && (!closestMatch || distance < closestMatch.distance)) {
                            closestMatch = { node: tChild, index: i, distance };
                        }
                    }

                    if (closestMatch) {
                        matchedTemplateIndices.add(closestMatch.index);
                        usedPositionFallback = true;
                        await compareNodesAsync(closestMatch.node, dChild);
                    } else if (isLibraryCheckActive) {
                        // Check unmatched design nodes for library compliance
                        await checkLibraryComplianceRecursiveAsync(dChild, errors);
                    }
                }

                // Report if fallback matching was used
                if (usedIndexFallback || usedPositionFallback) {
                    const methods: string[] = [];
                    if (usedIndexFallback) methods.push('index');
                    if (usedPositionFallback) methods.push('position');
                    console.log(`Fallback matching used (${methods.join(', ')}) for children of "${design.name}"`);
                }

                // Warn about unmatched template nodes (missing in design)
                const unmatchedTemplateCount = tChildrenArray.length - matchedTemplateIndices.size;
                if (unmatchedTemplateCount > 0) {
                    errors.push({
                        nodeId: design.id,
                        nodeName: design.name,
                        message: `Missing ${unmatchedTemplateCount} layer(s) from template`,
                        ruleType: 'structure'
                    });
                }
            }
        };

        // Helper to check deeper if we diverge from template
        const checkLibraryComplianceRecursiveAsync = async (node: SceneNode, errors: ValidationError[]) => {
            nodesChecked++;
            reportProgress();
            await yieldExecution();

            if (node.type === 'INSTANCE') {
                if (node.mainComponent && node.mainComponent.key) {
                    if (!allowedComponentKeys.has(node.mainComponent.key)) {
                        errors.push({
                            nodeId: node.id,
                            nodeName: node.name,
                            message: `Component not from allowed library.`,
                            ruleType: 'library'
                        });
                    }
                }
            }
            if ('children' in node) {
                for (const child of node.children) {
                    await checkLibraryComplianceRecursiveAsync(child, errors);
                }
            }
        };

        // Wrapper for code
        const runComparison = async () => {
            await compareNodesAsync(templateNode, designNode);
        };

        const startTime = Date.now();
        try {
            console.log('Clearing markers...');
            await clearMarkers();
            console.log('Markers cleared. Starting recursion...');

            // Add a safety timeout race
            const timeoutPromise = new Promise((_, reject) => {
                setTimeout(() => reject(new Error("Comparison timed out (15s). Try comparing smaller frames or ensure layer names match.")), 15000);
            });

            await Promise.race([runComparison(), timeoutPromise]);

            console.log('Recursion finished.');
        } catch (err: any) {
            console.error("Comparison error", err);
            // Notify UI to stop loading!
            figma.ui.postMessage({ type: 'comparison-error', payload: { message: err.message } });
            figma.notify(`Error: ${err.message}`);
            return; // Exit
        }

        const endTime = Date.now();
        const durationSeconds = (endTime - startTime) / 1000;
        const report: ValidationReport = { errors, checkedCount: nodesChecked, durationSeconds };
        console.log('Sending report to UI...', report);
        figma.ui.postMessage({ type: 'report', payload: report });

        if (errors.length > 0) {
            await drawErrorMarkers(errors, [designNode]);
            figma.notify(`Found ${errors.length} differences.`);
        } else {
            // Only show success toast if we actually checked something meaningful
            if (nodesChecked > 1) {
                figma.notify(`Designs match! Checked ${nodesChecked} nodes.`);
            } else if (nodesChecked === 1) {
                figma.notify('Only compared root frames. Check that child layers have matching names or positions.');
            } else {
                figma.notify('No nodes compared. Ensure both frames have children to compare.');
            }
        }
    }

    if (msg.type === 'clear-markers') {
        await clearMarkers();
        figma.notify('Markers cleared.');
    }

    if (msg.type === 'generate-login-page') {
        const loadFonts = async () => {
            await figma.loadFontAsync({ family: "Inter", style: "Regular" });
            await figma.loadFontAsync({ family: "Inter", style: "Bold" });
        };

        await loadFonts();

        const loginFrame = figma.createFrame();
        loginFrame.name = "Login Page";
        loginFrame.resize(375, 812); // iPhone X-ish
        loginFrame.fills = [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 } }];
        loginFrame.layoutMode = "VERTICAL";
        loginFrame.primaryAxisSizingMode = "FIXED";
        loginFrame.counterAxisSizingMode = "FIXED";
        loginFrame.primaryAxisAlignItems = "CENTER";
        loginFrame.counterAxisAlignItems = "CENTER";
        loginFrame.itemSpacing = 24;
        loginFrame.paddingLeft = 40;
        loginFrame.paddingRight = 40;

        // Title
        const titleNode = figma.createText();
        titleNode.characters = "Welcome Back";
        titleNode.fontSize = 24;
        titleNode.fontName = { family: "Inter", style: "Bold" };
        loginFrame.appendChild(titleNode);

        // Input Wrapper (Email)
        const emailInput = figma.createFrame();
        emailInput.name = "Input - Email";
        emailInput.layoutMode = "VERTICAL";
        emailInput.counterAxisSizingMode = "FIXED";
        emailInput.primaryAxisSizingMode = "AUTO";
        emailInput.resize(295, 50);
        emailInput.strokes = [{ type: 'SOLID', color: { r: 0.8, g: 0.8, b: 0.8 } }];
        emailInput.strokeWeight = 1;
        emailInput.cornerRadius = 8;
        emailInput.paddingLeft = 16;
        emailInput.paddingRight = 16;
        emailInput.paddingTop = 12;
        emailInput.paddingBottom = 12;

        const emailText = figma.createText();
        emailText.characters = "email@example.com";
        emailText.fontSize = 14;
        emailText.fills = [{ type: 'SOLID', color: { r: 0.5, g: 0.5, b: 0.5 } }];
        emailInput.appendChild(emailText);
        loginFrame.appendChild(emailInput);

        // Input Wrapper (Password)
        const passwordInput = figma.createFrame();
        passwordInput.name = "Input - Password";
        passwordInput.layoutMode = "VERTICAL";
        passwordInput.counterAxisSizingMode = "FIXED";
        passwordInput.primaryAxisSizingMode = "AUTO";
        passwordInput.resize(295, 50);
        passwordInput.strokes = [{ type: 'SOLID', color: { r: 0.8, g: 0.8, b: 0.8 } }];
        passwordInput.strokeWeight = 1;
        passwordInput.cornerRadius = 8;
        passwordInput.paddingLeft = 16;
        passwordInput.paddingRight = 16;
        passwordInput.paddingTop = 12;
        passwordInput.paddingBottom = 12;

        const passText = figma.createText();
        passText.characters = "••••••••";
        passText.fontSize = 14;
        passText.fills = [{ type: 'SOLID', color: { r: 0.5, g: 0.5, b: 0.5 } }];
        passwordInput.appendChild(passText);
        loginFrame.appendChild(passwordInput);

        // Button
        const button = figma.createFrame();
        button.name = "Button - Login";
        button.layoutMode = "HORIZONTAL";
        button.primaryAxisSizingMode = "FIXED";
        button.counterAxisSizingMode = "AUTO";
        button.primaryAxisAlignItems = "CENTER";
        button.counterAxisAlignItems = "CENTER";
        button.resize(295, 48);
        button.fills = [{ type: 'SOLID', color: { r: 0.09, g: 0.63, b: 0.98 } }]; // Figma Blue
        button.cornerRadius = 8;

        const btnText = figma.createText();
        btnText.characters = "Log In";
        btnText.fontSize = 16;
        btnText.fontName = { family: "Inter", style: "Bold" };
        btnText.fills = [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 } }];
        button.appendChild(btnText);
        loginFrame.appendChild(button);

        // Position on canvas (random offset to avoid overlap)
        loginFrame.x = figma.viewport.center.x - 187;
        loginFrame.y = figma.viewport.center.y - 406;

        figma.currentPage.appendChild(loginFrame);
        figma.currentPage.selection = [loginFrame];
        figma.viewport.scrollAndZoomIntoView([loginFrame]);
        figma.notify("Login Page Generated!");
    }

    if (msg.type === 'cancel') {
        figma.closePlugin();
    }

    // --- MCP Integration Handlers ---
    if (msg.type === 'update-settings') {
        if (msg.payload && msg.payload.serverPort) {
            serverPort = msg.payload.serverPort;
            await figma.clientStorage.setAsync("settings", { serverPort });
        }
    }

    if (msg.type === 'notify') {
        figma.notify(msg.message);
    }

    if (msg.type === 'close-plugin') {
        figma.closePlugin();
    }

    if (msg.type === 'execute-command') {
        try {
            const result = await handleCommand(msg.command, msg.params);
            figma.ui.postMessage({
                type: "command-result",
                id: msg.id,
                result,
            });
        } catch (error: any) {
            figma.ui.postMessage({
                type: "command-error",
                id: msg.id,
                error: error.message || "Error executing command",
            });
        }
    }
};

// Listen for plugin commands from menu (auto-connect)
figma.on("run", async () => {
    // Load settings
    const savedSettings = await figma.clientStorage.getAsync("settings");
    if (savedSettings && savedSettings.serverPort) {
        serverPort = savedSettings.serverPort;
    }

    // Tell UI about settings
    figma.ui.postMessage({
        type: "init-settings",
        settings: { serverPort }
    });

    figma.ui.postMessage({ type: "auto-connect" });
});
