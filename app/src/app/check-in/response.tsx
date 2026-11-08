import { useEffect } from "react";
import { Text, BackHandler } from "react-native";
import { useCheckIn } from "@/contexts/check-in";
import { router } from "expo-router";

export default function ResponseScreen() {
    const { response } = useCheckIn();

    useEffect(() => {
        const subscription = BackHandler.addEventListener(
            "hardwareBackPress",
            () => {
                router.dismissTo("/");
                return true;
            },
        );

        return () => subscription.remove();
    }, []);

    return <Text>{response?.display.body}</Text>;
}
