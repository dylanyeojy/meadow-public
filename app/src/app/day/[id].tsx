import { useEffect, useState } from "react";
import {
    LayoutChangeEvent,
    NativeScrollEvent,
    NativeSyntheticEvent,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { PressableScale } from "@/components/pressable-scale";
import { BackLink } from "@/components/back-link";
import { ConfirmCard } from "@/components/confirm-card";
import { DriftingCaptions } from "@/components/drifting-captions";
import { InfoIcon, RefreshIcon, TrashIcon } from "@/components/icons";
import { formatDayTitle, formatTime } from "@/lib/dates";
import { LoadingCards } from "@/components/loading-blocks";
import { OfflineMessage } from "@/components/offline-message";
import { ApiError, deleteCheckIn, getCheckIn, retryCheckIn } from "@/lib/api";
import { setPendingResponse } from "@/lib/pending-response";
import type { CheckInDetail } from "@/types/api";
import { colors, type } from "@/theme";

// The four bars, in the dimension colours the chart uses
const RATINGS: {
    key: "mood" | "sleep_quality" | "anxiety" | "social_connectedness";
    label: string;
    color: string;
}[] = [
    { key: "mood", label: "Mood", color: colors.sage },
    { key: "sleep_quality", label: "Sleep", color: colors.sleepBlue },
    { key: "anxiety", label: "Anxiety", color: colors.ochre },
    { key: "social_connectedness", label: "Social", color: colors.destructive },
];

const PAGE_GAP = 12;

// The raw values as entered, never reverse-coded or combined into a score
function RatingsCard({ entry }: { entry: CheckInDetail }) {
    return (
        <View style={styles.card}>
            <Text style={styles.cardTitle}>How you rated the day</Text>
            <View style={styles.ratingRows}>
                {RATINGS.map((rating) => {
                    const value = entry[rating.key];
                    return (
                        <View
                            key={rating.key}
                            style={styles.ratingRow}
                            accessible
                            accessibilityLabel={`${rating.label}, ${value} out of 5`}
                        >
                            <Text style={styles.ratingLabel}>
                                {rating.label}
                            </Text>
                            <View style={styles.track}>
                                <View
                                    style={[
                                        styles.fill,
                                        {
                                            width: `${value * 20}%`,
                                            backgroundColor: rating.color,
                                        },
                                    ]}
                                />
                            </View>
                            <Text style={styles.ratingValue}>{value}</Text>
                        </View>
                    );
                })}
            </View>
        </View>
    );
}

function JournalCard({
    text,
    swipeHint,
}: {
    text: string;
    swipeHint: boolean;
}) {
    return (
        <View style={styles.journal}>
            <View style={styles.journalHeader}>
                <Text style={styles.cardTitle}>Your journal</Text>
                {swipeHint && <Text style={styles.swipeHint}>swipe →</Text>}
            </View>
            <Text style={styles.reading}>{text}</Text>
        </View>
    );
}

// Screen 19's two pages: the journal, then the AI response
function ResponsePager({ journal, body }: { journal: string; body: string }) {
    const [pageWidth, setPageWidth] = useState(0);
    const [page, setPage] = useState(0);
    // Each card's own height. The swipe area takes the height of the card
    // being shown, so the dots sit right under it, not under the taller card.
    const [heights, setHeights] = useState([0, 0]);

    function measure(index: number) {
        return (event: LayoutChangeEvent) => {
            const height = event.nativeEvent.layout.height;
            setHeights((current) =>
                index === 0 ? [height, current[1]] : [current[0], height],
            );
        };
    }

    function onScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
        const x = event.nativeEvent.contentOffset.x;
        setPage(Math.round(x / (pageWidth + PAGE_GAP)));
    }

    return (
        <View
            style={styles.pager}
            onLayout={(event) => setPageWidth(event.nativeEvent.layout.width)}
        >
            {pageWidth > 0 && (
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    snapToInterval={pageWidth + PAGE_GAP}
                    decelerationRate="fast"
                    onScroll={onScroll}
                    scrollEventThrottle={16}
                    style={heights[page] > 0 && { height: heights[page] }}
                    contentContainerStyle={styles.pages}
                >
                    <View style={{ width: pageWidth }} onLayout={measure(0)}>
                        <JournalCard text={journal} swipeHint />
                    </View>
                    <View
                        style={[styles.responseCard, { width: pageWidth }]}
                        onLayout={measure(1)}
                    >
                        <Text style={styles.responseTitle}>
                            What Meadow said back
                        </Text>
                        <Text style={[styles.reading, styles.responseText]}>
                            {body}
                        </Text>
                    </View>
                </ScrollView>
            )}
            {/* Page dots show where you are; swiping is how you move */}
            <View style={styles.dots}>
                {[0, 1].map((index) => (
                    <View
                        key={index}
                        style={[styles.dot, index === page && styles.dotActive]}
                    />
                ))}
            </View>
        </View>
    );
}

