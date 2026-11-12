import { View, StyleSheet, Text, TextStyle } from "react-native";
import { moodScale, colors, type } from "@/theme";
import { PressableScale } from "@/components/pressable-scale";
import { MONTH_NAMES } from "@/lib/dates";

const WEEKDAY = ["M", "T", "W", "T", "F", "S", "S"];

function firstWeekday(year: number, month: number): number {
    const day = new Date(year, month, 1).getDay() + 6;
    return day % 7;
}

function daysInMonth(year: number, month: number): number {
    return new Date(year, month + 1, 0).getDate();
}

function buildCells(year: number, month: number): (number | null)[] {
    const cells: (number | null)[] = [];

    // build null cells
    for (let i = 0; i < firstWeekday(year, month); i++) {
        cells.push(null);
    }

    for (let i = 1; i <= daysInMonth(year, month); i++) {
        cells.push(i);
    }

    return cells;
}

function isFuture(year: number, month: number, day: number): boolean {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return new Date(year, month, day) > today;
}

function isToday(year: number, month: number, day: number): boolean {
    const now = new Date();
    return (
        year === now.getFullYear() &&
        month === now.getMonth() &&
        day === now.getDate()
    );
}

function tileColour(
    year: number,
    month: number,
    day: number | null,
    moods: Record<number, number>,
) {
    if (day === null) {
        return undefined;
    }
    const rating = moods[day];

    if (rating === undefined && !isFuture(year, month, day)) {
        return colors.subtle;
    }

    if (rating === undefined) {
        return "transparent";
    }

    return moodScale[rating - 1];
}

function numberStyle(
    year: number,
    month: number,
    day: number | null,
    moods: Record<number, number>,
): TextStyle | undefined {
    if (day === null) {
        return undefined;
    }
    const rating = moods[day];

    if (rating === undefined && !isFuture(year, month, day)) {
        return { color: colors.muted };
    }

    if (rating === undefined) {
        return { color: colors.faint };
    }
    if (rating === 1) {
        return { color: colors.tertiary };
    }
    if (rating === 5) {
        return { color: colors.surface, fontWeight: "700" };
    }
    return { color: colors.forest, fontWeight: "700" };
}

type Props = {
    year: number;
    month: number;
    moods: Record<number, number>;
    // Called with the day number when a day with an entry is tapped
    onDayPress?: (day: number) => void;
};

export function MonthGrid({ year, month, moods, onDayPress }: Props) {
    const cells = buildCells(year, month);

    // The empty cells before the 1st show the last days of the previous
    // month, faint and unfilled, as the design draws them.
    const leadingCells = firstWeekday(year, month);
    const previousMonthDays = daysInMonth(year, month - 1);

    return (
        <View>
            <View style={styles.header}>
                {WEEKDAY.map((weekday, index) => (
                    <View key={index} style={styles.headerCell}>
                        <Text style={styles.weekday}>{weekday}</Text>
                    </View>
                ))}
            </View>

            <View style={styles.grid}>
                {cells.map((day, index) => {
                    // Only a day with an entry opens anything
                    const tappable =
                        day !== null &&
                        moods[day] !== undefined &&
                        onDayPress !== undefined;

                    return (
                        <View
                            key={`${year}-${month}-${index}`}
                            style={styles.cell}
                        >
                            <PressableScale
                                style={styles.press}
                                disabled={!tappable}
                                onPress={() => {
                                    if (day !== null) onDayPress?.(day);
                                }}
                                accessibilityRole={
                                    tappable ? "button" : undefined
                                }
                                accessibilityLabel={
                                    tappable
                                        ? `${day} ${MONTH_NAMES[month]}, open check-in`
                                        : undefined
                                }
                            >
                                <View
                                    style={[
                                        styles.tile,
                                        {
                                            backgroundColor: tileColour(
                                                year,
                                                month,
                                                day,
                                                moods,
                                            ),
                                        },
                                        day !== null &&
                                            isToday(year, month, day) &&
                                            styles.today,
                                    ]}
                                >
                                    {day !== null && (
                                        <Text
                                            style={[
                                                styles.number,
                                                numberStyle(
                                                    year,
                                                    month,
                                                    day,
                                                    moods,
                                                ),
                                            ]}
                                        >
                                            {day}
                                        </Text>
                                    )}
                                    {day === null && (
                                        <Text
                                            style={[
                                                styles.number,
                                                styles.neighbour,
                                            ]}
                                        >
                                            {previousMonthDays -
                                                leadingCells +
                                                1 +
                                                index}
                                        </Text>
                                    )}
                                </View>
                            </PressableScale>
                        </View>
                    );
                })}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    grid: {
        flexDirection: "row",
        flexWrap: "wrap",
    },
    header: {
        flexDirection: "row",
        marginBottom: 4.5,
    },
    headerCell: {
        width: "14.2857%",
        alignItems: "center",
    },
    weekday: {
        ...type.caption,
        color: colors.muted,
    },
    number: {
        fontFamily: type.subhead.fontFamily,
        fontSize: 15,
    },
    neighbour: {
        color: colors.faint,
    },
    cell: {
        width: "14.2857%",
        aspectRatio: 1,
        padding: 3.5,
    },
    press: {
        flex: 1,
    },
    tile: {
        flex: 1,
        borderRadius: 12,
        alignItems: "center",
        justifyContent: "center",
    },
    today: {
        borderWidth: 2,
        borderColor: colors.forest,
    },
});
