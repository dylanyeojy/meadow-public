import { StyleSheet, Text, View } from "react-native";
import { PressableScale } from "@/components/pressable-scale";
import { colors, ratingGlow, type } from "@/theme";

type Props = {
    name: string;
    hint: string;
    value: number | null;
    onChange: (value: number) => void;
};

const ratings = [1, 2, 3, 4, 5];

// One dimension of the mood rating, scored 1 to 5 (REQ_F202)
export function RatingCard({ name, hint, value, onChange }: Props) {
    return (
        <View style={styles.card}>
            <View style={styles.heading}>
                <Text style={styles.name}>{name}</Text>
                <Text style={styles.hint}>{hint}</Text>
            </View>
            <View style={styles.row}>
                {ratings.map((rating) => (
                    <PressableScale
                        key={rating}
                        style={[
                            styles.circle,
                            value === rating && styles.circleSelected,
                        ]}
                        onPress={() => onChange(rating)}
                        accessibilityRole="radio"
                        accessibilityLabel={`${name}, ${rating} of 5`}
                        accessibilityState={{ selected: value === rating }}
                    >
                        <Text
                            style={[
                                styles.number,
                                value === rating && styles.numberSelected,
                            ]}
                        >
                            {rating}
                        </Text>
                    </PressableScale>
                ))}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 20,
        paddingVertical: 18,
        paddingHorizontal: 18,
    },
    heading: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 12,
        marginBottom: 12,
    },
    name: {
        ...type.callout,
        fontWeight: "700",
        lineHeight: 25, // a whole number, so every card rounds to the same height
        color: colors.ink,
        flexShrink: 1,
    },
    hint: {
        ...type.caption,
        fontWeight: "400",
        color: colors.muted,
    },
    row: {
        flexDirection: "row",
        justifyContent: "space-between",
    },
    circle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors.sand,
        borderWidth: 1,
        borderColor: colors.border,
    },
    circleSelected: {
        backgroundColor: colors.sage,
        borderWidth: 0,
        boxShadow: ratingGlow,
    },
    number: {
        ...type.headline,
        fontSize: 16,
        color: colors.tertiary,
        includeFontPadding: false,
        textAlign: "center",
        textAlignVertical: "center",
    },
    numberSelected: {
        color: colors.surface,
    },
});
