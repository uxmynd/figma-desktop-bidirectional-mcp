/// <reference types="@figma/plugin-typings" />

// ============================================================================
// Figma MCP Plugin - Complete Handler Implementation (72 tools)
// Target: ES6 (no spread, no optional chaining, no const destructuring with rest)
// Single file - NO imports/exports
// ============================================================================

// --------------------------------------------------------------------------
// Helper Functions
// --------------------------------------------------------------------------

function getEditorType(): string {
  return figma.editorType as string;
}

function isFigJam(): boolean {
  return getEditorType() === 'figjam';
}

async function safeGetNode(nodeId: string): Promise<BaseNode> {
  var node = await figma.getNodeByIdAsync(nodeId);
  if (!node) {
    throw new Error('Node not found: ' + nodeId);
  }
  return node;
}

async function safeGetSceneNode(nodeId: string): Promise<SceneNode> {
  var node = await safeGetNode(nodeId);
  if (!('visible' in node)) {
    throw new Error('Node is not a SceneNode: ' + nodeId);
  }
  return node as SceneNode;
}

function makeSolidPaint(r: number, g: number, b: number, a?: number): SolidPaint {
  var paintObj: any = {
    type: 'SOLID',
    color: { r: r, g: g, b: b }
  };
  if (a !== undefined && a !== null && a < 1) {
    paintObj.opacity = a;
  }
  return paintObj as SolidPaint;
}

// --------------------------------------------------------------------------
// Document & Pages (6)
// --------------------------------------------------------------------------

async function handleGetDocumentInfo(_params: any): Promise<any> {
  var page = figma.currentPage;
  var children: any[] = [];
  for (var i = 0; i < page.children.length; i++) {
    var child = page.children[i];
    children.push({
      id: child.id,
      name: child.name,
      type: child.type
    });
  }
  return {
    name: page.name,
    id: page.id,
    type: page.type,
    editorType: getEditorType(),
    children: children
  };
}

async function handleGetSelection(_params: any): Promise<any> {
  var sel = figma.currentPage.selection;
  var selection: any[] = [];
  for (var i = 0; i < sel.length; i++) {
    var node = sel[i];
    selection.push({
      id: node.id,
      name: node.name,
      type: node.type,
      visible: node.visible
    });
  }
  return {
    editorType: getEditorType(),
    selectionCount: sel.length,
    selection: selection
  };
}

async function handleGetPages(_params: any): Promise<any> {
  var pages: any[] = [];
  for (var i = 0; i < figma.root.children.length; i++) {
    var page = figma.root.children[i];
    pages.push({
      id: page.id,
      name: page.name,
      type: page.type
    });
  }
  return { pages: pages };
}

async function handleSetCurrentPage(params: any): Promise<any> {
  var pageId = params && params.pageId;
  if (!pageId) throw new Error('Missing pageId');

  var found: PageNode | null = null;
  for (var i = 0; i < figma.root.children.length; i++) {
    if (figma.root.children[i].id === pageId) {
      found = figma.root.children[i];
      break;
    }
  }
  if (!found) throw new Error('Page not found: ' + pageId);

  figma.currentPage = found;
  return { success: true, pageId: found.id, pageName: found.name };
}

async function handleCreatePage(params: any): Promise<any> {
  var name = (params && params.name) || 'New Page';
  var page = figma.createPage();
  page.name = name;
  return { id: page.id, name: page.name };
}

async function handleDeletePage(params: any): Promise<any> {
  var pageId = params && params.pageId;
  if (!pageId) throw new Error('Missing pageId');

  if (figma.root.children.length <= 1) {
    throw new Error('Cannot delete the last page');
  }

  var found: PageNode | null = null;
  for (var i = 0; i < figma.root.children.length; i++) {
    if (figma.root.children[i].id === pageId) {
      found = figma.root.children[i];
      break;
    }
  }
  if (!found) throw new Error('Page not found: ' + pageId);

  var pageName = found.name;
  found.remove();
  return { success: true, deleted: pageName };
}

// --------------------------------------------------------------------------
// Creating Nodes (12)
// --------------------------------------------------------------------------

async function handleCreateFrame(params: any): Promise<any> {
  var p = params || {};
  var x = p.x || 0;
  var y = p.y || 0;
  var width = p.width || 100;
  var height = p.height || 100;
  var name = p.name || 'Frame';
  var fillColor = p.fillColor;

  if (isFigJam()) {
    var sticky = figma.createSticky();
    sticky.x = x;
    sticky.y = y;
    if (fillColor) {
      sticky.fills = [makeSolidPaint(
        parseFloat(fillColor.r),
        parseFloat(fillColor.g),
        parseFloat(fillColor.b),
        fillColor.a !== undefined ? parseFloat(fillColor.a) : 1
      )];
    }
    figma.currentPage.appendChild(sticky);
    figma.currentPage.selection = [sticky];
    figma.viewport.scrollAndZoomIntoView([sticky]);
    return { id: sticky.id, name: sticky.name, editorType: 'figjam', type: 'sticky' };
  }

  var frame = figma.createFrame();
  frame.x = x;
  frame.y = y;
  frame.resize(width, height);
  frame.name = name;
  if (fillColor) {
    frame.fills = [makeSolidPaint(
      parseFloat(fillColor.r),
      parseFloat(fillColor.g),
      parseFloat(fillColor.b),
      fillColor.a !== undefined ? parseFloat(fillColor.a) : 1
    )];
  }
  figma.currentPage.appendChild(frame);
  figma.currentPage.selection = [frame];
  figma.viewport.scrollAndZoomIntoView([frame]);
  return { id: frame.id, name: frame.name, editorType: 'figma', type: 'frame' };
}

async function handleCreateRectangle(params: any): Promise<any> {
  var p = params || {};
  var x = p.x || 0;
  var y = p.y || 0;
  var width = p.width || 100;
  var height = p.height || 100;
  var name = p.name || 'Rectangle';
  var fillColor = p.fillColor;

  if (isFigJam()) {
    var shape = figma.createShapeWithText();
    shape.x = x;
    shape.y = y;
    shape.resize(width, height);
    shape.shapeType = 'SQUARE';
    if (fillColor) {
      shape.fills = [makeSolidPaint(
        parseFloat(fillColor.r),
        parseFloat(fillColor.g),
        parseFloat(fillColor.b),
        fillColor.a !== undefined ? parseFloat(fillColor.a) : 1
      )];
    }
    figma.currentPage.appendChild(shape);
    figma.currentPage.selection = [shape];
    return { id: shape.id, name: name, editorType: 'figjam', type: 'shape' };
  }

  var rect = figma.createRectangle();
  rect.x = x;
  rect.y = y;
  rect.resize(width, height);
  rect.name = name;
  if (fillColor) {
    rect.fills = [makeSolidPaint(
      parseFloat(fillColor.r),
      parseFloat(fillColor.g),
      parseFloat(fillColor.b),
      fillColor.a !== undefined ? parseFloat(fillColor.a) : 1
    )];
  }
  figma.currentPage.appendChild(rect);
  figma.currentPage.selection = [rect];
  return { id: rect.id, name: rect.name, editorType: 'figma', type: 'rectangle' };
}

