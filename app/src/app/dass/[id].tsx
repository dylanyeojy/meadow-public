import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { BackLink } from "@/components/back-link";
import { PulsingDots } from "@/components/breathing";
import {
    ChevronRightIcon,
    InfoIcon,
    KeyIcon,
    RefreshIcon,
} from "@/components/icons";
import { InfoCard, InfoText } from "@/components/info-card";
import { LoadingCards } from "@/components/loading-blocks";
import { OfflineMessage } from "@/components/offline-message";
import { PressableScale } from "@/components/pressable-scale";
import { PrimaryButton } from "@/components/primary-button";
import { SupportChip } from "@/components/support-chip";
import { MONTH_NAMES } from "@/lib/dates";
import {
    bandLabel,
    bandRange,
    DASS_BANDS,
    DassSubscaleName,
    isRaised,
} from "@/lib/dass21";
import { ApiError, getDass, retryDass } from "@/lib/api";
import type { DassResult, DassSubscale } from "@/types/api";
import { colors, moodScale, screenBottomPadding, type } from "@/theme";

const SUBSCALES: { key: DassSubscaleName; name: string }[] = [
    { key: "depression", name: "Depression" },
    { key: "anxiety", name: "Anxiety" },
    { key: "stress", name: "Stress" },
];

function formatFullDate(iso: string): string {
    const date = new Date(iso);
    return `${date.getDate()} ${MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`;
}

// Five segments sized to the published bands. The user's band is filled,
// the bands below it tinted, the ones above left as track.
function BandBar({
    subscale,
    result,
}: {
    subscale: DassSubscaleName;
    result: DassSubscale;
}) {
    const raised = isRaised(result.band);
    const reached = DASS_BANDS.findIndex((entry) => entry.band === result.band);
    return (
        <View style={styles.bar}>
            {DASS_BANDS.map((entry, index) => {
                const bottom =
                    index === 0 ? 0 : DASS_BANDS[index - 1].top[subscale];
                const color =
                    index === reached
                        ? raised
                            ? colors.ochre
                            : colors.sage
                        : index < reached
                          ? raised
                              ? colors.ochreBorder
                              : moodScale[4]
                          : colors.sageTrack;
                return (
                    <View
                        key={entry.band}
                        style={[
                            styles.segment,
                            {
                                flex: entry.top[subscale] - bottom,
                                backgroundColor: color,
                            },
                        ]}
                    />
                );
            })}
        </View>
    );
}

function ScoreCard({
    subscale,
    name,
    result,
}: {
    subscale: DassSubscaleName;
    name: string;
    result: DassSubscale;
}) {
    const raised = isRaised(result.band);
    return (
        <View
            style={styles.card}
            accessible
            accessibilityLabel={`${name}, ${result.score} of 42, ${bandLabel(result.band)}`}
        >
            <View style={styles.cardHeader}>
                <Text style={styles.cardName}>{name}</Text>
                <View style={[styles.badge, raised && styles.badgeRaised]}>
                    <Text
                        style={[
                            styles.badgeLabel,
                            raised && styles.badgeLabelRaised,
                        ]}
                    >
                        {bandLabel(result.band)}
                    </Text>
                </View>
            </View>
            <View style={styles.scoreRow}>
                <Text style={styles.score}>{result.score}</Text>
                <Text style={styles.outOf}>of 42</Text>
            </View>
            <BandBar subscale={subscale} result={result} />
        </View>
    );
}

type RetryState = "idle" | "running" | "failed";

