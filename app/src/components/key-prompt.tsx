import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ChevronRightIcon, CloseIcon } from "@/components/icons";
import { PressableScale } from "@/components/pressable-scale";
import { colors, type } from "@/theme";

// Stored on the phone only. Closing the prompt is permanent, since screen
// 13 raises the key again on every keyless check-in (10, empty states).
export const KEY_PROMPT_DISMISSED = "meadow.keyPromptDismissed";

// Home's "no API key" prompt from §3.3.9, specified in 10's empty states.
// Shown below the quote card while no key is saved, until it is closed.
export function KeyPrompt({ hasKey }: { hasKey: boolean }) {
    // null while the stored choice is being read, so the panel never
    // flashes up and vanishes for someone who has already closed it
    const [dismissed, setDismissed] = useState<boolean | null>(null);

    useEffect(() => {
        AsyncStorage.getItem(KEY_PROMPT_DISMISSED)
            .then((value) => setDismissed(value === "true"))
            .catch(() => setDismissed(false));
    }, []);

    function dismiss() {
        setDismissed(true);
        // If saving fails, it is only shown again next time
        AsyncStorage.setItem(KEY_PROMPT_DISMISSED, "true").catch(() => {});
    }

    if (hasKey || dismissed !== false) {
        return null;
    }

    return (
        <View style={styles.panel}>
            <View style={styles.header}>
                <Text style={styles.title}>
                    Add your own AI key to get AI responses
                </Text>
                <PressableScale
                    style={styles.close}
                    onPress={dismiss}
                    accessibilityRole="button"
                    accessibilityLabel="Close"
                >
                    <CloseIcon color={colors.sageDeep} size={18} />
                </PressableScale>
            </View>
            <Text style={styles.body}>
                Check-ins save without one, and crisis resources always show.
            </Text>
            <PressableScale
                style={styles.link}
                onPress={() => router.push("/profile")}
                accessibilityRole="button"
            >
                <Text style={styles.linkLabel}>Add key</Text>
                <ChevronRightIcon color={colors.sage} height={10} />
            </PressableScale>
        </View>
    );
}

const styles = StyleSheet.create({
    panel: {
        backgroundColor: colors.sageFill,
        borderRadius: 20,
        paddingTop: 16,
        paddingBottom: 6,
        paddingHorizontal: 18,
        marginTop: 14,
    },
    header: {
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 8,
    },
    title: {
        ...type.subhead,
        fontWeight: "700",
        lineHeight: 21,
        color: colors.forest,
        flex: 1,
    },
    // A 44px tap area, pulled into the corner so the glyph sits beside
    // the title
    close: {
        width: 44,
        height: 44,
        alignItems: "center",
        justifyContent: "center",
        marginTop: -12,
        marginRight: -12,
    },
    body: {
        ...type.subhead,
        fontWeight: "400",
        lineHeight: 21,
        color: colors.sageDeep,
        marginTop: 2,
    },
    link: {
        alignSelf: "flex-start",
        minHeight: 44,
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        paddingRight: 12,
    },
    // No font padding, so the label lines up with the chevron
    linkLabel: {
        ...type.footnote,
        fontWeight: "700",
        lineHeight: 16,
        includeFontPadding: false,
        color: colors.sage,
    },
});