async function handleCreateEllipse(params: any): Promise<any> {
  var p = params || {};
  var x = p.x || 0;
  var y = p.y || 0;
  var width = p.width || 100;
  var height = p.height || 100;
  var name = p.name || 'Ellipse';
  var fillColor = p.fillColor;

  var ellipse = figma.createEllipse();
  ellipse.x = x;
  ellipse.y = y;
  ellipse.resize(width, height);
  ellipse.name = name;
  if (fillColor) {
    ellipse.fills = [makeSolidPaint(
      parseFloat(fillColor.r),
      parseFloat(fillColor.g),
      parseFloat(fillColor.b),
      fillColor.a !== undefined ? parseFloat(fillColor.a) : 1
    )];
  }
  figma.currentPage.appendChild(ellipse);
  figma.currentPage.selection = [ellipse];
  return { id: ellipse.id, name: ellipse.name, editorType: getEditorType(), type: 'ellipse' };
}

async function handleCreateLine(params: any): Promise<any> {
  var p = params || {};
  var startX = p.startX || 0;
  var startY = p.startY || 0;
  var endX = (p.endX !== undefined) ? p.endX : 100;
  var endY = (p.endY !== undefined) ? p.endY : 0;
  var name = p.name || 'Line';

  var line = figma.createLine();
  line.x = startX;
  line.y = startY;

  var dx = endX - startX;
  var dy = endY - startY;
  var length = Math.sqrt(dx * dx + dy * dy);
  var angle = Math.atan2(dy, dx) * (180 / Math.PI);

  line.resize(length, 0);
  line.rotation = -angle;
  line.name = name;

  if (p.strokeColor) {
    line.strokes = [makeSolidPaint(
      parseFloat(p.strokeColor.r),
      parseFloat(p.strokeColor.g),
      parseFloat(p.strokeColor.b),
      p.strokeColor.a !== undefined ? parseFloat(p.strokeColor.a) : 1
    )];
  }

  figma.currentPage.appendChild(line);
  figma.currentPage.selection = [line];
  return { id: line.id, name: line.name, type: 'line' };
}

async function handleCreatePolygon(params: any): Promise<any> {
  var p = params || {};
  var x = p.x || 0;
  var y = p.y || 0;
  var width = p.width || 100;
  var height = p.height || 100;
  var pointCount = p.pointCount || 3;
  var name = p.name || 'Polygon';

  var polygon = figma.createPolygon();
  polygon.x = x;
  polygon.y = y;
  polygon.resize(width, height);
  polygon.pointCount = pointCount;
  polygon.name = name;

  if (p.fillColor) {
    polygon.fills = [makeSolidPaint(
      parseFloat(p.fillColor.r),
      parseFloat(p.fillColor.g),
      parseFloat(p.fillColor.b),
      p.fillColor.a !== undefined ? parseFloat(p.fillColor.a) : 1
    )];
  }

  figma.currentPage.appendChild(polygon);
  figma.currentPage.selection = [polygon];
  return { id: polygon.id, name: polygon.name, type: 'polygon' };
}

async function handleCreateStar(params: any): Promise<any> {
  var p = params || {};
  var x = p.x || 0;
  var y = p.y || 0;
  var width = p.width || 100;
  var height = p.height || 100;
  var pointCount = p.pointCount || 5;
  var innerRadius = (p.innerRadius !== undefined) ? p.innerRadius : 0.382;
  var name = p.name || 'Star';

  var star = figma.createStar();
  star.x = x;
  star.y = y;
  star.resize(width, height);
  star.pointCount = pointCount;
  star.innerRadius = innerRadius;
  star.name = name;

  if (p.fillColor) {
    star.fills = [makeSolidPaint(
      parseFloat(p.fillColor.r),
      parseFloat(p.fillColor.g),
      parseFloat(p.fillColor.b),
      p.fillColor.a !== undefined ? parseFloat(p.fillColor.a) : 1
    )];
  }

  figma.currentPage.appendChild(star);
  figma.currentPage.selection = [star];
  return { id: star.id, name: star.name, type: 'star' };
}

async function handleCreateText(params: any): Promise<any> {
  var p = params || {};
  var x = p.x || 0;
  var y = p.y || 0;
  var text = p.text || p.characters || 'Text';
  var fontSize = p.fontSize || 14;
  var name = p.name || 'Text';
  var fontFamily = p.fontFamily || 'Inter';
  var fontStyle = p.fontStyle || 'Regular';

  var textNode = figma.createText();
  textNode.x = x;
  textNode.y = y;
  textNode.name = name;

  await figma.loadFontAsync({ family: fontFamily, style: fontStyle });
  textNode.fontName = { family: fontFamily, style: fontStyle };
  textNode.fontSize = parseInt(String(fontSize));
  textNode.characters = text;

  if (p.fillColor) {
    textNode.fills = [makeSolidPaint(
      parseFloat(p.fillColor.r),
      parseFloat(p.fillColor.g),
      parseFloat(p.fillColor.b),
      p.fillColor.a !== undefined ? parseFloat(p.fillColor.a) : 1
    )];
  }

  figma.currentPage.appendChild(textNode);
  figma.currentPage.selection = [textNode];
  return { id: textNode.id, name: textNode.name, type: 'text' };
}

async function handleCreateComponent(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;

  if (nodeId) {
    var node = await safeGetSceneNode(nodeId) as FrameNode;
    var comp = figma.createComponentFromNode(node);
    return { id: comp.id, name: comp.name, type: comp.type };
  }

  // Create a new empty component
  var component = figma.createComponent();
  component.x = p.x || 0;
  component.y = p.y || 0;
  component.resize(p.width || 100, p.height || 100);
  component.name = p.name || 'Component';

  figma.currentPage.appendChild(component);
  figma.currentPage.selection = [component];
  return { id: component.id, name: component.name, type: component.type };
}

async function handleCreateComponentSet(params: any): Promise<any> {
  var p = params || {};
  var nodeIds = p.nodeIds;
  if (!nodeIds || nodeIds.length === 0) throw new Error('Missing nodeIds array');

  var components: ComponentNode[] = [];
  for (var i = 0; i < nodeIds.length; i++) {
    var node = await safeGetNode(nodeIds[i]);
    if (node.type !== 'COMPONENT') {
      throw new Error('Node ' + nodeIds[i] + ' is not a COMPONENT');
    }
    components.push(node as ComponentNode);
  }

  var parent = components[0].parent as BaseNode & ChildrenMixin;
  var componentSet = figma.combineAsVariants(components, parent);
  return { id: componentSet.id, name: componentSet.name, type: componentSet.type };
}

async function handleCreateInstance(params: any): Promise<any> {
  var p = params || {};
  var componentId = p.componentId;
  if (!componentId) throw new Error('Missing componentId');

  var compNode = await safeGetNode(componentId);
  if (compNode.type !== 'COMPONENT') {
    throw new Error('Node is not a COMPONENT');
  }

  var instance = (compNode as ComponentNode).createInstance();
  if (p.x !== undefined) instance.x = p.x;
  if (p.y !== undefined) instance.y = p.y;

  figma.currentPage.appendChild(instance);
  figma.currentPage.selection = [instance];
  return { id: instance.id, name: instance.name, type: instance.type };
}

async function handleCreateBooleanOperation(params: any): Promise<any> {
  var p = params || {};
  var nodeIds = p.nodeIds;
  var operation = p.operation || 'UNION';

  if (!nodeIds || nodeIds.length < 2) {
    throw new Error('Need at least 2 nodeIds for boolean operation');
  }

  var nodes: SceneNode[] = [];
  for (var i = 0; i < nodeIds.length; i++) {
    nodes.push(await safeGetSceneNode(nodeIds[i]));
  }

  var result: BooleanOperationNode;
  if (operation === 'UNION') {
    result = figma.union(nodes, figma.currentPage);
  } else if (operation === 'SUBTRACT') {
    result = figma.subtract(nodes, figma.currentPage);
  } else if (operation === 'INTERSECT') {
    result = figma.intersect(nodes, figma.currentPage);
  } else if (operation === 'EXCLUDE') {
    result = figma.exclude(nodes, figma.currentPage);
  } else {
    throw new Error('Invalid operation: ' + operation + '. Use UNION, SUBTRACT, INTERSECT, or EXCLUDE');
  }

  if (p.name) result.name = p.name;
  return { id: result.id, name: result.name, type: result.type };
}