// generation_failed: the 19b treatment, with cause-neutral copy. A retry
// that works hands the updated result back, and the response takes the
// card's place (DASS-6).
function RetryCard({
    id,
    onDone,
}: {
    id: string;
    onDone: (result: DassResult) => void;
}) {
    const [retry, setRetry] = useState<RetryState>("idle");

    async function generate() {
        setRetry("running");
        try {
            const result = await retryDass(id);
            if (result.ai_status === "generation_failed") {
                setRetry("failed");
            }
            onDone(result);
        } catch {
            setRetry("failed");
        }
    }

    return (
        <View style={styles.retryCard}>
            <View style={styles.retryMessage}>
                <View style={styles.retryIcon}>
                    <InfoIcon color={colors.tertiary} size={20} />
                </View>
                <View style={styles.retryText}>
                    <Text style={styles.retryTitle}>No AI response yet</Text>
                    <Text style={styles.retryBody}>
                        {retry === "failed"
                            ? "Still not working. Your results are safe either way."
                            : "Your results were saved as normal, but a response couldn't be written at the time."}
                    </Text>
                </View>
            </View>
            {retry === "running" ? (
                <View
                    style={styles.retrySlot}
                    accessible
                    accessibilityLabel="Generating an AI response"
                >
                    <PulsingDots />
                </View>
            ) : (
                <PressableScale
                    style={[styles.retrySlot, styles.retryButton]}
                    onPress={generate}
                    accessibilityRole="button"
                >
                    <RefreshIcon color={colors.surface} size={17} />
                    <Text style={styles.retryLabel}>Generate AI response</Text>
                </PressableScale>
            )}
        </View>
    );
}

