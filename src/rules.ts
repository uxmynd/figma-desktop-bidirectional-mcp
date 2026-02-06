import { ValidationError } from './types';

export interface DesignStandard {
    spacing: number[];
    minTouchTarget: number;
    // Add more flexible rules here later (e.g. typography array, colors)
}

export const DEFAULT_STANDARD: DesignStandard = {
    spacing: [4, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 128],
    minTouchTarget: 44
};

export function validateNode(node: SceneNode, standard: DesignStandard = DEFAULT_STANDARD): ValidationError[] {
    const errors: ValidationError[] = [];

    // Rule: Check if Frame width/height matches spacing grid for major containers
    if (node.type === 'FRAME' || node.type === 'RECTANGLE') {
        // Example implementation: Checking if dimensions are multiples of base unit (e.g. 4)
        // For now, we'll keep the logic simple or rely on the standard.spacing array if we want exact matches.
        // Let's stick to the multiple-of-4 check but use the smallest unit from spacing as base? 
        // Or just keep the hardcoded multiple check as a general "grid" rule.

        const baseUnit = standard.spacing[0] || 4;
        if (node.width % baseUnit !== 0 || node.height % baseUnit !== 0) {
            // Warning
        }
    }

    // Rule: Button-like items should be large enough
    if (node.name.toLowerCase().includes('button') || node.name.toLowerCase().includes('btn')) {
        if (node.width < standard.minTouchTarget || node.height < standard.minTouchTarget) {
            errors.push({
                nodeId: node.id,
                nodeName: node.name,
                message: `Button is too small for touch targets (< ${standard.minTouchTarget}px).`,
                ruleType: 'accessibility'
            });
        }
    }

    // Rule: Check padding in AutoLayout
    if (node.type === 'FRAME' && node.layoutMode !== 'NONE') {
        const { paddingLeft, paddingRight, paddingTop, paddingBottom, itemSpacing } = node;

        [paddingLeft, paddingRight, paddingTop, paddingBottom, itemSpacing].forEach(val => {
            if (typeof val === 'number' && val > 0 && !standard.spacing.includes(val)) {
                errors.push({
                    nodeId: node.id,
                    nodeName: node.name,
                    message: `AutoLayout value ${val}px is not in the spacing scale.`,
                    ruleType: 'spacing'
                });
            }
        });
    }

    return errors;
}
