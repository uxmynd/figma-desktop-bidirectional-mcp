import { ValidationError } from './types';

const MARKER_CONTAINER_NAME = '🛑 Validation Errors';

export async function clearMarkers() {
    // Optimization: Marker container is always a direct child of currentPage
    // Using children.find is safer across API versions than findChild
    const existing = figma.currentPage.children.find(n => n.name === MARKER_CONTAINER_NAME);
    if (existing) {
        existing.remove();
    }
}

export async function drawErrorMarkers(errors: ValidationError[], nodes: SceneNode[]) {
    await clearMarkers();

    if (errors.length === 0) return;

    // Create a locked group/frame to hold markers so they don't interfere too much
    const markerContainer = figma.createFrame();
    markerContainer.name = MARKER_CONTAINER_NAME;
    markerContainer.fills = []; // Transparent
    markerContainer.clipsContent = false;
    markerContainer.locked = true;

    // Try to place the marker container over the selection
    // This is tricky if nodes are scattered. We'll just put it at 0,0 of the page or over the first node.
    // For simplicity, we calculate the bounds of all errors and place the container there, or just keep it at 0,0 and absolute position children.
    // Actually, easiest is to just put it on the page and use absolute positioning matching the nodes.

    // We need to make sure we are on the same page
    figma.currentPage.appendChild(markerContainer);

    // Optional: Center marker container over the first error node to keep things tidy, 
    // but for absolute coordinates relative to page, 0,0 is easiest logic.
    markerContainer.x = 0;
    markerContainer.y = 0;
    markerContainer.resize(1, 1); // Minimize size, let children overflow

    for (const error of errors) {
        const node = figma.getNodeById(error.nodeId) as SceneNode;
        if (!node) continue;

        // We need absolute position of the node.
        // absoluteTransform gives us the matrix.
        const { x, y, width, height } = node.absoluteBoundingBox || { x: 0, y: 0, width: 100, height: 100 };

        // Create a rect outline
        const rect = figma.createRectangle();
        rect.x = x;
        rect.y = y;
        rect.resize(width, height);
        rect.fills = [{ type: 'SOLID', color: { r: 1, g: 0.2, b: 0.2 }, opacity: 0.1 }];
        rect.strokes = [{ type: 'SOLID', color: { r: 1, g: 0, b: 0 } }];
        rect.strokeWeight = 2;
        rect.name = `Error: ${error.message}`;

        // Create label
        const label = figma.createText();

        // Robust Font Loading
        try {
            await figma.loadFontAsync({ family: "Inter", style: "Regular" });
        } catch (e) {
            console.error("Failed to load Inter-Regular, trying fallback", e);
            try {
                // Try to load whatever is available or just rely on default? 
                // Figma TextNode needs a loaded font to set characters.
                // Try a system default or standard
                await figma.loadFontAsync({ family: "Roboto", style: "Regular" });
            } catch (e2) {
                console.error("Failed to load fallback font. Text may not appear.", e2);
            }
        }

        label.x = x;
        label.y = y - 24; // Check if out of bounds?
        label.characters = error.message;
        label.fontSize = 12;
        label.fills = [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 } }];

        // Background for label
        const labelBg = figma.createRectangle();
        labelBg.x = label.x - 4;
        labelBg.y = label.y - 4;
        labelBg.resize(label.width + 8, label.height + 8);
        labelBg.fills = [{ type: 'SOLID', color: { r: 1, g: 0, b: 0 } }];
        labelBg.cornerRadius = 4;

        // Group text and bg
        const tooltip = figma.group([labelBg, label], markerContainer);
        tooltip.name = "Tooltip";

        markerContainer.appendChild(rect);
    }
}