// Screen 27. Scores and bands are the server's scoring of the user's own
// answers, never classifier output (decision 14). The AI response describes
// and never routes; nothing here is written to memory.
export default function DassResultsScreen() {
    const { id, from = "more" } = useLocalSearchParams<{
        id: string;
        from?: string;
    }>();
    const [result, setResult] = useState<DassResult | null>(null);
    const [failed, setFailed] = useState(false);
    const [showInfo, setShowInfo] = useState(false);

    async function load() {
        setFailed(false);
        try {
            setResult(await getDass(id));
        } catch (error) {
            // Gone since the list loaded: nothing to show here
            if (error instanceof ApiError && error.status === 404) {
                router.back();
                return;
            }
            setFailed(true);
        }
    }

    useEffect(() => {
        load();
    }, [id]);

    return (
        <SafeAreaView style={styles.screen}>
            <ScrollView
                style={styles.scroll}
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
            >
                <View style={styles.header}>
                    <BackLink label={from === "stats" ? "Stats" : "More"} />
                    <PressableScale
                        style={styles.infoButton}
                        onPress={() => setShowInfo(true)}
                        accessibilityRole="button"
                        accessibilityLabel="How these scores work"
                    >
                        <InfoIcon color={colors.tertiary} size={22} />
                    </PressableScale>
                </View>
                <Text style={styles.title}>Your DASS-21 results</Text>

                {/* Loading and offline from decision 29: the title stays */}
                {result === null && !failed && (
                    <View style={styles.loading}>
                        <LoadingCards count={3} />
                    </View>
                )}
                {result === null && failed && (
                    <View style={styles.offline}>
                        <OfflineMessage onRetry={load} />
                    </View>
                )}

                {result && (
                    <>
                        <Text style={styles.date}>
                            {formatFullDate(result.created_at)}
                        </Text>
                        <View style={styles.cards}>
                            {SUBSCALES.map(({ key, name }) => (
                                <ScoreCard
                                    key={key}
                                    subscale={key}
                                    name={name}
                                    result={result[key]}
                                />
                            ))}
                        </View>

                        {result.ai_status === "complete" &&
                            result.ai_response && (
                                <View style={styles.aiCard}>
                                    <Text style={styles.aiEyebrow}>
                                        AI response
                                    </Text>
                                    <Text style={styles.aiText}>
                                        {result.ai_response}
                                    </Text>
                                </View>
                            )}
                        {result.ai_status === "no_api_key" && (
                            <PressableScale
                                style={styles.keyPanel}
                                onPress={() => router.push("/profile")}
                                accessibilityRole="button"
                            >
                                <KeyIcon color={colors.sageDeep} size={20} />
                                <Text style={styles.keyText}>
                                    Add your own AI key to get an AI response on
                                    your results
                                </Text>
                                <ChevronRightIcon color={colors.sageDeep} />
                            </PressableScale>
                        )}
                        {result.ai_status === "generation_failed" && (
                            <RetryCard id={result.id} onDone={setResult} />
                        )}

                        {/* Fixed content, set by the server (decision 17) */}
                        {result.show_support && (
                            <SupportChip style={styles.support} />
                        )}
                    </>
                )}
            </ScrollView>

            <PrimaryButton
                label="Done"
                onPress={() => router.back()}
                style={styles.done}
            />

            <InfoCard
                visible={showInfo}
                title="How these scores work"
                onClose={() => setShowInfo(false)}
            >
                <InfoText>
                    The DASS-21 asks 21 questions about the past week, seven for
                    each of depression, anxiety and stress. Each subscale score
                    is doubled so it can be read against the original DASS-42,
                    which is why every score runs from 0 to 42.
                </InfoText>
                <View style={styles.infoDivider} />
                <Text style={styles.tableTitle}>Published bands</Text>
                <ScrollView
                    horizontal
                    style={styles.tableScroll}
                    // Android fades a scrollbar out unless told to keep it,
                    // and this one shows there is more table to the right
                    persistentScrollbar
                    contentContainerStyle={styles.tableContent}
                >
                    <View>
                        <View style={[styles.tableRow, styles.tableHead]}>
                            <View style={styles.bandColumn} />
                            {SUBSCALES.map(({ key, name }) => (
                                <Text key={key} style={styles.headCell}>
                                    {name}
                                </Text>
                            ))}
                        </View>
                        {DASS_BANDS.map((entry, index) => (
                            <View
                                key={entry.band}
                                style={[
                                    styles.tableRow,
                                    styles.bodyRow,
                                    index < DASS_BANDS.length - 1 &&
                                        styles.rowDivider,
                                ]}
                            >
                                <Text
                                    style={[styles.bandColumn, styles.bandCell]}
                                >
                                    {entry.label}
                                </Text>
                                {SUBSCALES.map(({ key }) => (
                                    <Text key={key} style={styles.valueCell}>
                                        {bandRange(index, key)}
                                    </Text>
                                ))}
                            </View>
                        ))}
                    </View>
                </ScrollView>
                <Text style={styles.tableHint}>
                    Scroll the table sideways for all three.
                </Text>
                <Text style={styles.infoClosing}>
                    Bands describe how your answers compare with a general
                    sample. They are not a diagnosis, and a single check is a
                    snapshot of one week.
                </Text>
            </InfoCard>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: colors.sand,
        paddingBottom: screenBottomPadding,
    },
    scroll: {
        flex: 1,
    },
    // flexGrow lets the offline state fill the screen below the title
    content: {
        flexGrow: 1,
        paddingHorizontal: 22,
        paddingTop: 4,
        paddingBottom: 16,
    },
    loading: {
        marginTop: 18,
    },
    offline: {
        flex: 1,
    },
    header: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },
    infoButton: {
        width: 44,
        height: 44,
        alignItems: "center",
        justifyContent: "center",
        marginRight: -11,
    },
    title: {
        ...type.title1,
        color: colors.ink,
        marginTop: 2,
    },
    date: {
        ...type.subhead,
        fontWeight: "400",
        color: colors.muted,
        marginTop: 4,
    },
    cards: {
        gap: 10,
        marginTop: 18,
    },
    card: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 20,
        paddingVertical: 16,
        paddingHorizontal: 18,
    },
    cardHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },
    cardName: {
        ...type.headline,
        color: colors.ink,
    },
    badge: {
        backgroundColor: colors.sageFill,
        borderRadius: 999,
        paddingVertical: 5,
        paddingHorizontal: 12,
    },
    badgeRaised: {
        backgroundColor: colors.ochreFill,
    },
    badgeLabel: {
        ...type.footnote,
        fontWeight: "700",
        color: colors.forest,
    },
    badgeLabelRaised: {
        color: colors.ochreInk,
    },
    scoreRow: {
        flexDirection: "row",
        alignItems: "baseline",
        gap: 6,
        marginTop: 10,
    },
    score: {
        fontFamily: "PlusJakartaSans",
        fontSize: 32,
        fontWeight: "700",
        letterSpacing: -0.6,
        lineHeight: 36,
        color: colors.ink,
    },
    outOf: {
        ...type.footnote,
        color: colors.muted,
    },
    bar: {
        flexDirection: "row",
        gap: 3,
        marginTop: 12,
    },
    segment: {
        height: 7,
        borderRadius: 999,
    },
    aiCard: {
        backgroundColor: colors.sageFill,
        borderRadius: 20,
        paddingVertical: 16,
        paddingHorizontal: 18,
        marginTop: 14,
    },
    aiEyebrow: {
        ...type.caption,
        fontWeight: "700",
        letterSpacing: 0.4,
        textTransform: "uppercase",
        color: colors.sageDeep,
    },
    aiText: {
        ...type.reading,
        color: colors.forest,
        marginTop: 8,
    },
    keyPanel: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        backgroundColor: colors.sageFill,
        borderRadius: 20,
        paddingVertical: 16,
        paddingHorizontal: 18,
        marginTop: 14,
    },
    keyText: {
        ...type.callout,
        color: colors.sageDeep,
        flex: 1,
    },
    retryCard: {
        backgroundColor: colors.subtle,
        borderRadius: 20,
        padding: 18,
        marginTop: 14,
    },
    retryMessage: {
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 12,
    },
    retryIcon: {
        marginTop: 2,
    },
    retryText: {
        flex: 1,
    },
    retryTitle: {
        ...type.subhead,
        fontWeight: "700",
        color: colors.muted,
    },
    retryBody: {
        ...type.subhead,
        fontWeight: "400",
        lineHeight: 23,
        color: colors.muted,
        marginTop: 3,
    },
    // The button and the dots share one height, so the card does not jump
    retrySlot: {
        minHeight: 52,
        alignItems: "center",
        justifyContent: "center",
        marginTop: 14,
    },
    retryButton: {
        flexDirection: "row",
        gap: 9,
        backgroundColor: colors.sage,
        borderRadius: 16,
    },
    retryLabel: {
        ...type.headline,
        fontSize: 16,
        color: colors.surface,
    },
    support: {
        marginTop: 14,
    },
    done: {
        marginHorizontal: 22,
        marginTop: 8,
    },
    infoDivider: {
        height: 1,
        backgroundColor: colors.border,
        marginVertical: 16,
    },
    tableTitle: {
        ...type.headline,
        color: colors.ink,
    },
    tableScroll: {
        marginTop: 12,
    },
    // Room under the last row for the scrollbar
    tableContent: {
        paddingBottom: 8,
    },
    tableRow: {
        flexDirection: "row",
        alignItems: "baseline",
    },
    tableHead: {
        paddingBottom: 8,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    bodyRow: {
        paddingVertical: 10,
    },
    rowDivider: {
        borderBottomWidth: 1,
        borderBottomColor: colors.subtle,
    },
    bandColumn: {
        width: 140,
    },
    headCell: {
        ...type.caption,
        fontWeight: "700",
        letterSpacing: 0.4,
        textTransform: "uppercase",
        color: colors.tertiary,
        width: 90,
        textAlign: "center",
    },
    bandCell: {
        ...type.callout,
        lineHeight: 22,
        color: colors.ink,
    },
    valueCell: {
        ...type.callout,
        fontWeight: "600",
        lineHeight: 22,
        color: colors.muted,
        width: 90,
        textAlign: "center",
    },
    tableHint: {
        ...type.footnote,
        color: colors.tertiary,
        marginTop: 8,
    },
    infoClosing: {
        ...type.subhead,
        fontWeight: "400",
        lineHeight: 24,
        color: colors.muted,
        marginTop: 22,
    },
});
