import { Text, View } from "react-native";
import { HomeIcon } from "@/components/icons";
import { Link } from "expo-router";
import { TrendChart } from "@/components/trend-chart";

const moods = [3];
const sleeps = [1];
const anxieties = [2];
const socials = [5];

export default function HomeScreen() {
    return (
        <View>
            <Text>This is the Home Page</Text>
            <HomeIcon color="green" />
            <Link href="/login">Go to login</Link>
            <Link href="/register">Go to register</Link>
            <Link href="/onboarding/welcome">Go to welcome</Link>
            <Link href="/onboarding/reminders">Go to reminders</Link>
            <Link href="/check-in/response">Go to reponses</Link>
            <TrendChart
                moods={moods}
                sleeps={sleeps}
                anxieties={anxieties}
                socials={socials}
            />
        </View>
    );
}
