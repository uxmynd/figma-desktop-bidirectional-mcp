/// <reference types="@figma/plugin-typings" />

// Helper function for progress updates
export function sendProgressUpdate(
    commandId: string,
    commandType: string,
    status: string,
    progress: number,
    totalItems: number,
    processedItems: number,
    message: string,
    payload: any = null
) {
    const update: any = {
        type: 'command_progress',
        commandId,
        commandType,
        status,
        progress,
        totalItems,
        processedItems,
        message,
        timestamp: Date.now()
    };

    if (payload) {
        if (payload.currentChunk !== undefined && payload.totalChunks !== undefined) {
            update.currentChunk = payload.currentChunk;
            update.totalChunks = payload.totalChunks;
            update.chunkSize = payload.chunkSize;
        }
        update.payload = payload;
    }

    figma.ui.postMessage(update);
    console.log(`Progress update: ${status} - ${progress}% - ${message}`);

    return update;
}

// Global delay helper
export const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Generate ID
export function generateCommandId() {
    return 'cmd_' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

export async function handleCommand(command: string, params: any) {
    console.log(`Handling command: ${command}, params:`, params);
    switch (command) {
        case "get_document_info":
            return await getDocumentInfo();
        case "get_selection":
            return await getSelection();
        case "get_node_info":
            if (!params || !params.nodeId) throw new Error("Missing nodeId parameter");
            return await getNodeInfo(params.nodeId);
        case "get_nodes_info":
            if (!params || !params.nodeIds || !Array.isArray(params.nodeIds)) throw new Error("Missing nodeIds");
            return await getNodesInfo(params.nodeIds);
        case "create_rectangle":
            return await createRectangle(params);
        case "create_frame":
            return await createFrame(params);
        case "create_text":
            return await createText(params);
        case "create_ellipse":
            return await createEllipse(params);
        case "create_polygon":
            return await createPolygon(params);
        case "create_star":
            return await createStar(params);
        case "set_fill_color":
            return await setFillColor(params);
        case "set_stroke_color":
            return await setStrokeColor(params);
        case "move_node":
            return await moveNode(params);
        case "resize_node":
            return await resizeNode(params);
        case "delete_node":
            return await deleteNode(params);
        case "get_styles":
            return await getStyles();
        case "get_local_components":
            return await getLocalComponents();
        case "get_remote_components":
            return await getRemoteComponents();
        case "create_component_instance":
            return await createComponentInstance(params);
        case "export_node_as_image":
            return await exportNodeAsImage(params);
        case "set_corner_radius":
            return await setCornerRadius(params);
        case "set_text_content":
            return await setTextContent(params);
        case "clone_node":
            return await cloneNode(params);
        case "scan_text_nodes":
            return await scanTextNodes(params);
        case "set_multiple_text_contents":
            return await setMultipleTextContents(params);
        case "set_auto_layout":
            return await setAutoLayout(params);
        case "set_font_name":
            return await setFontName(params);
        case "set_font_size":
            return await setFontSize(params);
        case "set_font_weight":
            return await setFontWeight(params);
        case "set_letter_spacing":
            return await setLetterSpacing(params);
        case "set_line_height":
            return await setLineHeight(params);
        case "set_paragraph_spacing":
            return await setParagraphSpacing(params);
        case "set_text_case":
            return await setTextCase(params);
        case "set_text_decoration":
            return await setTextDecoration(params);
        case "get_styled_text_segments":
            return await getStyledTextSegments(params);
        case "load_font_async":
            return await loadFontAsyncWrapper(params);
        case "set_effects":
            return await setEffects(params);
        case "set_effect_style_id":
            return await setEffectStyleId(params);
        case "set_text_style_id":
            return await setTextStyleId(params);
        case "group_nodes":
            return await groupNodes(params);
        case "ungroup_nodes":
            return await ungroupNodes(params);
        case "flatten_node":
            return await flattenNode(params);
        case "insert_child":
            return await insertChild(params);
        // Missing implementations for pages and vector/line/component_set for now
        default:
            throw new Error(`Unknown or unimplemented command: ${command}`);
    }
}

// --- Implementations ---

async function getDocumentInfo() {
    await figma.currentPage.loadAsync();
    const page = figma.currentPage;
    return {
        name: page.name,
        id: page.id,
        type: page.type,
        children: page.children.map((node) => ({
            id: node.id,
            name: node.name,
            type: node.type,
        })),
        currentPage: {
            id: page.id,
            name: page.name,
            childCount: page.children.length,
        },
        pages: [{ id: page.id, name: page.name, childCount: page.children.length }], // Simplified
    };
}

async function getSelection() {
    return {
        selectionCount: figma.currentPage.selection.length,
        selection: figma.currentPage.selection.map((node) => ({
            id: node.id,
            name: node.name,
            type: node.type,
            visible: node.visible,
        })),
    };
}

async function getNodeInfo(nodeId: string) {
    const node = await figma.getNodeByIdAsync(nodeId);
    if (!node) throw new Error(`Node not found with ID: ${nodeId}`);
    // @ts-ignore
    const response = await node.exportAsync({ format: "JSON_REST_V1" }); // Requires JSON_REST_V1 support (usually available in plugin env)
    // If JSON_REST_V1 fails, we might need a manual serializer, but assuming it works as per reference code
    return response.document;
}

async function getNodesInfo(nodeIds: string[]) {
    const nodes = await Promise.all(nodeIds.map((id) => figma.getNodeByIdAsync(id)));
    const validNodes = nodes.filter((node) => node !== null) as BaseNode[];
    const responses = await Promise.all(
        validNodes.map(async (node) => {
            // @ts-ignore
            const response = await node.exportAsync({ format: "JSON_REST_V1" });
            return { nodeId: node.id, document: response.document };
        })
    );
    return responses;
}

async function createRectangle(params: any) {
    const { x = 0, y = 0, width = 100, height = 100, name = "Rectangle", parentId } = params || {};
    const rect = figma.createRectangle();
    rect.x = x;
    rect.y = y;
    rect.resize(width, height);
    rect.name = name;

    if (parentId) {
        const parent = await figma.getNodeByIdAsync(parentId) as ChildrenMixin;
        if (parent && parent.appendChild) parent.appendChild(rect);
    } else {
        figma.currentPage.appendChild(rect);
    }

    return { id: rect.id, name: rect.name, x: rect.x, y: rect.y, width: rect.width, height: rect.height };
}

async function createFrame(params: any) {
    const { x = 0, y = 0, width = 100, height = 100, name = "Frame", parentId, fillColor, strokeColor, strokeWeight } = params || {};
    const frame = figma.createFrame();
    frame.x = x;
    frame.y = y;
    frame.resize(width, height);
    frame.name = name;

    if (fillColor) {
        frame.fills = [{
            type: "SOLID",
            color: { r: parseFloat(fillColor.r), g: parseFloat(fillColor.g), b: parseFloat(fillColor.b) },
            opacity: parseFloat(fillColor.a) || 1
        }];
    }

    if (strokeColor) {
        frame.strokes = [{
            type: "SOLID",
            color: { r: parseFloat(strokeColor.r), g: parseFloat(strokeColor.g), b: parseFloat(strokeColor.b) },
            opacity: parseFloat(strokeColor.a) || 1
        }];
    }

    if (strokeWeight !== undefined) frame.strokeWeight = strokeWeight;

    if (parentId) {
        const parent = await figma.getNodeByIdAsync(parentId) as ChildrenMixin;
        if (parent && parent.appendChild) parent.appendChild(frame);
    } else {
        figma.currentPage.appendChild(frame);
    }

    return { id: frame.id, name: frame.name };
}

async function createText(params: any) {
    const { x = 0, y = 0, text = "Text", fontSize = 14, fontWeight = 400, fontColor = { r: 0, g: 0, b: 0, a: 1 }, name = "Text", parentId } = params || {};

    const getFontStyle = (weight: number) => {
        switch (weight) {
            case 100: return "Thin";
            case 200: return "Extra Light";
            case 300: return "Light";
            case 400: return "Regular";
            case 500: return "Medium";
            case 600: return "Semi Bold";
            case 700: return "Bold";
            case 800: return "Extra Bold";
            case 900: return "Black";
            default: return "Regular";
        }
    };

    const textNode = figma.createText();
    textNode.x = x;
    textNode.y = y;
    textNode.name = name;

    try {
        await figma.loadFontAsync({ family: "Inter", style: getFontStyle(fontWeight) });
        textNode.fontName = { family: "Inter", style: getFontStyle(fontWeight) };
        textNode.fontSize = parseInt(fontSize);
    } catch (e) {
        console.error("Error setting font", e);
    }

    textNode.characters = text;
    textNode.fills = [{
        type: "SOLID",
        color: { r: parseFloat(fontColor.r), g: parseFloat(fontColor.g), b: parseFloat(fontColor.b) },
        opacity: parseFloat(fontColor.a) || 1
    }];

    if (parentId) {
        const parent = await figma.getNodeByIdAsync(parentId) as ChildrenMixin;
        if (parent && parent.appendChild) parent.appendChild(textNode);
    } else {
        figma.currentPage.appendChild(textNode);
    }

    return { id: textNode.id, name: textNode.name };
}

async function createEllipse(params: any) {
    const { x = 0, y = 0, width = 100, height = 100, name = "Ellipse", parentId, fillColor, strokeColor, strokeWeight } = params || {};
    const ellipse = figma.createEllipse();
    ellipse.x = x; ellipse.y = y; ellipse.resize(width, height); ellipse.name = name;

    if (fillColor) ellipse.fills = [{ type: "SOLID", color: { r: parseFloat(fillColor.r), g: parseFloat(fillColor.g), b: parseFloat(fillColor.b) }, opacity: parseFloat(fillColor.a) || 1 }];
    if (strokeColor) ellipse.strokes = [{ type: "SOLID", color: { r: parseFloat(strokeColor.r), g: parseFloat(strokeColor.g), b: parseFloat(strokeColor.b) }, opacity: parseFloat(strokeColor.a) || 1 }];
    if (strokeWeight) ellipse.strokeWeight = strokeWeight;

    if (parentId) {
        const parent = await figma.getNodeByIdAsync(parentId) as ChildrenMixin;
        if (parent && parent.appendChild) parent.appendChild(ellipse);
    } else {
        figma.currentPage.appendChild(ellipse);
    }
    return { id: ellipse.id, name: ellipse.name };
}

async function createPolygon(params: any) {
    const { x = 0, y = 0, width = 100, height = 100, sides = 3, name = "Polygon", parentId, fillColor, strokeColor, strokeWeight } = params || {};
    const polygon = figma.createPolygon();
    polygon.x = x; polygon.y = y; polygon.resize(width, height); polygon.name = name;
    if (sides >= 3) polygon.pointCount = sides;

    if (fillColor) polygon.fills = [{ type: "SOLID", color: { r: parseFloat(fillColor.r), g: parseFloat(fillColor.g), b: parseFloat(fillColor.b) }, opacity: parseFloat(fillColor.a) || 1 }];
    if (strokeColor) polygon.strokes = [{ type: "SOLID", color: { r: parseFloat(strokeColor.r), g: parseFloat(strokeColor.g), b: parseFloat(strokeColor.b) }, opacity: parseFloat(strokeColor.a) || 1 }];
    if (strokeWeight) polygon.strokeWeight = strokeWeight;

    if (parentId) {
        const parent = await figma.getNodeByIdAsync(parentId) as ChildrenMixin;
        if (parent && parent.appendChild) parent.appendChild(polygon);
    } else {
        figma.currentPage.appendChild(polygon);
    }
    return { id: polygon.id, name: polygon.name };
}

async function createStar(params: any) {
    const { x = 0, y = 0, width = 100, height = 100, points = 5, innerRadius = 0.5, name = "Star", parentId, fillColor, strokeColor, strokeWeight } = params || {};
    const star = figma.createStar();
    star.x = x; star.y = y; star.resize(width, height); star.name = name;
    if (points >= 3) star.pointCount = points;
    if (innerRadius > 0 && innerRadius < 1) star.innerRadius = innerRadius;

    if (fillColor) star.fills = [{ type: "SOLID", color: { r: parseFloat(fillColor.r), g: parseFloat(fillColor.g), b: parseFloat(fillColor.b) }, opacity: parseFloat(fillColor.a) || 1 }];
    if (strokeColor) star.strokes = [{ type: "SOLID", color: { r: parseFloat(strokeColor.r), g: parseFloat(strokeColor.g), b: parseFloat(strokeColor.b) }, opacity: parseFloat(strokeColor.a) || 1 }];
    if (strokeWeight) star.strokeWeight = strokeWeight;

    if (parentId) {
        const parent = await figma.getNodeByIdAsync(parentId) as ChildrenMixin;
        if (parent && parent.appendChild) parent.appendChild(star);
    } else {
        figma.currentPage.appendChild(star);
    }
    return { id: star.id, name: star.name };
}


async function setFillColor(params: any) {
    const { nodeId, color: { r, g, b, a } } = params || {};
    if (!nodeId) throw new Error("Missing nodeId");
    const node = await figma.getNodeByIdAsync(nodeId) as SceneNode;
    if (!node || !("fills" in node)) throw new Error("Node does not support fills");
    node.fills = [{
        type: "SOLID",
        color: { r: parseFloat(r), g: parseFloat(g), b: parseFloat(b) },
        opacity: parseFloat(a)
    }];
    return { id: node.id, name: node.name };
}

async function setStrokeColor(params: any) {
    const { nodeId, color: { r, g, b, a }, strokeWeight } = params || {};
    if (!nodeId) throw new Error("Missing nodeId");
    const node = await figma.getNodeByIdAsync(nodeId) as SceneNode;
    if (!node || !("strokes" in node)) throw new Error("Node does not support strokes");

    node.strokes = [{
        type: "SOLID",
        color: { r: parseFloat(r), g: parseFloat(g), b: parseFloat(b) },
        opacity: parseFloat(a)
    }];

    if (strokeWeight !== undefined && "strokeWeight" in node) {
        (node as any).strokeWeight = parseFloat(strokeWeight);
    }
    return { id: node.id };
}

async function moveNode(params: any) {
    const { nodeId, x, y } = params || {};
    const node = await figma.getNodeByIdAsync(nodeId) as SceneNode;
    if (node) {
        node.x = x;
        node.y = y;
    }
    return { id: node?.id, x: node?.x, y: node?.y };
}

async function resizeNode(params: any) {
    const { nodeId, width, height } = params || {};
    const node = await figma.getNodeByIdAsync(nodeId) as SceneNode;
    if (node && "resize" in node) {
        node.resize(width, height);
    }
    return { id: node?.id, width: node?.width, height: node?.height };
}

async function deleteNode(params: any) {
    const { nodeId } = params || {};
    const node = await figma.getNodeByIdAsync(nodeId);
    if (node) node.remove();
    return { id: nodeId, deleted: true };
}

async function getStyles() {
    const colors = await figma.getLocalPaintStylesAsync();
    const texts = await figma.getLocalTextStylesAsync();
    const effects = await figma.getLocalEffectStylesAsync();
    const grids = await figma.getLocalGridStylesAsync();
    return {
        colors: colors.map(s => ({ id: s.id, name: s.name, key: s.key })),
        texts: texts.map(s => ({ id: s.id, name: s.name, key: s.key })),
        effects: effects.map(s => ({ id: s.id, name: s.name, key: s.key })),
        grids: grids.map(s => ({ id: s.id, name: s.name, key: s.key })),
    };
}

async function getLocalComponents() {
    await figma.loadAllPagesAsync();
    // @ts-ignore
    const components = figma.root.findAllWithCriteria({ types: ["COMPONENT"] });
    return { count: components.length, components: components.map(c => ({ id: c.id, name: c.name, key: c.key })) };
}

async function getRemoteComponents() {
    // @ts-ignore
    if (!figma.teamLibrary || !figma.teamLibrary.getAvailableComponentsAsync) {
        throw new Error("Team library API not available");
    }
    // @ts-ignore
    const components = await figma.teamLibrary.getAvailableComponentsAsync();
    return { count: components.length, components: components.map((c: any) => ({ key: c.key, name: c.name, libraryName: c.libraryName })) };
}

async function createComponentInstance(params: any) {
    const { componentKey, x = 0, y = 0 } = params || {};
    let component = null;

    // Try local
    // @ts-ignore
    const local = figma.root.findAllWithCriteria({ types: ["COMPONENT"] });
    component = local.find(c => c.key === componentKey);

    if (!component) {
        try {
            component = await figma.importComponentByKeyAsync(componentKey);
        } catch (e: any) {
            throw new Error("Component import failed: " + e.message);
        }
    }

    if (!component) throw new Error("Component not found");
    const instance = component.createInstance();
    instance.x = x;
    instance.y = y;
    figma.currentPage.appendChild(instance);
    return { id: instance.id, name: instance.name };
}

async function exportNodeAsImage(params: any) {
    const { nodeId, format = "PNG", scale = 1 } = params || {};
    const node = await figma.getNodeByIdAsync(nodeId) as SceneNode;
    if (!node) throw new Error("Node not found");
    const bytes = await node.exportAsync({ format, constraint: { type: "SCALE", value: scale } });
    const base64 = customBase64Encode(bytes);
    return { nodeId, format, scale, imageData: base64 };
}

function customBase64Encode(bytes: Uint8Array) {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let base64 = "";
    const len = bytes.byteLength;
    const remainder = len % 3;
    const mainLen = len - remainder;
    let a, b, c, d, chunk;

    for (let i = 0; i < mainLen; i += 3) {
        chunk = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
        a = (chunk & 16515072) >> 18;
        b = (chunk & 258048) >> 12;
        c = (chunk & 4032) >> 6;
        d = chunk & 63;
        base64 += chars[a] + chars[b] + chars[c] + chars[d];
    }

    if (remainder === 1) {
        chunk = bytes[mainLen];
        a = (chunk & 252) >> 2;
        b = (chunk & 3) << 4;
        base64 += chars[a] + chars[b] + "==";
    } else if (remainder === 2) {
        chunk = (bytes[mainLen] << 8) | bytes[mainLen + 1];
        a = (chunk & 64512) >> 10;
        b = (chunk & 1008) >> 4;
        c = (chunk & 15) << 2;
        base64 += chars[a] + chars[b] + chars[c] + "=";
    }

    return base64;
}

async function setCornerRadius(params: any) {
    const { nodeId, radius, corners } = params || {};
    const node = await figma.getNodeByIdAsync(nodeId) as RectangleNode; // approx type
    if (node) {
        if (corners && corners.length === 4) {
            if ("topLeftRadius" in node) {
                if (corners[0]) node.topLeftRadius = radius;
                if (corners[1]) node.topRightRadius = radius;
                if (corners[2]) node.bottomRightRadius = radius;
                if (corners[3]) node.bottomLeftRadius = radius;
            }
        } else {
            if ("cornerRadius" in node && typeof node.cornerRadius !== 'symbol') node.cornerRadius = radius;
        }
    }
    return { id: node?.id };
}

async function setTextContent(params: any) {
    const { nodeId, text } = params || {};
    const node = await figma.getNodeByIdAsync(nodeId) as TextNode;
    if (node && node.type === "TEXT") {
        await figma.loadFontAsync(node.fontName as FontName);
        node.characters = text;
    }
    return { id: node?.id };
}

async function cloneNode(params: any) {
    const { nodeId, x, y } = params || {};
    const node = await figma.getNodeByIdAsync(nodeId) as SceneNode;
    if (!node) throw new Error("Node not found");
    const clone = node.clone();
    if (x !== undefined) clone.x = x;
    if (y !== undefined) clone.y = y;
    return { id: clone.id };
}

async function scanTextNodes(params: any) {
    const { nodeId } = params || {};
    const node = await figma.getNodeByIdAsync(nodeId) as SceneNode & ChildrenMixin;
    const textNodes: any[] = [];

    async function traverse(n: SceneNode) {
        if (n.type === "TEXT") {
            textNodes.push({ id: n.id, characters: n.characters, name: n.name });
        }
        if ("children" in n) {
            for (const child of n.children) {
                await traverse(child);
            }
        }
    }

    if (node) await traverse(node);
    return { textNodes, count: textNodes.length };
}

async function setMultipleTextContents(params: any) {
    const { text } = params || {};
    const results = [];
    for (const item of text) {
        try {
            await setTextContent({ nodeId: item.nodeId, text: item.text });
            results.push({ id: item.nodeId, success: true });
        } catch (e: any) {
            results.push({ id: item.nodeId, success: false, error: e.message });
        }
    }
    return { results };
}

async function setAutoLayout(params: any) {
    const { nodeId, layoutMode, itemSpacing, paddingLeft, paddingRight, paddingTop, paddingBottom, primaryAxisAlignItems, counterAxisAlignItems } = params || {};
    const node = await figma.getNodeByIdAsync(nodeId) as FrameNode;
    if (node && "layoutMode" in node) {
        if (layoutMode === "NONE") node.layoutMode = "NONE";
        else {
            node.layoutMode = layoutMode;
            if (itemSpacing !== undefined) node.itemSpacing = itemSpacing;
            if (paddingLeft !== undefined) node.paddingLeft = paddingLeft;
            if (paddingRight !== undefined) node.paddingRight = paddingRight;
            if (paddingTop !== undefined) node.paddingTop = paddingTop;
            if (paddingBottom !== undefined) node.paddingBottom = paddingBottom;
            if (primaryAxisAlignItems) node.primaryAxisAlignItems = primaryAxisAlignItems;
            if (counterAxisAlignItems) node.counterAxisAlignItems = counterAxisAlignItems;
        }
    }
    return { id: node?.id };
}

// Text properties
async function setFontName(params: any) {
    const { nodeId, family, style } = params;
    const node = await figma.getNodeByIdAsync(nodeId) as TextNode;
    await figma.loadFontAsync({ family, style });
    node.fontName = { family, style };
    return { id: node.id };
}
async function setFontSize(params: any) {
    const { nodeId, fontSize } = params;
    const node = await figma.getNodeByIdAsync(nodeId) as TextNode;
    await figma.loadFontAsync(node.fontName as FontName);
    node.fontSize = fontSize;
    return { id: node.id };
}
async function setFontWeight(params: any) { return setFontName(params); /* Reuse logic if weight passed as style */ }
async function setLetterSpacing(params: any) {
    const { nodeId, letterSpacing, unit = "PIXELS" } = params;
    const node = await figma.getNodeByIdAsync(nodeId) as TextNode;
    await figma.loadFontAsync(node.fontName as FontName);
    node.letterSpacing = { value: letterSpacing, unit: unit as "PIXELS" | "PERCENT" };
    return { id: node.id };
}
async function setLineHeight(params: any) {
    const { nodeId, lineHeight, unit = "PIXELS" } = params;
    const node = await figma.getNodeByIdAsync(nodeId) as TextNode;
    await figma.loadFontAsync(node.fontName as FontName);
    // @ts-ignore
    node.lineHeight = { value: lineHeight, unit: unit };
    return { id: node.id };
}
async function setParagraphSpacing(params: any) {
    const { nodeId, paragraphSpacing } = params;
    const node = await figma.getNodeByIdAsync(nodeId) as TextNode;
    await figma.loadFontAsync(node.fontName as FontName);
    node.paragraphSpacing = paragraphSpacing;
    return { id: node.id };
}
async function setTextCase(params: any) {
    const { nodeId, textCase } = params;
    const node = await figma.getNodeByIdAsync(nodeId) as TextNode;
    await figma.loadFontAsync(node.fontName as FontName);
    node.textCase = textCase;
    return { id: node.id };
}
async function setTextDecoration(params: any) {
    const { nodeId, textDecoration } = params;
    const node = await figma.getNodeByIdAsync(nodeId) as TextNode;
    await figma.loadFontAsync(node.fontName as FontName);
    node.textDecoration = textDecoration;
    return { id: node.id };
}
async function getStyledTextSegments(params: any) {
    const { nodeId, property } = params || {};
    const node = await figma.getNodeByIdAsync(nodeId) as TextNode;
    // @ts-ignore
    const segments = node.getStyledTextSegments([property]);
    return { segments };
}
async function loadFontAsyncWrapper(params: any) {
    const { family, style } = params;
    await figma.loadFontAsync({ family, style });
    return { success: true };
}

// Effects
async function setEffects(params: any) {
    const { nodeId, effects } = params;
    const node = await figma.getNodeByIdAsync(nodeId) as SceneNode & BlendMixin;
    // Clean effects (convert from simple JSON to Figma types if needed)
    node.effects = effects;
    return { id: node.id };
}
async function setEffectStyleId(params: any) {
    const { nodeId, effectStyleId } = params;
    const node = await figma.getNodeByIdAsync(nodeId) as SceneNode & BlendMixin;
    node.effectStyleId = effectStyleId;
    return { id: node.id };
}
async function setTextStyleId(params: any) {
    const { nodeId, textStyleId } = params;
    const node = await figma.getNodeByIdAsync(nodeId) as TextNode;
    node.textStyleId = textStyleId;
    return { id: node.id };
}

// Group/Ungroup
async function groupNodes(params: any) {
    const { nodeIds, name } = params;
    const nodes = await Promise.all(nodeIds.map((id: string) => figma.getNodeByIdAsync(id)));
    // @ts-ignore
    const validNodes = nodes.filter(n => n) as SceneNode[];
    const parent = validNodes[0].parent;
    if (validNodes.length > 0 && parent) {
        const group = figma.group(validNodes, parent);
        if (name) group.name = name;
        return { id: group.id };
    }
    throw new Error("Could not group nodes");
}
async function ungroupNodes(params: any) {
    const { nodeId } = params;
    const node = await figma.getNodeByIdAsync(nodeId) as GroupNode;
    if (node && (node.type === "GROUP" || node.type === "FRAME")) {
        const children = figma.ungroup(node);
        return { count: children.length };
    }
    throw new Error("Node cannot be ungrouped");
}
async function flattenNode(params: any) {
    const { nodeId } = params;
    const node = await figma.getNodeByIdAsync(nodeId) as VectorNode; // approx
    // @ts-ignore
    if (node && node.flatten) {
        // @ts-ignore
        const flat = node.flatten();
        return { id: flat.id };
    }
    throw new Error("Flatten not supported");
}
async function insertChild(params: any) {
    const { parentId, childId, index } = params;
    const parent = await figma.getNodeByIdAsync(parentId) as ChildrenMixin;
    const child = await figma.getNodeByIdAsync(childId) as SceneNode;
    if (parent && child) {
        if (index !== undefined) parent.insertChild(index, child);
        else parent.appendChild(child);
        return { success: true };
    }
    throw new Error("Invalid parent or child");
}
