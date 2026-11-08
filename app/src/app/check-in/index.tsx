import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { CloseIcon } from "@/components/icons";
import { PressableScale } from "@/components/pressable-scale";
import { PrimaryButton } from "@/components/primary-button";
import { RatingCard } from "@/components/rating-card";
import { useCheckIn } from "@/contexts/check-in";
import { colors, type, screenBottomPadding } from "@/theme";

const CLOSE_ICON = 26;
const CLOSE_TAP_AREA = 52;

// Screen 6, the mood rating (REQ_F202)
export default function MoodRatingScreen() {
    const { draft, update } = useCheckIn();

    const canContinue =
        draft.mood !== null &&
        draft.sleep_quality !== null &&
        draft.anxiety !== null &&
        draft.social_connectedness !== null;

    return (
        <SafeAreaView style={styles.screen}>
            <View style={styles.header}>
                <Text style={styles.headerLabel}>New check-in</Text>
                <PressableScale
                    style={styles.close}
                    onPress={() => router.back()}
                    accessibilityRole="button"
                    accessibilityLabel="Close"
                >
                    <CloseIcon color={colors.tertiary} size={CLOSE_ICON} />
                </PressableScale>
            </View>
            <Text style={styles.title}>How are you today?</Text>
            <Text style={styles.subtitle}>
                There are no wrong answers. Go with your gut.
            </Text>
            <ScrollView
                style={styles.scroll}
                contentContainerStyle={styles.cards}
                showsVerticalScrollIndicator={false}
            >
                <RatingCard
                    name="Mood"
                    hint="Low → bright"
                    value={draft.mood}
                    onChange={(value) => update({ mood: value })}
                />
                <RatingCard
                    name="Sleep quality"
                    hint="Poor → restful"
                    value={draft.sleep_quality}
                    onChange={(value) => update({ sleep_quality: value })}
                />
                {/* The hint is the only thing telling the user that 5 is worst here. */}
                <RatingCard
                    name="Anxiety"
                    hint="Calm → tense"
                    value={draft.anxiety}
                    onChange={(value) => update({ anxiety: value })}
                />
                <RatingCard
                    name="Social connectedness"
                    hint="Alone → connected"
                    value={draft.social_connectedness}
                    onChange={(value) =>
                        update({ social_connectedness: value })
                    }
                />
            </ScrollView>
            <PrimaryButton
                label="Next: write a little"
                onPress={() => router.push("/check-in/journal")}
                style={{ marginTop: 16 }}
                disabled={!canContinue}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: colors.sand,
        paddingHorizontal: 22,
        paddingTop: 8,
        paddingBottom: screenBottomPadding,
    },
    header: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 6,
        zIndex: 1, // keeps the close button's tap area above the title
    },
    headerLabel: {
        ...type.subhead,
        color: colors.muted,
    },
    // Taken out of the layout, so its size can never move anything else.
    close: {
        position: "absolute",
        right: -18,
        top: "50%",
        marginTop: -CLOSE_TAP_AREA / 2,
        width: CLOSE_TAP_AREA,
        height: CLOSE_TAP_AREA,
        alignItems: "center",
        justifyContent: "center",
    },
    title: {
        ...type.title1,
        color: colors.ink,
        marginTop: 8,
    },
    subtitle: {
        ...type.subhead,
        fontWeight: "400",
        color: colors.muted,
        marginTop: 4,
    },
    scroll: {
        flex: 1,
        marginTop: 18,
    },
    cards: {
        gap: 12,
    },
});
