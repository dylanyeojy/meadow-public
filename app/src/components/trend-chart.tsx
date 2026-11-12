import { View, StyleSheet } from "react-native";
import Svg, { Polyline, Line, Circle } from "react-native-svg";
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

function toPoints(ratings: number[]): string {
    return ratings
        .map(
            (rating, index) =>
                `${indexToX(index, ratings.length)},${ratingToY(rating)}`,
        )
        .join(" ");
}

export function TrendChart({ moods, sleeps, anxieties, socials }: Props) {
    const moodPoints = toPoints(moods);
    const sleepsPoints = toPoints(sleeps);
    const anxietiesPoints = toPoints(anxieties.map((rating) => 6 - rating));
    const socialsPoints = toPoints(socials);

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
                <Polyline // social
                    points={socialsPoints}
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
                <Polyline // anxiety
                    points={anxietiesPoints}
                    fill="none"
                    stroke={colors.ochre}
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
                {anxieties.length === 1 && (
                    <Circle
                        cx={150}
                        cy={ratingToY(6 - anxieties[0])}
                        r={4}
                        fill={colors.ochre}
                    />
                )}
                <Polyline // sleep
                    points={sleepsPoints}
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
                <Polyline // mood
                    points={moodPoints}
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
