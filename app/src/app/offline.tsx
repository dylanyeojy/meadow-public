import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { OfflineMessage } from "@/components/offline-message";
import { useSession } from "@/contexts/session";
import { colors, screenBottomPadding } from "@/theme";

// Shown at launch when the user is signed in but the backend cannot be
// reached, so it is not yet known whether they finished onboarding. Try
// again reads the profile again (decision 29).
export default function OfflineScreen() {
    const { retry } = useSession();

    return (
        <SafeAreaView style={styles.screen}>
            <OfflineMessage onRetry={retry} />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: colors.sand,
        paddingHorizontal: 22,
        paddingBottom: screenBottomPadding,
    },
});
