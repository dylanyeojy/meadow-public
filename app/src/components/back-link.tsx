import { StyleSheet, Text } from "react-native";
import { router } from "expo-router";
import { PressableScale } from "@/components/pressable-scale";
import { ChevronLeftIcon } from "@/components/icons";
import { colors, type } from "@/theme";

type Props = {
    label: string; // where it goes back to, such as "Calendar" or "More"
    onPress?: () => void;
};

// The back link at the top of a pushed screen: a sage chevron and a label
export function BackLink({ label, onPress = () => router.back() }: Props) {
    return (
        <PressableScale
            style={styles.back}
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={`Back to ${label}`}
        >
            <ChevronLeftIcon color={colors.sage} height={12} />
            <Text style={styles.label}>{label}</Text>
        </PressableScale>
    );
}

const styles = StyleSheet.create({
    back: {
        alignSelf: "flex-start",
        minHeight: 44,
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingRight: 12,
    },
    // A tight line box with no font padding, so the text's middle lines up
    // with the chevron's
    label: {
        ...type.callout,
        fontWeight: "700",
        lineHeight: 20,
        includeFontPadding: false,
        color: colors.sage,
    },
});
