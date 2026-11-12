import { MonthGrid } from "@/components/month-grid";
import { Text, View } from "react-native";

export default function CalendarScreen() {
    return (
        <MonthGrid
            year={2026}
            month={10}
            moods={{ 2: 3, 5: 4, 7: 5, 11: 1, 12: 2 }}
        />
    );
}