async function handleCreateSection(params: any): Promise<any> {
  var p = params || {};
  var x = p.x || 0;
  var y = p.y || 0;
  var width = p.width || 500;
  var height = p.height || 500;
  var name = p.name || 'Section';

  var section = figma.createSection();
  section.x = x;
  section.y = y;
  section.resizeWithoutConstraints(width, height);
  section.name = name;

  if (p.fillColor) {
    section.fills = [makeSolidPaint(
      parseFloat(p.fillColor.r),
      parseFloat(p.fillColor.g),
      parseFloat(p.fillColor.b),
      p.fillColor.a !== undefined ? parseFloat(p.fillColor.a) : 1
    )];
  }

  figma.currentPage.appendChild(section);
  return { id: section.id, name: section.name, type: section.type };
}

// --------------------------------------------------------------------------
// Reading Nodes (8)
// --------------------------------------------------------------------------

async function handleGetNodeById(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  if (!nodeId) throw new Error('Missing nodeId');

  var node = await safeGetNode(nodeId);
  var result: any = {
    id: node.id,
    name: ('name' in node) ? (node as any).name : undefined,
    type: node.type
  };

  // Add SceneNode properties
  if ('visible' in node) {
    var sn = node as SceneNode;
    result.visible = sn.visible;
    result.locked = sn.locked;
  }

  // Add geometry properties
  if ('x' in node) {
    result.x = (node as any).x;
    result.y = (node as any).y;
  }
  if ('width' in node) {
    result.width = (node as any).width;
    result.height = (node as any).height;
  }
  if ('rotation' in node) {
    result.rotation = (node as any).rotation;
  }
  if ('opacity' in node) {
    result.opacity = (node as any).opacity;
  }
  if ('blendMode' in node) {
    result.blendMode = (node as any).blendMode;
  }

  // Fills and strokes
  if ('fills' in node) {
    result.fills = (node as any).fills;
  }
  if ('strokes' in node) {
    result.strokes = (node as any).strokes;
    result.strokeWeight = (node as any).strokeWeight;
    result.strokeAlign = (node as any).strokeAlign;
  }

  // Effects
  if ('effects' in node) {
    result.effects = (node as any).effects;
  }

  // Corner radius
  if ('cornerRadius' in node) {
    result.cornerRadius = (node as any).cornerRadius;
  }

  // Auto-layout properties
  if ('layoutMode' in node) {
    var frame = node as FrameNode;
    result.layoutMode = frame.layoutMode;
    result.primaryAxisSizingMode = frame.primaryAxisSizingMode;
    result.counterAxisSizingMode = frame.counterAxisSizingMode;
    result.paddingTop = frame.paddingTop;
    result.paddingRight = frame.paddingRight;
    result.paddingBottom = frame.paddingBottom;
    result.paddingLeft = frame.paddingLeft;
    result.itemSpacing = frame.itemSpacing;
    result.primaryAxisAlignItems = frame.primaryAxisAlignItems;
    result.counterAxisAlignItems = frame.counterAxisAlignItems;
  }

  // Text properties
  if (node.type === 'TEXT') {
    var textNode = node as TextNode;
    result.characters = textNode.characters;
    result.fontSize = textNode.fontSize;
    result.fontName = textNode.fontName;
    result.textAlignHorizontal = textNode.textAlignHorizontal;
    result.textAlignVertical = textNode.textAlignVertical;
    result.lineHeight = textNode.lineHeight;
    result.letterSpacing = textNode.letterSpacing;
  }

  // Children count
  if ('children' in node) {
    result.childrenCount = (node as any).children.length;
  }

  // Constraints
  if ('constraints' in node) {
    result.constraints = (node as any).constraints;
  }

  // Component properties
  if (node.type === 'COMPONENT') {
    result.key = (node as ComponentNode).key;
  }
  if (node.type === 'INSTANCE') {
    var inst = node as InstanceNode;
    result.mainComponentId = inst.mainComponent ? inst.mainComponent.id : null;
  }

  return result;
}

async function handleGetNodesInFrame(params: any): Promise<any> {
  var p = params || {};
  var frameId = p.frameId || p.nodeId;
  if (!frameId) throw new Error('Missing frameId');

  var node = await safeGetNode(frameId);
  if (!('children' in node)) {
    throw new Error('Node does not have children');
  }

  var parentNode = node as BaseNode & ChildrenMixin;
  var children: any[] = [];
  for (var i = 0; i < parentNode.children.length; i++) {
    var child = parentNode.children[i] as SceneNode;
    children.push({
      id: child.id,
      name: child.name,
      type: child.type,
      visible: child.visible,
      x: ('x' in child) ? child.x : undefined,
      y: ('y' in child) ? child.y : undefined,
      width: ('width' in child) ? child.width : undefined,
      height: ('height' in child) ? child.height : undefined
    });
  }

  return { frameId: frameId, children: children };
}

async function handleGetLocalComponents(_params: any): Promise<any> {
  var comps = figma.root.findAllWithCriteria({ types: ['COMPONENT'] });
  var components: any[] = [];
  for (var i = 0; i < comps.length; i++) {
    var c = comps[i] as ComponentNode;
    components.push({
      id: c.id,
      name: c.name,
      key: c.key
    });
  }
  return { components: components };
}

async function handleGetLocalStyles(_params: any): Promise<any> {
  var paintStyles = figma.getLocalPaintStyles();
  var textStyles = figma.getLocalTextStyles();
  var effectStyles = figma.getLocalEffectStyles();
  var gridStyles = figma.getLocalGridStyles();

  var paint: any[] = [];
  for (var i = 0; i < paintStyles.length; i++) {
    paint.push({
      id: paintStyles[i].id,
      name: paintStyles[i].name,
      key: paintStyles[i].key,
      type: 'PAINT'
    });
  }

  var text: any[] = [];
  for (var j = 0; j < textStyles.length; j++) {
    text.push({
      id: textStyles[j].id,
      name: textStyles[j].name,
      key: textStyles[j].key,
      type: 'TEXT'
    });
  }

  var effect: any[] = [];
  for (var k = 0; k < effectStyles.length; k++) {
    effect.push({
      id: effectStyles[k].id,
      name: effectStyles[k].name,
      key: effectStyles[k].key,
      type: 'EFFECT'
    });
  }

  var grid: any[] = [];
  for (var l = 0; l < gridStyles.length; l++) {
    grid.push({
      id: gridStyles[l].id,
      name: gridStyles[l].name,
      key: gridStyles[l].key,
      type: 'GRID'
    });
  }

  return { styles: { paint: paint, text: text, effect: effect, grid: grid } };
}

async function handleGetLocalVariables(_params: any): Promise<any> {
  var allVars = figma.variables.getLocalVariables();
  var variables: any[] = [];

  for (var i = 0; i < allVars.length; i++) {
    var v = allVars[i];
    variables.push({
      id: v.id,
      name: v.name,
      resolvedType: v.resolvedType,
      valuesByMode: v.valuesByMode
    });
  }

  return { variables: variables };
}

