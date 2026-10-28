import { Text, View } from "react-native";
import { HomeIcon } from "@/components/icons";

export default function HomeScreen() {
    return (
        <View>
            <Text>This is the Home Page</Text>
            <HomeIcon color="green" />
        </View>
    );
}
