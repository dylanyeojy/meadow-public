import { View, StyleSheet } from "react-native";
import Svg, { Path, Line, Circle } from "react-native-svg";
import { colors } from "@/theme";

type Props = {
    moods: number[];
    sleeps: number[];
    anxieties: number[];
    socials: number[];
};

function indexToX(index: number, count: number): number {
    if (count === 1) {
        return 150;
    }

    const gap = (290 - 8) / (count - 1);
    return 8 + index * gap;
}

function ratingToY(rating: number): number {
    const difference = 5 - rating;
    const y = 35 + difference * 17.5;
    return y;
}

// A smooth line through the points, as an SVG path. Each gap between two
// points is a curve whose slope at each point is a careful average of the
// slopes either side (monotone cubic interpolation). A curve built this way
// never bulges past its neighbouring points, so a line can never go above 5
// or below 1, and a flat stretch stays flat.
function toPath(ratings: number[]): string {
    const xs = ratings.map((_, index) => indexToX(index, ratings.length));
    const ys = ratings.map(ratingToY);
    const count = ratings.length;

    if (count < 2) {
        return "";
    }

    // The width and steepness of each gap between neighbouring points
    const widths: number[] = [];
    const steepness: number[] = [];
    for (let i = 0; i < count - 1; i++) {
        widths.push(xs[i + 1] - xs[i]);
        steepness.push((ys[i + 1] - ys[i]) / widths[i]);
    }

    // The slope the curve takes as it passes through each point
    const slopes: number[] = [steepness[0]];
    for (let i = 1; i < count - 1; i++) {
        const before = steepness[i - 1];
        const after = steepness[i];
        if (before * after <= 0) {
            slopes.push(0); // a peak, a dip or a flat: level out here
        } else {
            const total = widths[i - 1] + widths[i];
            slopes.push(
                (3 * total) /
                    ((total + widths[i]) / before +
                        (total + widths[i - 1]) / after),
            );
        }
    }
    slopes.push(steepness[count - 2]);

    // M moves to the first point; each C draws one curved gap
    let path = `M${xs[0]},${ys[0]}`;
    for (let i = 0; i < count - 1; i++) {
        const third = widths[i] / 3;
        path +=
            ` C${xs[i] + third},${ys[i] + slopes[i] * third}` +
            ` ${xs[i + 1] - third},${ys[i + 1] - slopes[i + 1] * third}` +
            ` ${xs[i + 1]},${ys[i + 1]}`;
    }
    return path;
}

export function TrendChart({ moods, sleeps, anxieties, socials }: Props) {
    const moodPoints = toPath(moods);
    const sleepsPoints = toPath(sleeps);
    const anxietiesPoints = toPath(anxieties);
    const socialsPoints = toPath(socials);

    return (
        <View style={styles.box}>
            <Svg width="100%" height="100%" viewBox="0 0 300 130">
                <Line
                    x1="8"
                    y1="35"
                    x2="292"
                    y2="35"
                    stroke={colors.border}
                    strokeWidth={1}
                />
                <Line
                    x1="8"
                    y1="70"
                    x2="292"
                    y2="70"
                    stroke={colors.border}
                    strokeWidth={1}
                />
                <Line
                    x1="8"
                    y1="105"
                    x2="292"
                    y2="105"
                    stroke={colors.border}
                    strokeWidth={1}
                />
                <Path // social
                    d={socialsPoints}
                    fill="none"
                    stroke={colors.destructive}
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
                {socials.length === 1 && (
                    <Circle
                        cx={150}
                        cy={ratingToY(socials[0])}
                        r={4}
                        fill={colors.destructive}
                    />
                )}
                <Path // anxiety
                    d={anxietiesPoints}
                    fill="none"
                    stroke={colors.ochre}
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
                {anxieties.length === 1 && (
                    <Circle
                        cx={150}
                        cy={ratingToY(anxieties[0])}
                        r={4}
                        fill={colors.ochre}
                    />
                )}
                <Path // sleep
                    d={sleepsPoints}
                    fill="none"
                    stroke={colors.sleepBlue}
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
                {sleeps.length === 1 && (
                    <Circle
                        cx={150}
                        cy={ratingToY(sleeps[0])}
                        r={4}
                        fill={colors.sleepBlue}
                    />
                )}
                <Path // mood
                    d={moodPoints}
                    fill="none"
                    stroke={colors.sage}
                    strokeWidth={3}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
                {moods.length === 1 && (
                    <Circle
                        cx={150}
                        cy={ratingToY(moods[0])}
                        r={4}
                        fill={colors.sage}
                    />
                )}
            </Svg>
        </View>
    );
}

const styles = StyleSheet.create({
    box: {
        width: "100%",
        aspectRatio: 300 / 130,
    },
});
