import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Link, router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { KEY_PROMPT_DISMISSED, KeyPrompt } from "@/components/key-prompt";
import { TrendChart } from "@/components/trend-chart";
import { PressableScale } from "@/components/pressable-scale";
import { ChevronRightIcon, PlusIcon } from "@/components/icons";
import { formatDayTitle } from "@/lib/dates";
import { dailyEntries } from "@/lib/history";
import { useCheckInHistory } from "@/lib/use-check-in-history";
import { useProfile } from "@/contexts/session";
import { useQuotes } from "@/lib/use-quotes";
import type { Quote } from "@/types/api";
import { checkInPlusFill, colors, type } from "@/theme";

const LEGEND = [
    { label: "Mood", color: colors.sage },
    { label: "Sleep", color: colors.sleepBlue },
    { label: "Anxiety", color: colors.ochre },
    { label: "Social", color: colors.destructive },
];

function greeting(hour: number): string {
    if (hour < 12) {
        return "Good morning";
    }
    if (hour < 18) {
        return "Good afternoon";
    }
    return "Good evening";
}

// PR-9: one quote a day, picked by the date modulo the number of quotes, so
// it changes at midnight and is never stored or fetched
function quoteOfTheDay(date: Date, quotes: Quote[]): Quote {
    const dayNumber = Math.floor(
        Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) /
            86_400_000,
    );
    return quotes[dayNumber % quotes.length];
}

