import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { TrendChart } from "@/components/trend-chart";
import { PressableScale } from "@/components/pressable-scale";
import { ChevronRightIcon, InfoIcon } from "@/components/icons";
import { InfoCard, InfoEyebrow, InfoText } from "@/components/info-card";
import { MONTH_NAMES } from "@/lib/dates";
import { isRaised } from "@/lib/dass21";
import { meanPoint, Range, TrendPoint, trendFor } from "@/lib/history";
import { LoadingCards } from "@/components/loading-blocks";
import { OfflineMessage } from "@/components/offline-message";
import { useCheckInHistory } from "@/lib/use-check-in-history";
import { useDassHistory } from "@/lib/use-dass-history";
import type { DassSubscale, DassSummary } from "@/types/api";
import { colors, type } from "@/theme";

// Decision 34 in 10: five ranges, labelled short so they fit one row
const RANGES: { range: Range; label: string; name: string }[] = [
    { range: "2W", label: "2W", name: "2 weeks" },
    { range: "1M", label: "1M", name: "1 month" },
    { range: "3M", label: "3M", name: "3 months" },
    { range: "6M", label: "6M", name: "6 months" },
    { range: "1Y", label: "1Y", name: "1 year" },
];

const SERIES: { key: keyof TrendPoint; label: string; color: string }[] = [
    { key: "mood", label: "Mood", color: colors.sage },
    { key: "sleep", label: "Sleep", color: colors.sleepBlue },
    { key: "anxiety", label: "Anxiety", color: colors.ochre },
    { key: "social", label: "Social", color: colors.destructive },
];

// The list shows this many checks until "See all" is tapped
const DASS_PREVIEW = 3;

// "4 July 2026"
function formatFullDate(iso: string): string {
    const date = new Date(iso);
    return `${date.getDate()} ${MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`;
}

function ScoreChip({
    letter,
    subscale,
}: {
    letter: string;
    subscale: DassSubscale;
}) {
    const raised = isRaised(subscale.band);
    return (
        <View style={[styles.chip, raised && styles.chipRaised]}>
            <Text style={[styles.chipLetter, raised && styles.chipInkRaised]}>
                {letter}
            </Text>
            <Text style={[styles.chipScore, raised && styles.chipInkRaised]}>
                {subscale.score}
            </Text>
        </View>
    );
}

function DassRow({ result, last }: { result: DassSummary; last: boolean }) {
    const date = formatFullDate(result.created_at);
    return (
        // Opens the full result, screen 27
        <PressableScale
            style={[styles.dassRow, !last && styles.dassRowDivider]}
            onPress={() =>
                router.push({
                    pathname: "/dass/[id]",
                    params: { id: result.id, from: "stats" },
                })
            }
            accessibilityRole="button"
            accessibilityLabel={`DASS-21 check, ${date}. Depression ${result.depression.score}, anxiety ${result.anxiety.score}, stress ${result.stress.score}`}
        >
            <Text style={styles.dassDate}>{date}</Text>
            <View style={styles.chips}>
                <ScoreChip letter="D" subscale={result.depression} />
                <ScoreChip letter="A" subscale={result.anxiety} />
                <ScoreChip letter="S" subscale={result.stress} />
            </View>
            <ChevronRightIcon color={colors.tertiary} />
        </PressableScale>
    );
}