async function handleGetVariableCollections(_params: any): Promise<any> {
  var allCollections = figma.variables.getLocalVariableCollections();
  var collections: any[] = [];

  for (var i = 0; i < allCollections.length; i++) {
    var c = allCollections[i];
    var modes: any[] = [];
    for (var j = 0; j < c.modes.length; j++) {
      modes.push({
        modeId: c.modes[j].modeId,
        name: c.modes[j].name
      });
    }
    collections.push({
      id: c.id,
      name: c.name,
      modes: modes,
      variableIds: c.variableIds
    });
  }

  return { collections: collections };
}

async function handleScanNodes(params: any): Promise<any> {
  var p = params || {};
  var namePattern = p.name || p.namePattern;
  var nodeType = p.type || p.nodeType;

  var allNodes = figma.currentPage.findAll(function(node: BaseNode) {
    var match = true;
    if (namePattern) {
      var regex = new RegExp(namePattern, 'i');
      match = match && regex.test(node.name);
    }
    if (nodeType) {
      match = match && (node.type === nodeType);
    }
    return match;
  });

  var nodes: any[] = [];
  for (var i = 0; i < allNodes.length; i++) {
    var n = allNodes[i];
    nodes.push({
      id: n.id,
      name: n.name,
      type: n.type
    });
  }

  return { nodes: nodes };
}

