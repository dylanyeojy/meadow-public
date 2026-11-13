import { ReactNode } from "react";
import Svg, { Circle, G, Path, Rect } from "react-native-svg";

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

export function PlusIcon({
    color,
    size = 24,
}: {
    color: string;
    size?: number;
}) {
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

export function SproutIcon({
    color,
    size = 32,
}: {
    color: string;
    size?: number;
}) {
    return (
        <Svg
            viewBox="0 0 24 24"
            fill="none"
            stroke={color}
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
            width={size}
            height={size}
        >
            <Path d="M12 21V10" />
            <Path d="M12 21c0-3.5 1.4-6.4 4.5-8.4" />
            <Path d="M12 21c0-3.5-1.4-6.4-4.5-8.4" />
            <Path d="M12 21c1-2.4 3-3.8 6-4.4" />
            <Path d="M12 21c-1-2.4-3-3.8-6-4.4" />
        </Svg>
    );
}

export function EyeOffIcon({
    color,
    size,
    strokeWidth = 2,
}: {
    color: string;
    size: number;
    strokeWidth?: number;
}) {
    return (
        <Svg
            viewBox="0 0 24 24"
            stroke={color}
            width={size}
            height={size}
            strokeWidth={strokeWidth}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <Path d="M17.94 17.94A10.1 10.1 0 0 1 12 19.5C5 19.5 1.5 12 1.5 12a18.5 18.5 0 0 1 5.06-5.94M9.9 4.74A9.5 9.5 0 0 1 12 4.5c7 0 10.5 7.5 10.5 7.5a18.4 18.4 0 0 1-2.16 3.19" />
            <Path d="M9.88 9.88a3.2 3.2 0 0 0 4.24 4.24" />
            <Path d="M2 2l20 20" />
        </Svg>
    );
}

export function EyeOnIcon({
    color,
    size,
    strokeWidth = 2,
}: {
    color: string;
    size: number;
    strokeWidth?: number;
}) {
    return (
        <Svg
            viewBox="0 0 24 24"
            stroke={color}
            width={size}
            height={size}
            strokeWidth={strokeWidth}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <Path d="M1.5 12S5 4.5 12 4.5 22.5 12 22.5 12 19 19.5 12 19.5 1.5 12 1.5 12z" />
            <Circle cx="12" cy="12" r="3" />
        </Svg>
    );
}

export function CheckIcon({
    color,
    size,
    strokeWidth = 3,
}: {
    color: string;
    size: number;
    strokeWidth?: number;
}) {
    return (
        <Svg
            viewBox="0 0 24 24"
            fill="none"
            stroke={color}
            width={size}
            height={size}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <Path d="M5 12l5 5L20 6" />
        </Svg>
    );
}

export function ClockIcon({
    color,
    size,
    strokeWidth = 2,
}: {
    color: string;
    size: number;
    strokeWidth?: number;
}) {
    return (
        <Svg
            viewBox="0 0 24 24"
            fill="none"
            stroke={color}
            width={size}
            height={size}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <Circle cx="12" cy="12" r="9" />
            <Path d="M12 7.5V12l3 2" />
        </Svg>
    );
}

export function PencilIcon({
    color,
    size,
    strokeWidth = 2,
}: {
    color: string;
    size: number;
    strokeWidth?: number;
}) {
    return (
        <Svg
            viewBox="0 0 24 24"
            fill="none"
            stroke={color}
            width={size}
            height={size}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <Path d="M12 20h9"></Path>
            <Path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"></Path>
        </Svg>
    );
}

// The empty bin (trash.svg), used for every delete in the app
export function TrashIcon({
    color,
    size,
    strokeWidth = 2,
}: {
    color: string;
    size: number;
    strokeWidth?: number;
}) {
    return (
        <Svg
            viewBox="0 0 24 24"
            fill="none"
            stroke={color}
            width={size}
            height={size}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <Path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"></Path>
        </Svg>
    );
}

export function CloseIcon({
    color,
    size,
    strokeWidth = 1.9,
}: {
    color: string;
    size: number;
    strokeWidth?: number;
}) {
    return (
        <Svg
            viewBox="0 0 24 24"
            fill="none"
            stroke={color}
            width={size}
            height={size}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <Path d="M6 6l12 12M18 6L6 18" />
        </Svg>
    );
}

export function HeartIcon({
    color,
    size,
    strokeWidth = 2,
}: {
    color: string;
    size: number;
    strokeWidth?: number;
}) {
    return (
        <Svg
            viewBox="0 0 24 24"
            fill="none"
            stroke={color}
            width={size}
            height={size}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <Path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21.2l7.8-7.8 1-1a5.5 5.5 0 0 0 0-7.8z" />
        </Svg>
    );
}

type IconProps = { color: string; size: number };

// The shared outline for the response screens' icons
function StrokeIcon({
    color,
    size,
    children,
}: IconProps & { children: ReactNode }) {
    return (
        <Svg
            viewBox="0 0 24 24"
            fill="none"
            stroke={color}
            width={size}
            height={size}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            {children}
        </Svg>
    );
}

export function CloudOffIcon(props: IconProps) {
    return (
        <StrokeIcon {...props}>
            <Path d="M17.5 19a4.5 4.5 0 0 0 .5-8.98A6 6 0 0 0 6.3 8.4" />
            <Path d="M13 16v6" />
            <Path d="M9.5 19.5 13 16l3.5 3.5" />
            <Path d="M3 4l18 18" />
        </StrokeIcon>
    );
}

export function KeyIcon(props: IconProps) {
    return (
        <StrokeIcon {...props}>
            <Circle cx="8" cy="15" r="4" />
            <Path d="M10.85 12.15 19 4" />
            <Path d="M18 5l2 2" />
            <Path d="M15 8l2 2" />
        </StrokeIcon>
    );
}

export function BookmarkIcon(props: IconProps) {
    return (
        <StrokeIcon {...props}>
            <Path d="M19 21l-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
        </StrokeIcon>
    );
}

export function InfoIcon(props: IconProps) {
    return (
        <StrokeIcon {...props}>
            <Circle cx="12" cy="12" r="9" />
            <Path d="M12 8v5" />
            <Circle cx="12" cy="16.5" r="0.4" fill={props.color} />
        </StrokeIcon>
    );
}

export function BellIcon(props: IconProps) {
    return (
        <StrokeIcon {...props}>
            <Path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
            <Path d="M13.7 21a2 2 0 0 1-3.4 0" />
        </StrokeIcon>
    );
}

export function MemoryIcon(props: IconProps) {
    return (
        <StrokeIcon {...props}>
            <Path d="M4 7V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2" />
            <Path d="M4 11h9m0 0-3-3m3 3-3 3" />
        </StrokeIcon>
    );
}

// archive.svg: a box with a down arrow, for moving a memory to Historical
export function ArchiveIcon(props: IconProps) {
    return (
        <StrokeIcon {...props}>
            <Rect x="3" y="3" width="18" height="5" rx="1" />
            <Path d="M5 8v11a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8" />
            <Path d="M12 11v6" />
            <Path d="M9 14l3 3 3-3" />
        </StrokeIcon>
    );
}

// restore.svg: the turn arrow, for bringing a memory back to Active
export function RestoreIcon(props: IconProps) {
    return (
        <StrokeIcon {...props}>
            <Path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
            <Path d="M3 3v5h5" />
        </StrokeIcon>
    );
}

export function AssessmentIcon(props: IconProps) {
    return (
        <StrokeIcon {...props}>
            <Path d="M9 11l3 3 8-8" />
            <Path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9" />
        </StrokeIcon>
    );
}

// The handset's weight sits left of its box, so it is moved 1 unit right to
// look centred inside a circle
export function PhoneIcon(props: IconProps) {
    return (
        <StrokeIcon {...props}>
            <G transform="translate(0.5 1.5)">
                <Path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.1-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" />
            </G>
        </StrokeIcon>
    );
}

// Screen 19b's "Generate AI response"
export function RefreshIcon({ color, size }: IconProps) {
    return (
        <Svg
            viewBox="0 0 24 24"
            fill="none"
            stroke={color}
            width={size}
            height={size}
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <Path d="M20.5 12a8.5 8.5 0 1 1-2.6-6.1" />
            <Path d="M20.5 4.2V9h-4.8" />
        </Svg>
    );
}

export function ChevronLeftIcon({
    color,
    height = 15,
}: {
    color: string;
    height?: number;
}) {
    return (
        <Svg
            viewBox="0 0 8 14"
            fill="none"
            stroke={color}
            width={(height * 9) / 15}
            height={height}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <Path d="M7 1L1 7l6 6" />
        </Svg>
    );
}

export function ChevronRightIcon({
    color,
    height = 15,
}: {
    color: string;
    height?: number;
}) {
    return (
        <Svg
            viewBox="0 0 8 14"
            fill="none"
            stroke={color}
            width={(height * 9) / 15}
            height={height}
            strokeWidth={2}
            strokeLinecap="round"
        >
            <Path d="M1 1l6 6-6 6" />
        </Svg>
    );
}

export function ListIcon({
    color,
    size,
    strokeWidth = 2.2,
}: {
    color: string;
    size: number;
    strokeWidth?: number;
}) {
    return (
        <Svg
            viewBox="0 0 24 24"
            fill="none"
            stroke={color}
            width={size}
            height={size}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <Path d="M4 5h16M4 12h16M4 19h10" />
        </Svg>
    );
}
