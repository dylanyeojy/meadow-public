import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { CloseIcon, InfoIcon } from "@/components/icons";
import { InfoCard, InfoEyebrow, InfoText } from "@/components/info-card";
import { PressableScale } from "@/components/pressable-scale";
import { PrimaryButton } from "@/components/primary-button";
import { RatingCard } from "@/components/rating-card";
import { useCheckIn } from "@/contexts/check-in";
import { colors, type, screenBottomPadding } from "@/theme";

const CLOSE_ICON = 26;
const CLOSE_TAP_AREA = 52;
const INFO_ICON = 22;
const INFO_TAP_AREA = 44;
// The height of the "New check-in" line this header replaced (decision 42),
// so the title stays where it was
const HEADER_HEIGHT = 20;

// Screen 6, the mood rating (REQ_F202)
export default function MoodRatingScreen() {
    const { draft, update } = useCheckIn();
    const [showInfo, setShowInfo] = useState(false);

    const canContinue =
        draft.mood !== null &&
        draft.sleep_quality !== null &&
        draft.anxiety !== null &&
        draft.social_connectedness !== null;

    return (
        <SafeAreaView style={styles.screen}>
            {/* Close on the left, the ratings' info on the right (decision 42) */}
            <View style={styles.header}>
                <PressableScale
                    style={styles.close}
                    onPress={() => router.back()}
                    accessibilityRole="button"
                    accessibilityLabel="Close"
                >
                    <CloseIcon color={colors.tertiary} size={CLOSE_ICON} />
                </PressableScale>
                <PressableScale
                    style={styles.info}
                    onPress={() => setShowInfo(true)}
                    accessibilityRole="button"
                    accessibilityLabel="About these ratings"
                >
                    <InfoIcon color={colors.tertiary} size={INFO_ICON} />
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
                {/* Like the other three, 5 is best: 1 is tense, 5 is calm (CP-52). */}
                <RatingCard
                    name="Anxiety"
                    hint="Tense → calm"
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

            {/* What each rating means, beyond the one-line hints on the cards */}
            <InfoCard
                visible={showInfo}
                title="About these ratings"
                onClose={() => setShowInfo(false)}
            >
                <InfoText>
                    Rate each one for today, from 1 to 5. On all four, 5 is the
                    better end. Your ratings colour your calendar and your
                    trends on Stats, and are sent with your journal when an AI
                    response is written.
                </InfoText>
                <InfoEyebrow>Mood</InfoEyebrow>
                <InfoText>
                    Your overall emotional state today. 1 is low: flat, sad or
                    down. 3 is neither good nor bad. 5 is bright: cheerful,
                    content or upbeat.
                </InfoText>
                <InfoEyebrow>Sleep quality</InfoEyebrow>
                <InfoText>
                    How rested last night's sleep left you, not only how many
                    hours you got. 1 is poor: broken or too little sleep, and
                    you woke up tired. 5 is restful: you slept through and woke
                    up refreshed.
                </InfoText>
                <InfoEyebrow>Anxiety</InfoEyebrow>
                <InfoText>
                    How tense or calm you feel today, in mind and body. 1 is
                    tense: worried, on edge or restless. 5 is calm: settled and
                    at ease.
                </InfoText>
                <InfoEyebrow>Social connectedness</InfoEyebrow>
                <InfoText>
                    How close you feel to the people in your life, such as
                    friends, family or coursemates. It's about feeling
                    connected, not how many people you saw. 1 is alone: cut
                    off or lonely, even with people around. 5 is connected:
                    supported and close to others.
                </InfoText>
            </InfoCard>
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
        height: HEADER_HEIGHT,
        marginBottom: 6,
        zIndex: 1, // keeps the buttons' tap areas above the title
    },
    // Both buttons are taken out of the layout, so their size can never move
    // anything else.
    close: {
        position: "absolute",
        left: -18,
        top: "50%",
        marginTop: -CLOSE_TAP_AREA / 2,
        width: CLOSE_TAP_AREA,
        height: CLOSE_TAP_AREA,
        alignItems: "center",
        justifyContent: "center",
    },
    info: {
        position: "absolute",
        right: -11,
        top: "50%",
        marginTop: -INFO_TAP_AREA / 2,
        width: INFO_TAP_AREA,
        height: INFO_TAP_AREA,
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