// Screen 17
export default function HomeScreen() {
    const now = new Date();
    const profile = useProfile();
    const { entries, failed } = useCheckInHistory();
    const quotes = useQuotes();
    const quote =
        quotes !== null && quotes.length > 0
            ? quoteOfTheDay(now, quotes)
            : null;
    const days = dailyEntries(entries ?? [], 14);

    return (
        <SafeAreaView edges={["top"]} style={styles.screen}>
            <ScrollView contentContainerStyle={styles.content}>
                {/* No avatar: the profile lives under More (Dylan, 12 November 2026) */}
                <Text style={styles.date}>{formatDayTitle(now)}</Text>
                <Text style={styles.title}>
                    {greeting(now.getHours())}, {profile.name.split(" ")[0]}
                </Text>

                {/* Shown once the quotes have loaded, and not at all if the
                    user removed every one. The text is shown as written, with
                    no quotation marks: a starter quote names its author after
                    a hyphen (CP-71) */}
                {quote && (
                    <View style={styles.quoteCard}>
                        <Text style={styles.quoteLabel}>Quote of the day</Text>
                        <Text style={styles.quote}>{quote.quote_text}</Text>
                    </View>
                )}

                <KeyPrompt hasKey={profile.has_api_key} />

                <PressableScale
                    style={styles.checkInCard}
                    onPress={() => router.push("/check-in")}
                    accessibilityRole="button"
                >
                    <View style={styles.checkInText}>
                        <Text style={styles.checkInTitle}>
                            Ready to check in?
                        </Text>
                        {/* A typical entry. NF003 times the 10-word minimum (CP-64) */}
                        <Text style={styles.checkInSubtitle}>
                            Five minutes, just for you.
                        </Text>
                    </View>
                    <View style={styles.plus}>
                        <PlusIcon color={colors.surface} size={22} />
                    </View>
                </PressableScale>

                <View style={styles.chartCard}>
                    <View style={styles.chartHeader}>
                        <Text style={styles.chartTitle}>
                            Your last two weeks
                        </Text>
                        <PressableScale
                            style={styles.statsLink}
                            onPress={() => router.navigate("/stats")}
                            accessibilityRole="link"
                        >
                            <Text style={styles.statsLabel}>Stats</Text>
                            <ChevronRightIcon color={colors.sage} height={10} />
                        </PressableScale>
                    </View>
                    {/* Raw ratings: 5 is best on all four, so every line rises as it improves */}
                    <TrendChart
                        moods={days.map((day) => day.mood)}
                        sleeps={days.map((day) => day.sleep_quality)}
                        anxieties={days.map((day) => day.anxiety)}
                        socials={days.map((day) => day.social_connectedness)}
                    />
                    <View style={styles.legend}>
                        {LEGEND.map((item) => (
                            <View key={item.label} style={styles.legendItem}>
                                <View
                                    style={[
                                        styles.legendLine,
                                        { backgroundColor: item.color },
                                    ]}
                                />
                                <Text style={styles.legendLabel}>
                                    {item.label}
                                </Text>
                            </View>
                        ))}
                    </View>
                    {/* With no check-ins the chart stays, empty, rather
                            than a placeholder (Dylan, 12 November 2026) */}
                    {/* Until the history arrives the chart stays empty and
                        no caption claims there is nothing yet. If it cannot
                        load, one line says so (decision 29); the rest of
                        Home still works. */}
                    {entries === null && failed && (
                        <Text style={styles.caption}>
                            Your trends can't load right now. Check your
                            connection.
                        </Text>
                    )}
                    {entries !== null && days.length === 0 && (
                        <Text style={styles.caption}>
                            Your trends start here. The lines appear once you
                            have two check-ins.
                        </Text>
                    )}
                    {entries !== null && days.length === 1 && (
                        <Text style={styles.caption}>
                            One day in. The lines appear once you have two.
                        </Text>
                    )}
                </View>

                {/* Development shortcuts to screens with no way in yet.
                    Login and onboarding are reached by signing out or
                    registering, since the sign-in gate guards them. */}
                {__DEV__ && (
                    <View style={styles.devLinks}>
                        <Link href="/dev-states">Loading and offline</Link>
                        <Link href="/check-in/processing?preview=1">
                            Processing
                        </Link>

                        {/* Brings back a closed key prompt; reopen Home to see it */}
                        <Text
                            onPress={() =>
                                AsyncStorage.removeItem(KEY_PROMPT_DISMISSED)
                            }
                        >
                            Reset key prompt
                        </Text>
                    </View>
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
        paddingHorizontal: 22,
        paddingTop: 8,
        paddingBottom: 20,
    },
    date: {
        ...type.subhead,
        fontWeight: "400",
        color: colors.muted,
    },
    title: {
        ...type.title1,
        color: colors.ink,
    },
    quoteCard: {
        backgroundColor: colors.sageFill,
        borderRadius: 20,
        paddingVertical: 18,
        paddingHorizontal: 20,
        marginTop: 20,
    },
    quoteLabel: {
        ...type.caption,
        fontWeight: "700",
        letterSpacing: 0.4,
        textTransform: "uppercase",
        color: colors.sageDeep,
    },
    quote: {
        ...type.reading,
        fontStyle: "italic",
        lineHeight: 26.35,
        color: colors.forest,
        marginTop: 8,
    },
    checkInCard: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: colors.sage,
        borderRadius: 20,
        padding: 20,
        marginTop: 14,
    },
    checkInText: {
        flex: 1,
    },
    checkInTitle: {
        ...type.title3,
        color: colors.surface,
    },
    checkInSubtitle: {
        ...type.subhead,
        fontWeight: "400",
        color: colors.sageFill,
        marginTop: 3,
    },
    plus: {
        width: 46,
        height: 46,
        borderRadius: 23,
        backgroundColor: checkInPlusFill,
        alignItems: "center",
        justifyContent: "center",
    },
    chartCard: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 20,
        padding: 18,
        marginTop: 14,
    },
    chartHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 4,
    },
    chartTitle: {
        ...type.headline,
        color: colors.ink,
    },
    // 44px tall for the tap target, pulled in so the card keeps its spacing
    statsLink: {
        minHeight: 44,
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        paddingLeft: 12,
        marginVertical: -6,
    },
    // A tight line box with no font padding, so the text's middle lines up
    // with the chevron's
    statsLabel: {
        ...type.footnote,
        fontWeight: "700",
        lineHeight: 16,
        includeFontPadding: false,
        color: colors.sage,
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
    // Nudged down 1px: the font's box centres on the capitals, but the eye
    // reads the middle of the lowercase letters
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
    caption: {
        ...type.footnote,
        color: colors.muted,
        marginTop: 10,
    },
    devLinks: {
        gap: 8,
        marginTop: 24,
    },
});
