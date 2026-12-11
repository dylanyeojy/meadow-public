import Svg, { Circle, G, Path, Rect } from "react-native-svg";
import { colors, moodScale } from "@/theme";

// The Meadow logo: a fern on a green hill under an ochre sun, on sand
// (decision 48 in 10, CP-77). The same drawing as the app icon and the
// splash screen, whose images are rendered from
// assets/images/source/. Drawn in a 100 by 100 box; the sky and hills run
// past the edges so no background shows where the tile is clipped.
export function MeadowLogo({ size }: { size: number }) {
    return (
        <Svg
            viewBox="0 0 100 100"
            width={size}
            height={size}
            testID="meadow-logo"
            accessibilityLabel="Meadow"
        >
            <Rect x={-4} y={-4} width={108} height={108} fill={colors.sand} />
            <Circle cx={77} cy={23} r={8} fill={colors.ochre} />
            <Path d="M-4 72C25 58 58 59 104 68V104H-4Z" fill={moodScale[3]} />
            <Path d="M-4 86C30 70 70 70 104 82V104H-4Z" fill={colors.sage} />
            {/* The fern: drawn in a 24 by 24 box, base at (12, 21) */}
            <G
                transform="translate(14 11) scale(3)"
                fill="none"
                stroke={colors.forest}
                strokeWidth={2.6}
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <Path d="M12 21V5" />
                <Path d="M12 21c0-5 1.8-9 5.5-11.5" />
                <Path d="M12 21c0-5-1.8-9-5.5-11.5" />
                <Path d="M12 21c1.2-3 3.4-4.8 7.2-5.4" />
                <Path d="M12 21c-1.2-3-3.4-4.8-7.2-5.4" />
            </G>
        </Svg>
    );
}