async function handleExportNode(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  if (!nodeId) throw new Error('Missing nodeId');

  var node = await safeGetSceneNode(nodeId);
  var format = (p.format || 'PNG').toUpperCase();
  var scale = p.scale || 1;

  if (format !== 'PNG' && format !== 'SVG' && format !== 'PDF' && format !== 'JPG') {
    throw new Error('Unsupported format: ' + format + '. Use PNG, SVG, PDF, or JPG');
  }

  var settings: ExportSettings;
  if (format === 'SVG') {
    settings = { format: 'SVG' };
  } else if (format === 'PDF') {
    settings = { format: 'PDF' };
  } else if (format === 'JPG') {
    settings = { format: 'JPG', constraint: { type: 'SCALE', value: scale } };
  } else {
    settings = { format: 'PNG', constraint: { type: 'SCALE', value: scale } };
  }

  var bytes = await (node as SceneNode & ExportMixin).exportAsync(settings);

  // Convert Uint8Array to base64
  var binary = '';
  for (var i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  // Figma plugin env doesn't have btoa, so we manually base64 encode
  var base64Chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  var base64 = '';
  var padding = '';
  var padCount = binary.length % 3;
  if (padCount > 0) {
    while (padCount < 3) {
      padding += '=';
      binary += '\0';
      padCount++;
    }
  }
  for (var idx = 0; idx < binary.length; idx += 3) {
    var n = (binary.charCodeAt(idx) << 16) | (binary.charCodeAt(idx + 1) << 8) | binary.charCodeAt(idx + 2);
    base64 += base64Chars[(n >>> 18) & 63];
    base64 += base64Chars[(n >>> 12) & 63];
    base64 += base64Chars[(n >>> 6) & 63];
    base64 += base64Chars[n & 63];
  }
  if (padding) {
    base64 = base64.slice(0, base64.length - padding.length) + padding;
  }

  return {
    id: node.id,
    name: node.name,
    format: format,
    data: base64
  };
}

// --------------------------------------------------------------------------
// Transform (8)
// --------------------------------------------------------------------------

async function handleMoveNode(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  if (!nodeId) throw new Error('Missing nodeId');

  var node = await safeGetSceneNode(nodeId);
  if (p.x !== undefined) node.x = p.x;
  if (p.y !== undefined) node.y = p.y;

  return { id: node.id, x: node.x, y: node.y };
}

async function handleResizeNode(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  if (!nodeId) throw new Error('Missing nodeId');

  var node = await safeGetSceneNode(nodeId);
  var width = (p.width !== undefined) ? p.width : (node as any).width;
  var height = (p.height !== undefined) ? p.height : (node as any).height;

  (node as GeometryMixin & LayoutMixin).resize(width, height);
  return { id: node.id, width: (node as any).width, height: (node as any).height };
}

async function handleSetRotation(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  if (!nodeId) throw new Error('Missing nodeId');
  if (p.rotation === undefined) throw new Error('Missing rotation');

  var node = await safeGetSceneNode(nodeId);
  (node as any).rotation = p.rotation;

  return { id: node.id, rotation: (node as any).rotation };
}

async function handleRenameNode(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  if (!nodeId) throw new Error('Missing nodeId');
  if (!p.name) throw new Error('Missing name');

  var node = await safeGetSceneNode(nodeId);
  node.name = p.name;

  return { id: node.id, name: node.name };
}

async function handleCloneNode(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  if (!nodeId) throw new Error('Missing nodeId');

  var node = await safeGetSceneNode(nodeId);
  var clone = node.clone();

  var offsetX = (p.offsetX !== undefined) ? p.offsetX : 20;
  var offsetY = (p.offsetY !== undefined) ? p.offsetY : 20;
  clone.x = node.x + offsetX;
  clone.y = node.y + offsetY;

  return { id: clone.id, name: clone.name, type: clone.type };
}

async function handleDeleteNode(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  if (!nodeId) throw new Error('Missing nodeId');

  var node = await safeGetNode(nodeId);
  var nodeName = ('name' in node) ? (node as any).name : nodeId;
  node.remove();

  return { success: true, deleted: nodeName };
}

async function handleSetVisible(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  if (!nodeId) throw new Error('Missing nodeId');
  if (p.visible === undefined) throw new Error('Missing visible');

  var node = await safeGetSceneNode(nodeId);
  node.visible = !!p.visible;

  return { id: node.id, visible: node.visible };
}

async function handleSetLocked(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  if (!nodeId) throw new Error('Missing nodeId');
  if (p.locked === undefined) throw new Error('Missing locked');

  var node = await safeGetSceneNode(nodeId);
  node.locked = !!p.locked;

  return { id: node.id, locked: node.locked };
}

// --------------------------------------------------------------------------
// Fill & Stroke (6)
// --------------------------------------------------------------------------

async function handleSetFillColor(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  var color = p.color;
  if (!nodeId) throw new Error('Missing nodeId');
  if (!color) throw new Error('Missing color');

  var node = await safeGetSceneNode(nodeId);
  if (!('fills' in node)) throw new Error('Node does not support fills');

  var r = parseFloat(color.r);
  var g = parseFloat(color.g);
  var b = parseFloat(color.b);
  var a = (color.a !== undefined) ? parseFloat(color.a) : 1;

  (node as GeometryMixin).fills = [makeSolidPaint(r, g, b, a)];
  return { id: node.id, name: node.name };
}

async function handleSetGradientFill(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  if (!nodeId) throw new Error('Missing nodeId');

  var node = await safeGetSceneNode(nodeId);
  if (!('fills' in node)) throw new Error('Node does not support fills');

  var gradientType = p.gradientType || 'GRADIENT_LINEAR';
  var stops = p.stops || [];

  if (stops.length < 2) {
    throw new Error('Gradient needs at least 2 color stops');
  }

  var gradientStops: ColorStop[] = [];
  for (var i = 0; i < stops.length; i++) {
    var stop = stops[i];
    gradientStops.push({
      position: stop.position,
      color: {
        r: parseFloat(stop.color.r),
        g: parseFloat(stop.color.g),
        b: parseFloat(stop.color.b),
        a: (stop.color.a !== undefined) ? parseFloat(stop.color.a) : 1
      }
    });
  }

  var gradientTransform: Transform = p.gradientTransform || [[1, 0, 0], [0, 1, 0]];

  var gradientPaint: GradientPaint = {
    type: gradientType,
    gradientTransform: gradientTransform,
    gradientStops: gradientStops
  };

  (node as GeometryMixin).fills = [gradientPaint];
  return { id: node.id, name: node.name };
}

async function handleSetImageFill(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  if (!nodeId) throw new Error('Missing nodeId');

  var node = await safeGetSceneNode(nodeId);
  if (!('fills' in node)) throw new Error('Node does not support fills');

  if (p.imageBytes) {
    // If raw bytes provided (Uint8Array), use figma.createImage
    var imageData: Uint8Array;
    if (Array.isArray(p.imageBytes)) {
      imageData = new Uint8Array(p.imageBytes);
    } else {
      imageData = p.imageBytes;
    }
    var image = figma.createImage(imageData);
    var imagePaint: ImagePaint = {
      type: 'IMAGE',
      scaleMode: p.scaleMode || 'FILL',
      imageHash: image.hash
    };
    (node as GeometryMixin).fills = [imagePaint];
    return { id: node.id, name: node.name };
  }

  // No direct URL fetch in Figma plugin sandbox
  throw new Error('Image fill requires imageBytes (Uint8Array). URL-based image loading is not supported in plugin sandbox. Send image as byte array.');
}

async function handleSetStrokeColor(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  var color = p.color;
  if (!nodeId) throw new Error('Missing nodeId');
  if (!color) throw new Error('Missing color');

  var node = await safeGetSceneNode(nodeId);
  if (!('strokes' in node)) throw new Error('Node does not support strokes');

  var r = parseFloat(color.r);
  var g = parseFloat(color.g);
  var b = parseFloat(color.b);
  var a = (color.a !== undefined) ? parseFloat(color.a) : 1;

  (node as GeometryMixin).strokes = [makeSolidPaint(r, g, b, a)];
  return { id: node.id, name: node.name };
}

async function handleSetStrokeWeight(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  if (!nodeId) throw new Error('Missing nodeId');
  if (p.weight === undefined && p.strokeWeight === undefined) throw new Error('Missing weight');

  var node = await safeGetSceneNode(nodeId);
  if (!('strokeWeight' in node)) throw new Error('Node does not support strokes');

  (node as GeometryMixin).strokeWeight = p.weight || p.strokeWeight;
  return { id: node.id, name: node.name };
}

async function handleRemoveFill(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  if (!nodeId) throw new Error('Missing nodeId');

  var node = await safeGetSceneNode(nodeId);
  if (!('fills' in node)) throw new Error('Node does not support fills');

  (node as GeometryMixin).fills = [];
  return { id: node.id, name: node.name };
}

// --------------------------------------------------------------------------
// Effects (6)
// --------------------------------------------------------------------------

async function handleSetOpacity(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  if (!nodeId) throw new Error('Missing nodeId');
  if (p.opacity === undefined) throw new Error('Missing opacity');

  var node = await safeGetSceneNode(nodeId);
  if (!('opacity' in node)) throw new Error('Node does not support opacity');

  (node as BlendMixin).opacity = p.opacity;
  return { id: node.id, opacity: (node as BlendMixin).opacity };
}

async function handleSetCornerRadius(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  if (!nodeId) throw new Error('Missing nodeId');

  var node = await safeGetSceneNode(nodeId);
  if (!('cornerRadius' in node)) throw new Error('Node does not support corner radius');

  var rectNode = node as RectangleNode;

  // Individual corners
  if (p.topLeft !== undefined || p.topRight !== undefined || p.bottomRight !== undefined || p.bottomLeft !== undefined) {
    rectNode.topLeftRadius = (p.topLeft !== undefined) ? p.topLeft : 0;
    rectNode.topRightRadius = (p.topRight !== undefined) ? p.topRight : 0;
    rectNode.bottomRightRadius = (p.bottomRight !== undefined) ? p.bottomRight : 0;
    rectNode.bottomLeftRadius = (p.bottomLeft !== undefined) ? p.bottomLeft : 0;
  } else if (p.radius !== undefined || p.cornerRadius !== undefined) {
    rectNode.cornerRadius = p.radius || p.cornerRadius;
  }

  return { id: node.id, cornerRadius: rectNode.cornerRadius };
}

async function handleSetBlendMode(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  if (!nodeId) throw new Error('Missing nodeId');
  if (!p.blendMode) throw new Error('Missing blendMode');

  var node = await safeGetSceneNode(nodeId);
  if (!('blendMode' in node)) throw new Error('Node does not support blend mode');

  (node as BlendMixin).blendMode = p.blendMode;
  return { id: node.id, blendMode: (node as BlendMixin).blendMode };
}

async function handleAddDropShadow(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  if (!nodeId) throw new Error('Missing nodeId');

  var node = await safeGetSceneNode(nodeId);
  if (!('effects' in node)) throw new Error('Node does not support effects');

  var blendNode = node as BlendMixin;
  var existingEffects: Effect[] = [];
  var currentEffects = blendNode.effects;
  for (var i = 0; i < currentEffects.length; i++) {
    existingEffects.push(currentEffects[i]);
  }

  var color = p.color || { r: 0, g: 0, b: 0 };
  var shadowEffect: DropShadowEffect = {
    type: 'DROP_SHADOW',
    visible: true,
    blendMode: p.blendMode || 'NORMAL',
    color: {
      r: parseFloat(color.r) || 0,
      g: parseFloat(color.g) || 0,
      b: parseFloat(color.b) || 0,
      a: (color.a !== undefined) ? parseFloat(color.a) : 0.25
    },
    offset: {
      x: (p.offsetX !== undefined) ? p.offsetX : 0,
      y: (p.offsetY !== undefined) ? p.offsetY : 4
    },
    radius: (p.radius !== undefined) ? p.radius : 4,
    spread: (p.spread !== undefined) ? p.spread : 0
  };

  existingEffects.push(shadowEffect);
  blendNode.effects = existingEffects;

  return { id: node.id, effectsCount: blendNode.effects.length };
}

async function handleAddInnerShadow(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  if (!nodeId) throw new Error('Missing nodeId');

  var node = await safeGetSceneNode(nodeId);
  if (!('effects' in node)) throw new Error('Node does not support effects');

  var blendNode = node as BlendMixin;
  var existingEffects: Effect[] = [];
  var currentEffects = blendNode.effects;
  for (var i = 0; i < currentEffects.length; i++) {
    existingEffects.push(currentEffects[i]);
  }

  var color = p.color || { r: 0, g: 0, b: 0 };
  var innerShadowEffect: InnerShadowEffect = {
    type: 'INNER_SHADOW',
    visible: true,
    blendMode: p.blendMode || 'NORMAL',
    color: {
      r: parseFloat(color.r) || 0,
      g: parseFloat(color.g) || 0,
      b: parseFloat(color.b) || 0,
      a: (color.a !== undefined) ? parseFloat(color.a) : 0.25
    },
    offset: {
      x: (p.offsetX !== undefined) ? p.offsetX : 0,
      y: (p.offsetY !== undefined) ? p.offsetY : 4
    },
    radius: (p.radius !== undefined) ? p.radius : 4,
    spread: (p.spread !== undefined) ? p.spread : 0
  };

  existingEffects.push(innerShadowEffect);
  blendNode.effects = existingEffects;

  return { id: node.id, effectsCount: blendNode.effects.length };
}

async function handleAddBlur(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  if (!nodeId) throw new Error('Missing nodeId');

  var node = await safeGetSceneNode(nodeId);
  if (!('effects' in node)) throw new Error('Node does not support effects');

  var blendNode = node as BlendMixin;
  var existingEffects: Effect[] = [];
  var currentEffects = blendNode.effects;
  for (var i = 0; i < currentEffects.length; i++) {
    existingEffects.push(currentEffects[i]);
  }

  var blurType = p.blurType || 'LAYER_BLUR';
  var blurEffect: any = {
    type: (blurType === 'BACKGROUND_BLUR') ? 'BACKGROUND_BLUR' : 'LAYER_BLUR',
    visible: true,
    radius: (p.radius !== undefined) ? p.radius : 10
  };

  existingEffects.push(blurEffect);
  blendNode.effects = existingEffects;

  return { id: node.id, effectsCount: blendNode.effects.length };
}

// --------------------------------------------------------------------------
// Text Properties (8)
// --------------------------------------------------------------------------

async function handleSetFontFamily(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  if (!nodeId) throw new Error('Missing nodeId');
  if (!p.fontFamily && !p.family) throw new Error('Missing fontFamily');

  var node = await safeGetNode(nodeId);
  if (node.type !== 'TEXT') throw new Error('Node is not a TEXT node');

  var textNode = node as TextNode;
  var family = p.fontFamily || p.family;
  var style = p.fontStyle || 'Regular';

  await figma.loadFontAsync({ family: family, style: style });
  textNode.fontName = { family: family, style: style };

  return { id: textNode.id, fontFamily: family };
}

async function handleSetFontSize(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  if (!nodeId) throw new Error('Missing nodeId');
  if (p.fontSize === undefined && p.size === undefined) throw new Error('Missing fontSize');

  var node = await safeGetNode(nodeId);
  if (node.type !== 'TEXT') throw new Error('Node is not a TEXT node');

  var textNode = node as TextNode;
  await figma.loadFontAsync(textNode.fontName as FontName);
  textNode.fontSize = parseInt(String(p.fontSize || p.size));

  return { id: textNode.id, fontSize: textNode.fontSize };
}

async function handleSetFontWeight(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  if (!nodeId) throw new Error('Missing nodeId');
  if (!p.fontWeight && !p.weight) throw new Error('Missing fontWeight');

  var node = await safeGetNode(nodeId);
  if (node.type !== 'TEXT') throw new Error('Node is not a TEXT node');

  var textNode = node as TextNode;
  var currentFont = textNode.fontName as FontName;
  var weight = p.fontWeight || p.weight;

  // Map common weight names
  var styleMap: any = {
    '100': 'Thin',
    '200': 'Extra Light',
    '300': 'Light',
    '400': 'Regular',
    '500': 'Medium',
    '600': 'Semi Bold',
    '700': 'Bold',
    '800': 'Extra Bold',
    '900': 'Black'
  };

  var style = styleMap[String(weight)] || weight;

  await figma.loadFontAsync({ family: currentFont.family, style: style });
  textNode.fontName = { family: currentFont.family, style: style };

  return { id: textNode.id, fontWeight: style };
}

async function handleSetFontStyle(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  if (!nodeId) throw new Error('Missing nodeId');
  if (!p.fontStyle && !p.style) throw new Error('Missing fontStyle');

  var node = await safeGetNode(nodeId);
  if (node.type !== 'TEXT') throw new Error('Node is not a TEXT node');

  var textNode = node as TextNode;
  var currentFont = textNode.fontName as FontName;
  var style = p.fontStyle || p.style;

  await figma.loadFontAsync({ family: currentFont.family, style: style });
  textNode.fontName = { family: currentFont.family, style: style };

  return { id: textNode.id, fontStyle: style };
}

async function handleSetTextContent(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  if (!nodeId) throw new Error('Missing nodeId');
  if (p.text === undefined && p.characters === undefined && p.content === undefined) {
    throw new Error('Missing text content');
  }

  var node = await safeGetNode(nodeId);
  if (node.type !== 'TEXT') throw new Error('Node is not a TEXT node');

  var textNode = node as TextNode;
  await figma.loadFontAsync(textNode.fontName as FontName);
  textNode.characters = p.text || p.characters || p.content || '';

  return { id: textNode.id, text: textNode.characters };
}

async function handleSetTextAlign(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  if (!nodeId) throw new Error('Missing nodeId');

  var node = await safeGetNode(nodeId);
  if (node.type !== 'TEXT') throw new Error('Node is not a TEXT node');

  var textNode = node as TextNode;

  if (p.horizontal || p.textAlignHorizontal || p.alignH) {
    textNode.textAlignHorizontal = (p.horizontal || p.textAlignHorizontal || p.alignH) as TextNode['textAlignHorizontal'];
  }
  if (p.vertical || p.textAlignVertical || p.alignV) {
    textNode.textAlignVertical = (p.vertical || p.textAlignVertical || p.alignV) as TextNode['textAlignVertical'];
  }

  return {
    id: textNode.id,
    alignH: textNode.textAlignHorizontal,
    alignV: textNode.textAlignVertical
  };
}

async function handleSetLineHeight(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  if (!nodeId) throw new Error('Missing nodeId');

  var node = await safeGetNode(nodeId);
  if (node.type !== 'TEXT') throw new Error('Node is not a TEXT node');

  var textNode = node as TextNode;
  await figma.loadFontAsync(textNode.fontName as FontName);

  if (p.value !== undefined) {
    var unit = p.unit || 'PIXELS';
    if (unit === 'AUTO') {
      textNode.lineHeight = { unit: 'AUTO' };
    } else if (unit === 'PERCENT') {
      textNode.lineHeight = { unit: 'PERCENT', value: p.value };
    } else {
      textNode.lineHeight = { unit: 'PIXELS', value: p.value };
    }
  } else if (p.lineHeight !== undefined) {
    if (typeof p.lineHeight === 'number') {
      textNode.lineHeight = { unit: 'PIXELS', value: p.lineHeight };
    } else {
      textNode.lineHeight = p.lineHeight;
    }
  }

  return { id: textNode.id, lineHeight: textNode.lineHeight };
}

async function handleSetLetterSpacing(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  if (!nodeId) throw new Error('Missing nodeId');

  var node = await safeGetNode(nodeId);
  if (node.type !== 'TEXT') throw new Error('Node is not a TEXT node');

  var textNode = node as TextNode;
  await figma.loadFontAsync(textNode.fontName as FontName);

  if (p.value !== undefined) {
    var unit = p.unit || 'PIXELS';
    if (unit === 'PERCENT') {
      textNode.letterSpacing = { unit: 'PERCENT', value: p.value };
    } else {
      textNode.letterSpacing = { unit: 'PIXELS', value: p.value };
    }
  } else if (p.letterSpacing !== undefined) {
    if (typeof p.letterSpacing === 'number') {
      textNode.letterSpacing = { unit: 'PIXELS', value: p.letterSpacing };
    } else {
      textNode.letterSpacing = p.letterSpacing;
    }
  }

  return { id: textNode.id, letterSpacing: textNode.letterSpacing };
}

// --------------------------------------------------------------------------
// Auto-Layout (8)
// --------------------------------------------------------------------------

async function handleSetAutoLayout(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  if (!nodeId) throw new Error('Missing nodeId');

  var node = await safeGetNode(nodeId);
  if (node.type !== 'FRAME' && node.type !== 'COMPONENT' && node.type !== 'COMPONENT_SET') {
    throw new Error('Node must be a FRAME, COMPONENT, or COMPONENT_SET');
  }

  var frame = node as FrameNode;

  var layoutMode = p.layoutMode || p.mode || 'VERTICAL';
  frame.layoutMode = layoutMode;

  if (p.spacing !== undefined || p.itemSpacing !== undefined) {
    frame.itemSpacing = p.spacing || p.itemSpacing || 0;
  }

  if (p.padding !== undefined) {
    frame.paddingTop = p.padding;
    frame.paddingRight = p.padding;
    frame.paddingBottom = p.padding;
    frame.paddingLeft = p.padding;
  }
  if (p.paddingTop !== undefined) frame.paddingTop = p.paddingTop;
  if (p.paddingRight !== undefined) frame.paddingRight = p.paddingRight;
  if (p.paddingBottom !== undefined) frame.paddingBottom = p.paddingBottom;
  if (p.paddingLeft !== undefined) frame.paddingLeft = p.paddingLeft;

  if (p.primaryAxisAlignItems) {
    frame.primaryAxisAlignItems = p.primaryAxisAlignItems;
  }
  if (p.counterAxisAlignItems) {
    frame.counterAxisAlignItems = p.counterAxisAlignItems;
  }
  if (p.primaryAxisSizingMode) {
    frame.primaryAxisSizingMode = p.primaryAxisSizingMode;
  }
  if (p.counterAxisSizingMode) {
    frame.counterAxisSizingMode = p.counterAxisSizingMode;
  }

  return { id: frame.id, layoutMode: frame.layoutMode };
}

async function handleRemoveAutoLayout(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  if (!nodeId) throw new Error('Missing nodeId');

  var node = await safeGetNode(nodeId);
  if (!('layoutMode' in node)) throw new Error('Node does not support auto-layout');

  (node as FrameNode).layoutMode = 'NONE';
  return { id: (node as SceneNode).id };
}

async function handleSetLayoutSizing(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  if (!nodeId) throw new Error('Missing nodeId');

  var node = await safeGetNode(nodeId);
  if (!('layoutMode' in node)) throw new Error('Node does not support auto-layout');

  var frame = node as FrameNode;
  if (p.primaryAxisSizingMode) {
    frame.primaryAxisSizingMode = p.primaryAxisSizingMode;
  }
  if (p.counterAxisSizingMode) {
    frame.counterAxisSizingMode = p.counterAxisSizingMode;
  }

  return { id: frame.id };
}

async function handleSetLayoutPadding(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  if (!nodeId) throw new Error('Missing nodeId');

  var node = await safeGetNode(nodeId);
  if (!('layoutMode' in node)) throw new Error('Node does not support auto-layout');

  var frame = node as FrameNode;
  if (p.padding !== undefined) {
    frame.paddingTop = p.padding;
    frame.paddingRight = p.padding;
    frame.paddingBottom = p.padding;
    frame.paddingLeft = p.padding;
  }
  if (p.paddingTop !== undefined) frame.paddingTop = p.paddingTop;
  if (p.paddingRight !== undefined) frame.paddingRight = p.paddingRight;
  if (p.paddingBottom !== undefined) frame.paddingBottom = p.paddingBottom;
  if (p.paddingLeft !== undefined) frame.paddingLeft = p.paddingLeft;

  return { id: frame.id };
}

async function handleSetLayoutSpacing(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  if (!nodeId) throw new Error('Missing nodeId');

  var node = await safeGetNode(nodeId);
  if (!('layoutMode' in node)) throw new Error('Node does not support auto-layout');

  var frame = node as FrameNode;
  frame.itemSpacing = (p.spacing !== undefined) ? p.spacing : (p.itemSpacing || 0);

  return { id: frame.id, spacing: frame.itemSpacing };
}

async function handleSetLayoutAlign(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  if (!nodeId) throw new Error('Missing nodeId');
  if (!p.align && !p.layoutAlign) throw new Error('Missing align');

  var node = await safeGetSceneNode(nodeId);
  if (!('layoutAlign' in node)) throw new Error('Node does not support layoutAlign');

  (node as SceneNode & { layoutAlign: string }).layoutAlign = p.align || p.layoutAlign;
  return { id: node.id, align: (node as any).layoutAlign };
}

async function handleInsertInAutoLayout(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  var parentId = p.parentId;
  if (!nodeId) throw new Error('Missing nodeId');
  if (!parentId) throw new Error('Missing parentId');

  var node = await safeGetSceneNode(nodeId);
  var parent = await safeGetNode(parentId);

  if (!('layoutMode' in parent)) {
    throw new Error('Parent is not an auto-layout frame');
  }

  var parentFrame = parent as FrameNode;
  var index = (p.index !== undefined) ? p.index : parentFrame.children.length;
  parentFrame.insertChild(index, node);

  return { id: node.id, parentId: parentFrame.id, index: index };
}

async function handleSetLayoutWrap(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  if (!nodeId) throw new Error('Missing nodeId');

  var node = await safeGetNode(nodeId);
  if (!('layoutMode' in node)) throw new Error('Node does not support auto-layout');

  var frame = node as FrameNode;
  var wrap = p.wrap || p.layoutWrap || 'NO_WRAP';
  (frame as any).layoutWrap = wrap;

  return { id: frame.id, wrap: wrap };
}

// --------------------------------------------------------------------------
// Organizing (5)
// --------------------------------------------------------------------------

async function handleGroupNodes(params: any): Promise<any> {
  var p = params || {};
  var nodeIds = p.nodeIds;
  if (!nodeIds || nodeIds.length === 0) throw new Error('Missing nodeIds');

  var nodes: SceneNode[] = [];
  for (var i = 0; i < nodeIds.length; i++) {
    nodes.push(await safeGetSceneNode(nodeIds[i]));
  }

  var parent = nodes[0].parent as BaseNode & ChildrenMixin;
  var group = figma.group(nodes, parent);
  if (p.name) group.name = p.name;

  return { id: group.id, name: group.name, type: group.type };
}

async function handleUngroupNodes(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId || p.groupId;
  if (!nodeId) throw new Error('Missing nodeId');

  var node = await safeGetNode(nodeId);
  if (node.type !== 'GROUP') throw new Error('Node is not a GROUP');

  var group = node as GroupNode;
  var parent = group.parent as BaseNode & ChildrenMixin;
  var childCount = group.children.length;

  // Move children to parent
  var children: SceneNode[] = [];
  for (var i = 0; i < group.children.length; i++) {
    children.push(group.children[i]);
  }
  for (var j = 0; j < children.length; j++) {
    parent.appendChild(children[j]);
  }

  // Remove the now-empty group
  group.remove();

  return { success: true, childCount: childCount };
}

async function handleFlattenNode(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  if (!nodeId) throw new Error('Missing nodeId');

  var node = await safeGetSceneNode(nodeId);
  var flat = figma.flatten([node]);

  return { id: flat.id, name: flat.name, type: flat.type };
}

async function handleSetParent(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  var parentId = p.parentId;
  if (!nodeId) throw new Error('Missing nodeId');
  if (!parentId) throw new Error('Missing parentId');

  var node = await safeGetSceneNode(nodeId);
  var parent = await safeGetNode(parentId);

  if (!('children' in parent)) {
    throw new Error('Target parent does not support children');
  }

  var parentWithChildren = parent as BaseNode & ChildrenMixin;
  if (p.index !== undefined) {
    parentWithChildren.insertChild(p.index, node);
  } else {
    parentWithChildren.appendChild(node);
  }

  return { id: node.id, parentId: (parent as SceneNode).id };
}

async function handleSetConstraints(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  if (!nodeId) throw new Error('Missing nodeId');

  var node = await safeGetSceneNode(nodeId);
  if (!('constraints' in node)) throw new Error('Node does not support constraints');

  var constrained = node as ConstraintMixin;
  var horizontal = p.horizontal || (constrained.constraints && constrained.constraints.horizontal) || 'MIN';
  var vertical = p.vertical || (constrained.constraints && constrained.constraints.vertical) || 'MIN';

  constrained.constraints = { horizontal: horizontal, vertical: vertical };
  return { id: node.id, constraints: constrained.constraints };
}

// --------------------------------------------------------------------------
// Variables (3)
// --------------------------------------------------------------------------

async function handleCreateVariable(params: any): Promise<any> {
  var p = params || {};
  var name = p.name;
  var collectionId = p.collectionId;
  var resolvedType = p.resolvedType || p.type || 'FLOAT';

  if (!name) throw new Error('Missing name');

  // If no collectionId, create a new collection
  var collection: VariableCollection;
  if (collectionId) {
    var existingCollection = figma.variables.getVariableCollectionById(collectionId);
    if (!existingCollection) throw new Error('Collection not found: ' + collectionId);
    collection = existingCollection;
  } else {
    collection = figma.variables.createVariableCollection(p.collectionName || 'Variables');
  }

  var variable = figma.variables.createVariable(name, collection, resolvedType);

  return { id: variable.id, name: variable.name, type: variable.resolvedType };
}

async function handleSetVariableValue(params: any): Promise<any> {
  var p = params || {};
  var variableId = p.variableId;
  if (!variableId) throw new Error('Missing variableId');

  var variable = figma.variables.getVariableById(variableId);
  if (!variable) throw new Error('Variable not found: ' + variableId);

  var modeId = p.modeId;
  if (!modeId) {
    // Use first mode of the collection
    var collection = figma.variables.getVariableCollectionById(variable.variableCollectionId);
    if (collection && collection.modes.length > 0) {
      modeId = collection.modes[0].modeId;
    }
  }
  if (!modeId) throw new Error('Could not determine modeId');

  variable.setValueForMode(modeId, p.value);

  return { id: variable.id, name: variable.name };
}

async function handleBindVariable(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  var variableId = p.variableId;
  var property = p.property || p.field;

  if (!nodeId) throw new Error('Missing nodeId');
  if (!variableId) throw new Error('Missing variableId');
  if (!property) throw new Error('Missing property');

  var node = await safeGetSceneNode(nodeId);
  var variable = figma.variables.getVariableById(variableId);
  if (!variable) throw new Error('Variable not found: ' + variableId);

  (node as any).setBoundVariable(property, variable);

  return { id: node.id, property: property, variableId: variableId };
}

// --------------------------------------------------------------------------
// Navigation (1)
// --------------------------------------------------------------------------

async function handleZoomToNode(params: any): Promise<any> {
  var p = params || {};
  var nodeId = p.nodeId;
  if (!nodeId) throw new Error('Missing nodeId');

  var node = await safeGetSceneNode(nodeId);
  figma.viewport.scrollAndZoomIntoView([node]);

  return { success: true, nodeId: node.id };
}

// ============================================================================
// Handler Registry - Maps command names to handler functions
// ============================================================================

var handlers: Record<string, (params: any) => Promise<any>> = {
  // Document & Pages (6)
  get_document_info: handleGetDocumentInfo,
  get_selection: handleGetSelection,
  get_pages: handleGetPages,
  set_current_page: handleSetCurrentPage,
  create_page: handleCreatePage,
  delete_page: handleDeletePage,

  // Creating Nodes (12)
  create_frame: handleCreateFrame,
  create_rectangle: handleCreateRectangle,
  create_ellipse: handleCreateEllipse,
  create_line: handleCreateLine,
  create_polygon: handleCreatePolygon,
  create_star: handleCreateStar,
  create_text: handleCreateText,
  create_component: handleCreateComponent,
  create_component_set: handleCreateComponentSet,
  create_instance: handleCreateInstance,
  create_boolean_operation: handleCreateBooleanOperation,
  create_section: handleCreateSection,

  // Reading Nodes (8)
  get_node_by_id: handleGetNodeById,
  get_nodes_in_frame: handleGetNodesInFrame,
  get_local_components: handleGetLocalComponents,
  get_local_styles: handleGetLocalStyles,
  get_local_variables: handleGetLocalVariables,
  get_variable_collections: handleGetVariableCollections,
  scan_nodes: handleScanNodes,
  export_node: handleExportNode,

  // Transform (8)
  move_node: handleMoveNode,
  resize_node: handleResizeNode,
  set_rotation: handleSetRotation,
  rename_node: handleRenameNode,
  clone_node: handleCloneNode,
  delete_node: handleDeleteNode,
  set_visible: handleSetVisible,
  set_locked: handleSetLocked,

  // Fill & Stroke (6)
  set_fill_color: handleSetFillColor,
  set_gradient_fill: handleSetGradientFill,
  set_image_fill: handleSetImageFill,
  set_stroke_color: handleSetStrokeColor,
  set_stroke_weight: handleSetStrokeWeight,
  remove_fill: handleRemoveFill,

  // Effects (6)
  set_opacity: handleSetOpacity,
  set_corner_radius: handleSetCornerRadius,
  set_blend_mode: handleSetBlendMode,
  add_drop_shadow: handleAddDropShadow,
  add_inner_shadow: handleAddInnerShadow,
  add_blur: handleAddBlur,

  // Text Properties (8)
  set_font_family: handleSetFontFamily,
  set_font_size: handleSetFontSize,
  set_font_weight: handleSetFontWeight,
  set_font_style: handleSetFontStyle,
  set_text_content: handleSetTextContent,
  set_text_align: handleSetTextAlign,
  set_line_height: handleSetLineHeight,
  set_letter_spacing: handleSetLetterSpacing,

  // Auto-Layout (8)
  set_auto_layout: handleSetAutoLayout,
  remove_auto_layout: handleRemoveAutoLayout,
  set_layout_sizing: handleSetLayoutSizing,
  set_layout_padding: handleSetLayoutPadding,
  set_layout_spacing: handleSetLayoutSpacing,
  set_layout_align: handleSetLayoutAlign,
  insert_in_auto_layout: handleInsertInAutoLayout,
  set_layout_wrap: handleSetLayoutWrap,

  // Organizing (5)
  group_nodes: handleGroupNodes,
  ungroup_nodes: handleUngroupNodes,
  flatten_node: handleFlattenNode,
  set_parent: handleSetParent,
  set_constraints: handleSetConstraints,

  // Variables (3)
  create_variable: handleCreateVariable,
  set_variable_value: handleSetVariableValue,
  bind_variable: handleBindVariable,

  // Navigation (1)
  zoom_to_node: handleZoomToNode
};

// ============================================================================
// Plugin Main Code
// ============================================================================

figma.showUI(__html__, { width: 320, height: 240 });

console.log('Figma MCP Plugin: Starting with ' + Object.keys(handlers).length + ' handlers registered');

// Handle messages from UI (WebSocket bridge)
figma.ui.onmessage = async function(msg: any) {
  if (msg.type === 'websocket-command') {
    var id = msg.id;
    var command = msg.command;
    var params = msg.params;

    try {
      var handler = handlers[command];

      if (!handler) {
        throw new Error('Unknown command: ' + command);
      }

      var result = await handler(params);

      figma.ui.postMessage(Object.assign({
        type: 'websocket-response'
      }, {
        id: id,
        success: true,
        result: result
      }));
    } catch (error: any) {
      var errorMessage = (error && error.message) ? error.message : 'Unknown error';

      figma.ui.postMessage(Object.assign({
        type: 'websocket-response'
      }, {
        id: id,
        success: false,
        error: errorMessage
      }));

      console.error('Error executing ' + command + ': ' + errorMessage);
    }
  }
};

console.log('Figma MCP Plugin: Ready and listening for commands');
