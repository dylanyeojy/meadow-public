import { Linking, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BackLink } from "@/components/back-link";
import { PressableScale } from "@/components/pressable-scale";
import { PhoneIcon } from "@/components/icons";
import {
    CRISIS_LINES,
    DirectoryEntry,
    EMOTIONAL_SUPPORT_LINES,
} from "@/content/hotlines";
import { colors, type } from "@/theme";

// The whole card is the tap target, so the call is never a small button
function HelplineCard({ entry }: { entry: DirectoryEntry }) {
    function call() {
        Linking.openURL(`tel:${entry.number.replace(/\D/g, "")}`);
    }

    return (
        <PressableScale
            style={styles.card}
            onPress={call}
            accessibilityRole="button"
            accessibilityLabel={`Call ${entry.name}, ${entry.number}. ${entry.note}`}
        >
            <View style={styles.cardText}>
                <Text style={styles.name}>{entry.name}</Text>
                <Text style={styles.number}>{entry.number}</Text>
                <Text style={styles.note}>{entry.note}</Text>
            </View>
            <View style={styles.callButton}>
                <PhoneIcon color={colors.surface} size={17} />
            </View>
        </PressableScale>
    );
}

function Group({
    title,
    entries,
}: {
    title: string;
    entries: DirectoryEntry[];
}) {
    return (
        <>
            <Text style={styles.eyebrow}>{title}</Text>
            <View style={styles.cards}>
                {entries.map((entry) => (
                    <HelplineCard key={entry.number} entry={entry} />
                ))}
            </View>
        </>
    );
}

// Screen 24
export default function CrisisResourcesScreen() {
    return (
        <SafeAreaView style={styles.screen}>
            <ScrollView contentContainerStyle={styles.content}>
                <BackLink label="More" />
                <Text style={styles.title}>Support & helplines</Text>
                <Text style={styles.subtitle}>
                    Free and confidential. You can reach out anytime.
                </Text>
                <Group title="Crisis & suicide" entries={CRISIS_LINES} />
                <Group
                    title="Emotional support"
                    entries={EMOTIONAL_SUPPORT_LINES}
                />
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: colors.sand,
    },
    content: {
        paddingHorizontal: 22,
        paddingTop: 4,
        paddingBottom: 24,
    },
    title: {
        ...type.title1,
        color: colors.ink,
        marginTop: 2,
    },
    subtitle: {
        ...type.subhead,
        fontWeight: "400",
        color: colors.muted,
        marginTop: 4,
    },
    eyebrow: {
        ...type.caption,
        fontWeight: "700",
        letterSpacing: 0.4,
        textTransform: "uppercase",
        color: colors.muted,
        marginTop: 22,
        marginBottom: 10,
    },
    cards: {
        gap: 10,
    },
    card: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 20,
        paddingVertical: 15,
        paddingHorizontal: 16,
    },
    cardText: {
        flex: 1,
    },
    name: {
        ...type.callout,
        fontWeight: "700",
        color: colors.ink,
    },
    number: {
        ...type.footnote,
        fontWeight: "700",
        color: colors.sage,
    },
    note: {
        ...type.caption,
        fontWeight: "400",
        color: colors.muted,
    },
    callButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors.sage,
    },
});
