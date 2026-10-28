import Svg, { Circle, Path, Rect } from "react-native-svg";

export function HomeIcon({ color }: { color: string }) {
    return (
        <Svg
            viewBox="0 0 24 24"
            fill="none"
            stroke={color}
            strokeWidth={1.9}
            strokeLinecap="round"
            strokeLinejoin="round"
            width={24}
            height={24}
        >
            <Path d="M3 10.5 12 3l9 7.5" />
            <Path d="M5 9.5V20h5v-6h4v6h5V9.5" />
        </Svg>
    );
}

export function CalendarIcon({ color }: { color: string }) {
    return (
        <Svg
            viewBox="0 0 24 24"
            fill="none"
            stroke={color}
            strokeWidth={1.9}
            strokeLinecap="round"
            strokeLinejoin="round"
            width={24}
            height={24}
        >
            <Rect x={3.5} y={4.5} width={17} height={16} rx={3.5} />
            <Path d="M3.5 9h17M8 3v3M16 3v3" />
        </Svg>
    );
}

export function StatsIcon({ color }: { color: string }) {
    return (
        <Svg
            viewBox="0 0 24 24"
            fill="none"
            stroke={color}
            strokeWidth={1.9}
            strokeLinecap="round"
            strokeLinejoin="round"
            width={24}
            height={24}
        >
            <Path d="M5 19V11M12 19V5M19 19v-6" />
        </Svg>
    );
}

export function MoreIcon({ color }: { color: string }) {
    return (
        <Svg viewBox="0 0 24 24" fill={color} width={24} height={24}>
            <Circle cx={5} cy={12} r={1.4} />
            <Circle cx={12} cy={12} r={1.4} />
            <Circle cx={19} cy={12} r={1.4} />
        </Svg>
    );
}

export function PlusIcon({ color, size = 24 }: { color: string; size?: number }) {
    return (
        <Svg
            viewBox="0 0 24 24"
            fill="none"
            stroke={color}
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
            width={size}
            height={size}
        >
            <Path d="M12 5v14M5 12h14" />
        </Svg>
    );
}
