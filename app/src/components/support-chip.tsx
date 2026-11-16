import { StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";
import { router } from "expo-router";
import { BellIcon, ChevronRightIcon } from "@/components/icons";
import { PressableScale } from "@/components/pressable-scale";
import { colors, type } from "@/theme";

// The ochre support chip, drawn as on screen 11, linking to the crisis
// resources directory (screen 24). Fixed content, never generated. Shown
// under severe DASS-21 results on screen 27 (decision 17).
export function SupportChip({ style }: { style?: StyleProp<ViewStyle> }) {
    return (
        <PressableScale
            style={[styles.chip, style]}
            onPress={() => router.push("/crisis-resources")}
            accessibilityRole="button"
        >
            <View style={styles.left}>
                <BellIcon color={colors.ochreInk} size={20} />
                <View style={styles.text}>
                    <Text style={styles.title}>Support resources</Text>
                    <Text style={styles.caption}>
                        Counselling & helplines, always here
                    </Text>
                </View>
            </View>
            <ChevronRightIcon color={colors.ochreInk} />
        </PressableScale>
    );
}

const styles = StyleSheet.create({
    chip: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        backgroundColor: colors.ochreFill,
        borderWidth: 1,
        borderColor: colors.ochreBorder,
        borderRadius: 16,
        paddingVertical: 14,
        paddingHorizontal: 16,
    },
    left: {
        flexDirection: "row",
        alignItems: "center",
        gap: 11,
        flexShrink: 1,
    },
    text: {
        flexShrink: 1,
    },
    title: {
        ...type.subhead,
        fontWeight: "700",
        color: colors.ochreInk,
    },
    caption: {
        ...type.caption,
        fontWeight: "400",
        color: colors.ochreInk,
    },
});
