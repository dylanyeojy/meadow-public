import { useState } from "react";
import { router } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MonthGrid } from "@/components/month-grid";
import { PressableScale } from "@/components/pressable-scale";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/icons";
import { colors, moodScale, type } from "@/theme";
import { MONTH_NAMES } from "@/lib/dates";
import { OfflineMessage } from "@/components/offline-message";
import { useCheckInHistory } from "@/lib/use-check-in-history";
import type { CheckInSummary } from "@/types/api";

// The check-in that stands for each day of one month. Where a day has more
// than one, the latest wins: it colours the day and opens on tap.
function latestByDay(
    entries: CheckInSummary[],
    year: number,
    month: number,
): Record<number, CheckInSummary> {
    const oldestFirst = [...entries].sort((a, b) =>
        a.created_at.localeCompare(b.created_at),
    );
    const latest: Record<number, CheckInSummary> = {};

    for (const entry of oldestFirst) {
        const date = new Date(entry.created_at);
        if (date.getFullYear() === year && date.getMonth() === month) {
            latest[date.getDate()] = entry;
        }
    }

    return latest;
}

// Screen 18
export default function CalendarScreen() {
    const now = new Date();
    const { entries, failed, reload } = useCheckInHistory();
    const [shown, setShown] = useState({
        year: now.getFullYear(),
        month: now.getMonth(),
    });

    // Day 1 of the month before or after; Date rolls the year over itself.
    function changeMonth(step: number) {
        setShown((current) => {
            const date = new Date(current.year, current.month + step, 1);
            return { year: date.getFullYear(), month: date.getMonth() };
        });
    }

    // While the history loads, the grid shows with no colours and the
    // empty-month line stays hidden, so it never says "no check-ins" early
    const latest = latestByDay(entries ?? [], shown.year, shown.month);

    // Each day's mood rating, from the user's own ratings only, never the
    // classifier
    const moods: Record<number, number> = {};
    for (const day in latest) {
        moods[day] = latest[day].mood;
    }
    const isEmptyMonth = entries !== null && Object.keys(moods).length === 0;
    const monthName = MONTH_NAMES[shown.month];

    return (
        <SafeAreaView edges={["top"]} style={styles.screen}>
            <ScrollView contentContainerStyle={styles.content}>
                <Text style={styles.title}>Calendar</Text>

                {/* Offline from decision 29, in place of the month */}
                {entries === null && failed ? (
                    <View style={styles.offline}>
                        <OfflineMessage onRetry={reload} />
                    </View>
                ) : (
                    <>
                        <View style={styles.monthRow}>
                            <PressableScale
                                style={styles.arrow}
                                onPress={() => changeMonth(-1)}
                                accessibilityRole="button"
                                accessibilityLabel="Previous month"
                            >
                                <View style={styles.arrowCircle}>
                                    <ChevronLeftIcon color={colors.sageDeep} />
                                </View>
                            </PressableScale>
                            <Text style={styles.monthLabel}>
                                {monthName} {shown.year}
                            </Text>
                            <PressableScale
                                style={styles.arrow}
                                onPress={() => changeMonth(1)}
                                accessibilityRole="button"
                                accessibilityLabel="Next month"
                            >
                                <View style={styles.arrowCircle}>
                                    <ChevronRightIcon color={colors.sageDeep} />
                                </View>
                            </PressableScale>
                        </View>

                        <View style={styles.grid}>
                            <MonthGrid
                                year={shown.year}
                                month={shown.month}
                                moods={moods}
                                onDayPress={(day) =>
                                    router.push({
                                        pathname: "/day/[id]",
                                        params: { id: latest[day].id },
                                    })
                                }
                            />
                        </View>

                        {/* Empty state from 10: the grid already shows every past
                    day as no entry, so one line is all it needs. */}
                        {isEmptyMonth && (
                            <Text style={styles.empty}>
                                No check-ins in {monthName} yet.
                            </Text>
                        )}

                        <View style={styles.legend}>
                            <Text style={styles.legendTitle}>
                                Coloured by your mood that day
                            </Text>
                            <View style={styles.legendRow}>
                                <View style={styles.swatches}>
                                    {moodScale.map((fill) => (
                                        <View
                                            key={fill}
                                            style={[
                                                styles.swatch,
                                                { backgroundColor: fill },
                                            ]}
                                        />
                                    ))}
                                </View>
                                <Text style={styles.legendLabel}>
                                    low → bright
                                </Text>
                            </View>
                            <View style={[styles.legendRow, styles.noEntryRow]}>
                                <View
                                    style={[
                                        styles.swatch,
                                        styles.noEntrySwatch,
                                    ]}
                                />
                                <Text style={styles.legendLabel}>
                                    no entry, that's okay
                                </Text>
                            </View>
                        </View>
                    </>
                )}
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
        flexGrow: 1,
        paddingHorizontal: 22,
        paddingTop: 8,
        paddingBottom: 20,
    },
    offline: {
        flex: 1,
    },
    title: {
        ...type.title1,
        color: colors.ink,
    },
    monthRow: {
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        gap: 2,
        marginTop: 14,
    },
    arrow: {
        width: 44,
        height: 44,
        alignItems: "center",
        justifyContent: "center",
    },
    arrowCircle: {
        width: 34,
        height: 34,
        borderRadius: 17,
        backgroundColor: colors.sageFill,
        alignItems: "center",
        justifyContent: "center",
    },
    monthLabel: {
        ...type.title3,
        color: colors.ink,
        minWidth: 132,
        textAlign: "center",
    },
    grid: {
        marginTop: 16,
    },
    empty: {
        ...type.footnote,
        color: colors.muted,
        marginTop: 16,
    },
    legend: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 16,
        paddingVertical: 14,
        paddingHorizontal: 16,
        marginTop: 20,
    },
    legendTitle: {
        ...type.footnote,
        fontWeight: "600",
        color: colors.muted,
        marginBottom: 10,
    },
    legendRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
    },
    noEntryRow: {
        gap: 8,
        marginTop: 10,
    },
    swatches: {
        flexDirection: "row",
        gap: 4,
    },
    swatch: {
        width: 20,
        height: 14,
        borderRadius: 4,
    },
    // Matches the grid's no-entry fill (decision 27 in 10)
    noEntrySwatch: {
        backgroundColor: colors.subtle,
    },
    legendLabel: {
        ...type.caption,
        fontWeight: "400",
        color: colors.muted,
    },
});
