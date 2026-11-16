import {
    DimensionValue,
    StyleProp,
    StyleSheet,
    View,
    ViewStyle,
} from "react-native";
import { colors } from "@/theme";

// The loading state from decision 29 (CP-46): static placeholder blocks in
// an existing colour. No shimmer and no spinner, since motion is a closed
// list. A screen keeps its real title and back link while it loads, and
// shows these where its data will go.

// One grey bar, standing in for a line of text or a chart
export function LoadingBlock({
    width = "100%",
    height = 14,
    style,
}: {
    width?: DimensionValue;
    height?: number;
    style?: StyleProp<ViewStyle>;
}) {
    return <View style={[styles.block, { width, height }, style]} />;
}

// Placeholder cards in the app's card shape, each holding two text lines.
// `tall` cards also hold a large block, for a chart or a score.
export function LoadingCards({
    count = 3,
    tall = false,
}: {
    count?: number;
    tall?: boolean;
}) {
    return (
        <View
            style={styles.cards}
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel="Loading"
        >
            {Array.from({ length: count }, (_, index) => (
                <View key={index} style={styles.card}>
                    <LoadingBlock width="45%" height={16} />
                    {tall && <LoadingBlock height={96} style={styles.gap} />}
                    <LoadingBlock width="80%" style={styles.gap} />
                </View>
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    block: {
        backgroundColor: colors.subtle,
        borderRadius: 8,
    },
    cards: {
        gap: 10,
    },
    card: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 20,
        paddingVertical: 18,
        paddingHorizontal: 18,
    },
    gap: {
        marginTop: 12,
    },
});
