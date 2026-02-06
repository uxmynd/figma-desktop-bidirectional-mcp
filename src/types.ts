export interface ValidationRule {
    type: 'spacing' | 'typography' | 'color' | 'naming';
    value: any;
    message: string;
}

export interface ValidationError {
    nodeId: string;
    nodeName: string;
    message: string;
    ruleType: string;
}

export interface ValidationReport {
    errors: ValidationError[];
    checkedCount: number;
    durationSeconds?: number;
}