// Screen 20
export default function StatsScreen() {
    const [range, setRange] = useState<Range>("2W");
    const [showAllDass, setShowAllDass] = useState(false);
    const [showInfo, setShowInfo] = useState(false);

    const { entries, failed, reload } = useCheckInHistory();
    const { daily, points } = trendFor(entries ?? [], range);
    const averages = daily.length > 0 ? meanPoint(daily) : null;
    // null until loaded: the DASS-21 card waits for it rather than showing
    // the empty state by mistake
    const { results: dassResults } = useDassHistory();
    const dassHistory = dassResults ?? [];
    const dassRows = showAllDass
        ? dassHistory
        : dassHistory.slice(0, DASS_PREVIEW);

    return (
        <SafeAreaView edges={["top"]} style={styles.screen}>
            <ScrollView contentContainerStyle={styles.content}>
                <View style={styles.header}>
                    <Text style={styles.title}>Your trends</Text>
                    <PressableScale
                        style={styles.infoButton}
                        onPress={() => setShowInfo(true)}
                        accessibilityRole="button"
                        accessibilityLabel="How to read your trends"
                    >
                        <InfoIcon color={colors.tertiary} size={22} />
                    </PressableScale>
                </View>

                <View style={styles.ranges}>
                    {RANGES.map((option) => {
                        const active = option.range === range;
                        return (
                            <PressableScale
                                key={option.range}
                                style={[
                                    styles.rangeChip,
                                    active && styles.rangeChipActive,
                                ]}
                                onPress={() => setRange(option.range)}
                                accessibilityRole="button"
                                accessibilityLabel={option.name}
                                accessibilityState={{ selected: active }}
                            >
                                <Text
                                    style={[
                                        styles.rangeLabel,
                                        active && styles.rangeLabelActive,
                                    ]}
                                >
                                    {option.label}
                                </Text>
                            </PressableScale>
                        );
                    })}
                </View>

                {/* Loading and offline from decision 29, in place of the
                    chart and averages; the DASS-21 history below is separate */}
                {entries === null && !failed ? (
                    <View style={styles.loading}>
                        <LoadingCards count={2} tall />
                    </View>
                ) : entries === null ? (
                    <OfflineMessage onRetry={reload} />
                ) : daily.length < 2 || averages === null ? (
                    // Empty state from 10: averages are hidden, never zeroed
                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>
                            Not enough to show a trend yet
                        </Text>
                        <Text style={styles.emptyBody}>
                            Check in on two or more days in this range and your
                            lines and averages appear here.
                        </Text>
                    </View>
                ) : (
                    <>
                        <View style={styles.card}>
                            {/* Raw ratings: 5 is best on all four, so every line rises as it improves */}
                            <TrendChart
                                moods={points.map((point) => point.mood)}
                                sleeps={points.map((point) => point.sleep)}
                                anxieties={points.map((point) => point.anxiety)}
                                socials={points.map((point) => point.social)}
                            />
                            <View style={styles.legend}>
                                {SERIES.map((series) => (
                                    <View
                                        key={series.key}
                                        style={styles.legendItem}
                                    >
                                        <View
                                            style={[
                                                styles.legendLine,
                                                {
                                                    backgroundColor:
                                                        series.color,
                                                },
                                            ]}
                                        />
                                        <Text style={styles.legendLabel}>
                                            {series.label}
                                        </Text>
                                    </View>
                                ))}
                            </View>
                        </View>

                        {/* Averages as entered, one check-in per day */}
                        <View style={styles.averages}>
                            {SERIES.map((series) => (
                                <View key={series.key} style={styles.average}>
                                    <Text style={styles.averageLabel}>
                                        Avg {series.label.toLowerCase()}
                                    </Text>
                                    <Text
                                        style={[
                                            styles.averageValue,
                                            { color: series.color },
                                        ]}
                                    >
                                        {averages[series.key].toFixed(1)}
                                        <Text style={styles.averageOutOf}>
                                            {" "}
                                            / 5
                                        </Text>
                                    </Text>
                                </View>
                            ))}
                        </View>
                    </>
                )}

                {/* DASS-21 stays separate from the check-in pipeline */}
                {dassResults !== null && (
                    <View style={[styles.card, styles.dassCard]}>
                        <View style={styles.dassHeader}>
                            <Text style={styles.cardTitle}>DASS-21 history</Text>
                            {dassHistory.length > DASS_PREVIEW && (
                                <PressableScale
                                    style={styles.seeAll}
                                    onPress={() => setShowAllDass(!showAllDass)}
                                    accessibilityRole="button"
                                >
                                    <Text style={styles.seeAllLabel}>
                                        {showAllDass ? "Show fewer" : "See all"}
                                    </Text>
                                </PressableScale>
                            )}
                        </View>

                        {dassHistory.length === 0 ? (
                            <>
                                <Text style={styles.dassCaption}>
                                    You haven't taken the DASS-21 yet.
                                </Text>
                                {/* Opens the introduction, screen 22a */}
                                <PressableScale
                                    style={styles.takeButton}
                                    onPress={() =>
                                        router.push({
                                            pathname: "/dass",
                                            params: { from: "stats" },
                                        })
                                    }
                                    accessibilityRole="button"
                                >
                                    <Text style={styles.takeLabel}>
                                        Take the assessment
                                    </Text>
                                </PressableScale>
                            </>
                        ) : (
                            <>
                                <Text style={styles.dassCaption}>
                                    Your own scores for depression, anxiety and
                                    stress. Tap a check to see the full result.
                                </Text>
                                {dassRows.map((result, index) => (
                                    <DassRow
                                        key={result.id}
                                        result={result}
                                        last={index === dassRows.length - 1}
                                    />
                                ))}
                            </>
                        )}
                    </View>
                )}
            </ScrollView>

            {/* Says which way each rating runs, since anxiety's 5 is calm (CP-52) */}
            <InfoCard
                visible={showInfo}
                title="How to read your trends"
                onClose={() => setShowInfo(false)}
            >
                <InfoText>
                    You rate each part of your day from 1 to 5, and 5 is always
                    the best.
                </InfoText>
                <InfoEyebrow>Your ratings</InfoEyebrow>
                <InfoText>
                    Mood, from low to bright. Sleep, from poor to restful.
                    Anxiety, from tense to calm. Social, from alone to
                    connected.
                </InfoText>
                <InfoEyebrow>The chart and averages</InfoEyebrow>
                <InfoText>
                    Your ratings as you entered them. A line going up, or a
                    higher average, means that part of your day got better.
                </InfoText>
            </InfoCard>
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
        paddingTop: 8,
        paddingBottom: 20,
    },
    header: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },
    title: {
        ...type.title1,
        color: colors.ink,
    },
    infoButton: {
        width: 44,
        height: 44,
        alignItems: "center",
        justifyContent: "center",
        marginRight: -11,
        marginVertical: -6,
    },
    ranges: {
        flexDirection: "row",
        gap: 8,
        marginTop: 14,
    },
    rangeChip: {
        flex: 1,
        minHeight: 44,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 16,
    },
    rangeChipActive: {
        backgroundColor: colors.sageFill,
        borderWidth: 1.5,
        borderColor: colors.sage,
    },
    rangeLabel: {
        ...type.callout,
        fontWeight: "600",
        color: colors.muted,
    },
    rangeLabelActive: {
        fontWeight: "700",
        color: colors.forest,
    },
    card: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 20,
        padding: 18,
        marginTop: 16,
    },
    loading: {
        marginTop: 16,
    },
    cardTitle: {
        ...type.headline,
        color: colors.ink,
    },
    emptyBody: {
        ...type.subhead,
        fontWeight: "400",
        lineHeight: 22,
        color: colors.muted,
        marginTop: 6,
    },
    legend: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 12,
        marginTop: 14,
    },
    legendItem: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
    },
    // Nudged down 1px to sit in the middle of the lowercase letters, as on Home
    legendLine: {
        width: 12,
        height: 3,
        borderRadius: 2,
        transform: [{ translateY: 1 }],
    },
    legendLabel: {
        ...type.caption,
        fontWeight: "400",
        color: colors.muted,
        includeFontPadding: false,
    },
    averages: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 12,
        marginTop: 14,
    },
    average: {
        width: "48%",
        flexGrow: 1,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 20,
        padding: 16,
    },
    averageLabel: {
        ...type.footnote,
        color: colors.muted,
    },
    averageValue: {
        ...type.title1,
        letterSpacing: 0,
        marginTop: 4,
    },
    averageOutOf: {
        ...type.subhead,
        color: colors.tertiary,
    },
    dassCard: {
        marginTop: 14,
    },
    dassHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 6,
    },
    // 44px tall for the tap target, pulled in so the card keeps its spacing
    seeAll: {
        minHeight: 44,
        justifyContent: "center",
        paddingLeft: 12,
        marginVertical: -12,
    },
    seeAllLabel: {
        ...type.footnote,
        fontWeight: "700",
        color: colors.sage,
    },
    dassCaption: {
        ...type.footnote,
        lineHeight: 19,
        color: colors.muted,
        marginBottom: 8,
    },
    dassRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        minHeight: 44,
        paddingVertical: 11,
    },
    dassRowDivider: {
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    dassDate: {
        ...type.callout,
        fontWeight: "600",
        color: colors.ink,
        flex: 1,
    },
    chips: {
        flexDirection: "row",
        gap: 6,
    },
    chip: {
        minWidth: 38,
        alignItems: "center",
        backgroundColor: colors.sageFill,
        borderRadius: 10,
        paddingVertical: 5,
        paddingHorizontal: 7,
    },
    chipRaised: {
        backgroundColor: colors.ochreFill,
    },
    chipLetter: {
        ...type.caption2,
        fontSize: 10,
        fontWeight: "700",
        letterSpacing: 0.3,
        color: colors.sageDeep,
    },
    chipScore: {
        ...type.subhead,
        fontWeight: "700",
        lineHeight: 18,
        color: colors.forest,
    },
    chipInkRaised: {
        color: colors.ochreInk,
    },
    takeButton: {
        minHeight: 44,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors.sage,
        borderRadius: 16,
        paddingVertical: 13,
        marginTop: 6,
    },
    takeLabel: {
        ...type.headline,
        fontSize: 16,
        color: colors.surface,
    },
});
