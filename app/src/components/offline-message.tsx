import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { ChevronRightIcon, CloudOffIcon } from "@/components/icons";
import { PressableScale } from "@/components/pressable-scale";
import { PrimaryButton } from "@/components/primary-button";
import { colors, type } from "@/theme";

// The offline state from decision 29 (CP-46), laid out like the response
// screens (10 to 16): icon tile, heading and message centred in the space
// above the button, and "Try again" at the bottom. The link goes to the
// crisis directory, which is bundled in the app, so the hotlines stay
// reachable without a connection. Shown in place of a screen's content
// when a request to the backend fails.
export function OfflineMessage({ onRetry }: { onRetry: () => void }) {
    return (
        <View style={styles.container}>
            <View style={styles.middle}>
                <View style={styles.tile}>
                    <CloudOffIcon color={colors.tertiary} size={26} />
                </View>
                <Text style={styles.heading}>Can't connect right now</Text>
                <Text style={styles.body}>
                    Check your internet connection, then try again. Anything
                    you've already saved is safe.
                </Text>
                <Text style={styles.support}>
                    Helplines work without a connection.
                </Text>
                <PressableScale
                    style={styles.link}
                    onPress={() => router.push("/crisis-resources")}
                    accessibilityRole="button"
                >
                    <Text style={styles.linkLabel}>Support & Helplines</Text>
                    <ChevronRightIcon color={colors.sage} />
                </PressableScale>
            </View>
            <PrimaryButton
                label="Try again"
                onPress={onRetry}
                style={styles.button}
            />
        </View>
    );
}

// Tile and heading sizes copied from the response screen's styles
const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    middle: {
        flexGrow: 1,
        justifyContent: "center",
    },
    tile: {
        width: 52,
        height: 52,
        borderRadius: 16,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors.subtle,
        marginBottom: 18,
    },
    heading: {
        ...type.title1,
        lineHeight: 34,
        color: colors.ink,
    },
    body: {
        ...type.body,
        color: colors.muted,
        marginTop: 10,
    },
    // The same size as the message above
    support: {
        ...type.body,
        color: colors.muted,
        marginTop: 18,
    },
    // Still 44 tall for the tap target, pulled up so the link sits close
    // under the line it belongs to
    link: {
        alignSelf: "flex-start",
        minHeight: 44,
        marginTop: -6,
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        paddingRight: 12,
    },
    // No font padding, so the label lines up with the chevron
    linkLabel: {
        ...type.callout,
        fontWeight: "700",
        lineHeight: 20,
        includeFontPadding: false,
        color: colors.sage,
    },
    button: {
        marginTop: 16,
    },
});
