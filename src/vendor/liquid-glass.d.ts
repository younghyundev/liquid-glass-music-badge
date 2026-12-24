import type { CSSProperties, JSX, ReactNode, RefObject } from "react";

interface LiquidGlassProps {
    children: ReactNode;
    displacementScale?: number;
    blurAmount?: number;
    saturation?: number;
    aberrationIntensity?: number;
    elasticity?: number;
    cornerRadius?: number;
    globalMousePos?: {
        x: number;
        y: number;
    };
    mouseOffset?: {
        x: number;
        y: number;
    };
    mouseContainer?: RefObject<HTMLElement | null> | null;
    className?: string;
    padding?: string;
    style?: CSSProperties;
    overLight?: boolean;
    onClick?: () => void;
}

export default function LiquidGlass(props: LiquidGlassProps): JSX.Element;