type RetryState = "idle" | "running" | "failed";

// Screen 19b's card. REQ_F312: the retry re-runs the whole pipeline from the
// stored entry and never reopens it for editing.
function RetryCard({ id }: { id: string }) {
    const [retry, setRetry] = useState<RetryState>("idle");

    async function generate() {
        setRetry("running");
        try {
            // The result opens on the response screens (10 to 16), exactly as
            // a live check-in does, crisis included
            const result = await retryCheckIn(id);
            setPendingResponse(result);
            router.push("/check-in/response");
            setRetry("idle");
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
                    {/* Cause-neutral copy, decision 20 in 10 */}
                    <Text style={styles.retryBody}>
                        {retry === "failed"
                            ? "Still not working. Your entry is safe either way."
                            : "Your entry was saved as normal, but a response couldn't be written at the time."}
                    </Text>
                </View>
            </View>
            {retry === "running" ? (
                <View
                    style={styles.retrySlot}
                    accessible
                    accessibilityLabel="Generating an AI response"
                >
                    {/* Screen 9's captions, as 19b asks for its indicator */}
                    <DriftingCaptions />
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

// Screens 19 and 19b. Past entries are read-only: delete is offered,
// editing is not.
export default function DayDetailScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const [entry, setEntry] = useState<CheckInDetail | null>(null);
    const [failed, setFailed] = useState(false);
    const [confirmingDelete, setConfirmingDelete] = useState(false);

    async function load() {
        setFailed(false);
        try {
            setEntry(await getCheckIn(id));
        } catch (error) {
            // Deleted since the calendar loaded: nothing to show here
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

    // If the delete fails, the confirm card stays open, so the user can try
    // again or cancel; nothing pretends the entry is gone.
    async function deleteEntry() {
        try {
            await deleteCheckIn(id);
            setConfirmingDelete(false);
            router.back();
        } catch {}
    }

    const date = entry ? new Date(entry.created_at) : null;
    // 19 when a response exists, 19b when retryable (the API mapping in 10)
    const body = entry?.display.body ?? null;

    return (
        <SafeAreaView style={styles.screen}>
            <ScrollView contentContainerStyle={styles.content}>
                <View style={styles.header}>
                    <BackLink label="Calendar" />
                    {entry && (
                        <PressableScale
                            style={styles.delete}
                            onPress={() => setConfirmingDelete(true)}
                            accessibilityRole="button"
                            accessibilityLabel="Delete this check-in"
                        >
                            <TrashIcon
                                color={colors.tertiary}
                                size={24}
                                strokeWidth={1.9}
                            />
                        </PressableScale>
                    )}
                </View>

                {/* Loading and offline from decision 29: the back link stays */}
                {entry === null && !failed && (
                    <View style={styles.loading}>
                        <LoadingCards count={2} tall />
                    </View>
                )}
                {entry === null && failed && (
                    <View style={styles.offline}>
                        <OfflineMessage onRetry={load} />
                    </View>
                )}

                {entry && date && (
                    <>
                        <Text style={styles.title}>{formatDayTitle(date)}</Text>
                        <Text style={styles.time}>
                            Checked in at {formatTime(date)}
                        </Text>

                        <RatingsCard entry={entry} />

                        {body !== null && !entry.display.retryable ? (
                            <ResponsePager
                                journal={entry.journal_text}
                                body={body}
                            />
                        ) : (
                            <>
                                <View style={styles.pager}>
                                    <JournalCard
                                        text={entry.journal_text}
                                        swipeHint={false}
                                    />
                                </View>
                                <RetryCard id={entry.id} />
                            </>
                        )}
                    </>
                )}
            </ScrollView>

            {confirmingDelete && (
                <ConfirmCard
                    icon={<TrashIcon color={colors.clayInk} size={22} />}
                    tileColor={colors.clayFill}
                    title="Delete this check-in?"
                    body="This removes the ratings, the journal entry and any AI response from this day. This can't be undone."
                    confirmLabel="Delete"
                    confirmColor={colors.destructive}
                    onConfirm={deleteEntry}
                    onCancel={() => setConfirmingDelete(false)}
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: colors.sand,
    },
    content: {
        flexGrow: 1,
        paddingHorizontal: 22,
        paddingTop: 4,
        paddingBottom: 24,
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
    delete: {
        width: 44,
        height: 44,
        alignItems: "center",
        justifyContent: "center",
        marginRight: -12,
    },
    title: {
        ...type.title1,
        color: colors.ink,
        marginTop: 4,
    },
    time: {
        ...type.footnote,
        color: colors.muted,
        marginTop: 2,
    },
    card: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 20,
        paddingVertical: 16,
        paddingHorizontal: 18,
        marginTop: 18,
    },
    cardTitle: {
        ...type.subhead,
        color: colors.muted,
    },
    ratingRows: {
        gap: 12,
        marginTop: 14,
    },
    ratingRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    ratingLabel: {
        ...type.subhead,
        fontWeight: "400",
        color: colors.ink,
        width: 90,
    },
    track: {
        flex: 1,
        height: 8,
        borderRadius: 999,
        backgroundColor: colors.border,
        overflow: "hidden",
    },
    fill: {
        height: "100%",
        borderRadius: 999,
    },
    ratingValue: {
        ...type.footnote,
        fontWeight: "700",
        color: colors.forest,
        width: 28,
        textAlign: "right",
    },
    pager: {
        marginTop: 14,
    },
    // flex-start lets each card keep its own height, instead of both
    // stretching to the taller one
    pages: {
        gap: PAGE_GAP,
        alignItems: "flex-start",
    },
    journal: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 20,
        padding: 18,
    },
    journalHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 10,
    },
    swipeHint: {
        ...type.caption,
        color: colors.tertiary,
    },
    reading: {
        ...type.reading,
        color: colors.ink,
    },
    responseCard: {
        backgroundColor: colors.sageFill,
        borderRadius: 20,
        padding: 18,
    },
    responseTitle: {
        ...type.subhead,
        fontWeight: "700",
        color: colors.sageDeep,
        marginBottom: 8,
    },
    responseText: {
        color: colors.forest,
    },
    dots: {
        flexDirection: "row",
        justifyContent: "center",
        gap: 7,
        marginTop: 12,
    },
    dot: {
        width: 7,
        height: 7,
        borderRadius: 3.5,
        backgroundColor: colors.faint,
    },
    dotActive: {
        backgroundColor: colors.sage,
    },
    retryCard: {
        backgroundColor: colors.subtle,
        borderRadius: 20,
        padding: 18,
        marginTop: 12,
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
    // The button and the captions that replace it share one height, so the card
    // does not jump while the retry runs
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
});
