import { ViewStyle } from 'react-native';

export interface IMeshGradientColor {
    r: number;
    g: number;
    b: number;
}

export interface IAnimatedMeshGradient {
    colors?: IMeshGradientColor[];
    speed?: number;
    noise?: number;
    blur?: number;
    contrast?: number;
    animated?: boolean;
    style?: ViewStyle;
    width?: number;
    height?: number;
}
