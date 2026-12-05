import { ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { PressableScale } from "@/components/pressable-scale";
import {
    AssessmentIcon,
    BellIcon,
    ChevronRightIcon,
    MemoryIcon,
    PhoneIcon,
} from "@/components/icons";
import { formatClock, formatShortDate } from "@/lib/dates";
import { useDassHistory } from "@/lib/use-dass-history";
import { useProfile } from "@/contexts/session";
import { colors, type } from "@/theme";
import type { DassSummary, ReminderConfig } from "@/types/api";

// The preset is worked out from the days, never stored (08, reminder_config)
function presetName(days: number[]): string {
    const picked = days.join("");
    if (picked === "1111111") return "Daily";
    if (picked === "0111110") return "Weekdays";
    if (picked === "1000001") return "Weekends";
    return "Custom";
}

// "Daily · 9:00 am, 9:00 pm", or "Off"
function reminderSummary(config: ReminderConfig): string {
    if (!config.enabled || config.times.length === 0) {
        return "Off";
    }
    const times = config.times.map(formatClock).join(", ");
    return `${presetName(config.days)} · ${times}`;
}

// The empty state from 10 reads "Not taken yet". Until the history has
// loaded, the row reads as it does with no date.
function dassSummary(results: DassSummary[] | null): string {
    if (results === null) {
        return "Periodic self check";
    }
    if (results.length === 0) {
        return "Not taken yet";
    }
    const latest = new Date(results[0].created_at);
    return `Periodic self check · last done ${formatShortDate(latest)}`;
}

type RowProps = {
    icon: ReactNode;
    tileColor: string;
    title: string;
    sublabel: string;
    last?: boolean;
    onPress: () => void;
};

// One row of the grouped list. The whole row is the tap target.
function MenuRow({
    icon,
    tileColor,
    title,
    sublabel,
    last,
    onPress,
}: RowProps) {
    return (
        <PressableScale
            style={[styles.row, !last && styles.rowDivider]}
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={`${title}, ${sublabel}`}
        >
            <View style={[styles.tile, { backgroundColor: tileColor }]}>
                {icon}
            </View>
            <View style={styles.rowText}>
                <Text style={styles.rowTitle}>{title}</Text>
                <Text style={styles.rowSublabel}>{sublabel}</Text>
            </View>
            <ChevronRightIcon color={colors.faint} height={14} />
        </PressableScale>
    );
}

// Screen 21. The rows open their screens as each one is built (week 7).
export default function MoreScreen() {
    const profile = useProfile();
    const { results: dassResults } = useDassHistory();
    const details = [
        profile.university,
        profile.year_of_study && `Year ${profile.year_of_study}`,
    ]
        .filter(Boolean)
        .join(" · ");

    return (
        <SafeAreaView edges={["top"]} style={styles.screen}>
            <ScrollView contentContainerStyle={styles.content}>
                <Text style={styles.title}>More</Text>

                <PressableScale
                    style={styles.profileCard}
                    onPress={() => router.push("/profile")}
                    accessibilityRole="button"
                    accessibilityLabel={`Profile, ${profile.name}`}
                >
                    <View style={styles.avatar}>
                        <Text style={styles.avatarInitial}>
                            {profile.name.charAt(0)}
                        </Text>
                    </View>
                    <View style={styles.rowText}>
                        <Text style={styles.profileName}>{profile.name}</Text>
                        {details !== "" && (
                            <Text style={styles.profileDetails}>{details}</Text>
                        )}
                    </View>
                    <ChevronRightIcon color={colors.faint} />
                </PressableScale>

                <View style={styles.list}>
                    <MenuRow
                        icon={<BellIcon color={colors.sage} size={18} />}
                        tileColor={colors.sageFill}
                        title="Reminders"
                        sublabel={reminderSummary(profile.reminder_config)}
                        onPress={() => router.push("/reminders")}
                    />
                    <MenuRow
                        icon={<MemoryIcon color={colors.sage} size={18} />}
                        tileColor={colors.sageFill}
                        title="Memory management"
                        sublabel="What Meadow remembers"
                        onPress={() => router.push("/memory")}
                    />
                    {/* Opens the introduction, screen 22a */}
                    <MenuRow
                        icon={<AssessmentIcon color={colors.sage} size={18} />}
                        tileColor={colors.sageFill}
                        title="DASS-21 assessment"
                        sublabel={dassSummary(dassResults)}
                        onPress={() => router.push("/dass")}
                    />
                    {/* The only ochre tile: priority without alarm */}
                    <MenuRow
                        icon={<PhoneIcon color={colors.ochre} size={18} />}
                        tileColor={colors.ochreFill}
                        title="Crisis resources"
                        sublabel="Hotlines, always available"
                        last
                        onPress={() => router.push("/crisis-resources")}
                    />
                </View>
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
    title: {
        ...type.title1,
        color: colors.ink,
    },
    profileCard: {
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 20,
        paddingVertical: 16,
        paddingHorizontal: 18,
        marginTop: 18,
    },
    avatar: {
        width: 48,
        height: 48,
        borderRadius: 24,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors.sageFill,
    },
    // No font padding, so the letter sits in the middle of the circle
    avatarInitial: {
        ...type.headline,
        fontSize: 18,
        lineHeight: 22,
        includeFontPadding: false,
        color: colors.forest,
    },
    profileName: {
        ...type.headline,
        color: colors.ink,
    },
    profileDetails: {
        ...type.footnote,
        color: colors.muted,
    },
    list: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 20,
        marginTop: 16,
        overflow: "hidden",
    },
    row: {
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
        paddingVertical: 16,
        paddingHorizontal: 18,
    },
    rowDivider: {
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    tile: {
        width: 34,
        height: 34,
        borderRadius: 12,
        alignItems: "center",
        justifyContent: "center",
    },
    rowText: {
        flex: 1,
    },
    rowTitle: {
        ...type.callout,
        fontWeight: "600",
        color: colors.ink,
    },
    rowSublabel: {
        ...type.caption,
        fontWeight: "400",
        color: colors.muted,
    },
});
