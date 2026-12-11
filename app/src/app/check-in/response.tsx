import { ReactNode, useEffect } from "react";
import { BackHandler, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useCheckIn } from "@/contexts/check-in";
import { router } from "expo-router";
import { Display } from "@/types/api";
import { colors, type, screenBottomPadding } from "@/theme";
import * as icons from "@/components/icons";
import { CrisisView } from "@/components/crisis-view";
import { PressableScale } from "@/components/pressable-scale";
import { PrimaryButton } from "@/components/primary-button";

type Variant =
    | "standard"
    | "heightened"
    | "unavailable"
    | "busy"
    | "no_key"
    | "heightened_fallback"
    | "crisis"
    | "static_crisis";

function getVariant(display: Display): Variant {
    if (display.kind === "response") {
        return "standard";
    }
    if (display.kind === "response_gentle") {
        return "heightened";
    }
    if (
        display.kind === "classification_unavailable" ||
        display.kind === "generation_failed"
    ) {
        return "unavailable";
    }
    if (display.kind === "supportive_fallback") {
        return "heightened_fallback";
    }
    if (display.kind === "provider_busy") {
        return "busy";
    }
    if (display.kind === "crisis") {
        return display.body === null ? "static_crisis" : "crisis";
    }

    return "no_key";
}

type Look = {
    background: string;
    heading: string;
    Icon: (props: { color: string; size: number }) => ReactNode;
    tileFill: string;
    accent: string;
    cardBorder: string;
    // Fixed copy for screens with no AI response. Left out, the card shows it.
    message?: string[];
    panel?: {
        fill: string;
        inkColor: string;
        iconColor: string;
        text: string;
        bold?: string;
        after?: string;
    };
    hasSupportChip?: boolean;
    primaryLabel: string;
    primaryColor: string;
    // With this, the primary button does something else and this one goes home.
    hasBackToHome?: boolean;
};

const looks: Record<Exclude<Variant, "crisis" | "static_crisis">, Look> = {
    standard: {
        background: colors.sand,
        heading: "Thank you for checking in",
        Icon: icons.HeartIcon,
        tileFill: colors.sageFill,
        accent: colors.sage,
        cardBorder: colors.border,
        primaryLabel: "Back to home",
        primaryColor: colors.sage,
    },
    heightened: {
        background: colors.sandWarm,
        heading: "I'm really glad you wrote this down",
        Icon: icons.HeartIcon,
        tileFill: colors.ochreFill,
        accent: colors.ochre,
        cardBorder: colors.ochreBorder,
        hasSupportChip: true,
        primaryLabel: "Back to home",
        primaryColor: colors.ochre,
    },
    // REQ_F310 and REQ_F311: the entry is saved, and no reply is made up.
    unavailable: {
        background: colors.sand,
        heading: "Let's try that again in a moment",
        Icon: icons.CloudOffIcon,
        tileFill: colors.subtle,
        accent: colors.tertiary,
        cardBorder: colors.border,
        message: [
            "Your check-in is safely saved. Nothing is lost. I just couldn't finish writing a response back to you right now.",
            "This usually clears up on its own. You can try again whenever you're ready.",
        ],
        panel: {
            fill: colors.subtle,
            inkColor: colors.muted,
            iconColor: colors.tertiary,
            text: "The AI service is briefly unavailable. Your entry stays in your calendar either way.",
        },
        primaryLabel: "Try again",
        primaryColor: colors.sage,
        hasBackToHome: true,
    },
    // CP-79: the provider answered 503 (overloaded). Screen 12's parts, with
    // no Try again: retrying straight away would fail the same way and use up
    // a free key's requests. Day detail still offers "Generate AI response".
    busy: {
        background: colors.sand,
        heading: "The AI service is busy right now",
        Icon: icons.CloudOffIcon,
        tileFill: colors.subtle,
        accent: colors.tertiary,
        cardBorder: colors.border,
        message: [
            "Your check-in is safely saved. Nothing is lost. The AI service is overloaded at the moment, so I couldn't write a response back to you.",
            "There's no way to know when it will be free again. You can generate the response later from this day in your calendar.",
        ],
        panel: {
            fill: colors.subtle,
            inkColor: colors.muted,
            iconColor: colors.tertiary,
            text: "This happens most with free AI keys. Setting up billing with your AI provider gives your key higher limits.",
        },
        primaryLabel: "Back to home",
        primaryColor: colors.sage,
    },
    no_key: {
        background: colors.sand,
        heading: "One quick setup step",
        Icon: icons.KeyIcon,
        tileFill: colors.sageFill,
        accent: colors.sage,
        cardBorder: colors.border,
        message: [
            "Your check-in is saved. To write a personal AI response back to you, Meadow needs your own AI key, and there isn't one saved yet.",
            "Once it's added, AI responses will appear automatically after each check-in.",
        ],
        panel: {
            fill: colors.sageFill,
            inkColor: colors.forest,
            iconColor: colors.sage,
            text: "You can add a key anytime under ",
            bold: "More › Profile",
            after: ".",
        },
        primaryLabel: "Add a key in profile",
        primaryColor: colors.sage,
        hasBackToHome: true,
    },
    // REQ_F310: generation failed on the heightened path, so support comes first.
    heightened_fallback: {
        background: colors.sandWarm,
        heading: "Your check-in is safely with me",
        Icon: icons.BookmarkIcon,
        tileFill: colors.ochreFill,
        accent: colors.ochre,
        cardBorder: colors.ochreBorder,
        message: [
            "I've received everything you wrote, and it's saved. I couldn't put a written response together for you just now.",
            "That's alright. Taking the time to check in still matters. If today feels heavy, you don't have to sit with it alone.",
        ],
        hasSupportChip: true,
        primaryLabel: "See support resources",
        primaryColor: colors.ochre,
        hasBackToHome: true,
    },
};

export default function ResponseScreen() {
    const { response } = useCheckIn();

    function goHome() {
        router.dismissTo("/");
    }

    // Screen 12's "Try again": the whole pipeline again for this saved entry
    // (REQ_F312), with the breathing screen while it runs
    function tryAgain() {
        if (response === null) {
            return;
        }
        router.replace({
            pathname: "/check-in/processing",
            params: { retry: response.check_in_id },
        });
    }

    useEffect(() => {
        const subscription = BackHandler.addEventListener(
            "hardwareBackPress",
            () => {
                goHome();
                return true;
            },
        );

        return () => subscription.remove();
    }, []);

    if (response === null) {
        return null;
    }

    const display = response.display;
    const variant = getVariant(display);

    if (variant === "crisis" || variant === "static_crisis") {
        return (
            <CrisisView
                heading={
                    variant === "crisis"
                        ? "You don't have to carry this alone"
                        : "Support is always here"
                }
                message={
                    display.body ??
                    "If things feel like too much, please reach out. These lines are free, confidential, and open 24 hours."
                }
                hotlines={display.hotlines ?? []}
                onHome={goHome}
            />
        );
    }

    const look = looks[variant];
    const paragraphs = look.message ?? [display.body];

    return (
        <SafeAreaView
            style={[styles.screen, { backgroundColor: look.background }]}
        >
            <View style={styles.closeRow}>
                <PressableScale
                    accessibilityRole="button"
                    accessibilityLabel="Close"
                    style={styles.close}
                    onPress={goHome}
                >
                    <icons.CloseIcon color={colors.tertiary} size={23} />
                </PressableScale>
            </View>
            <ScrollView
                style={styles.scroll}
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
            >
                <View style={[styles.tile, { backgroundColor: look.tileFill }]}>
                    <look.Icon color={look.accent} size={26} />
                </View>
                <Text style={styles.heading}>{look.heading}</Text>
                <View style={[styles.card, { borderColor: look.cardBorder }]}>
                    {paragraphs.map((paragraph, index) => (
                        <Text
                            key={index}
                            style={[styles.body, index > 0 && styles.nextBody]}
                        >
                            {paragraph}
                        </Text>
                    ))}
                </View>
                {look.panel && (
                    <View
                        style={[
                            styles.panel,
                            { backgroundColor: look.panel.fill },
                        ]}
                    >
                        <View style={styles.panelIcon}>
                            <icons.InfoIcon
                                color={look.panel.iconColor}
                                size={20}
                            />
                        </View>
                        <Text
                            style={[
                                styles.panelText,
                                { color: look.panel.inkColor },
                            ]}
                        >
                            {look.panel.text}
                            {look.panel.bold && (
                                <Text style={styles.panelBold}>
                                    {look.panel.bold}
                                </Text>
                            )}
                            {look.panel.after}
                        </Text>
                    </View>
                )}
                {look.hasSupportChip && (
                    <PressableScale
                        style={styles.chip}
                        onPress={() => router.push("/crisis-resources")}
                        accessibilityRole="button"
                    >
                        <View style={styles.chipLeft}>
                            <icons.BellIcon color={colors.ochreInk} size={20} />
                            <View style={styles.chipText}>
                                <Text style={styles.chipTitle}>
                                    Support resources
                                </Text>
                                <Text style={styles.chipCaption}>
                                    Counselling & helplines, always here
                                </Text>
                            </View>
                        </View>
                        <icons.ChevronRightIcon color={colors.ochreInk} />
                    </PressableScale>
                )}
            </ScrollView>
            <View style={styles.actions}>
                <PrimaryButton
                    label={look.primaryLabel}
                    style={{ backgroundColor: look.primaryColor }}
                    onPress={
                        variant === "heightened_fallback"
                            ? () => router.push("/crisis-resources")
                            : variant === "no_key"
                              ? () => router.push("/profile")
                              : variant === "unavailable"
                                ? tryAgain
                                : goHome
                    }
                />
                {look.hasBackToHome && (
                    <PressableScale
                        style={styles.secondary}
                        onPress={goHome}
                        accessibilityRole="button"
                    >
                        <Text style={styles.secondaryLabel}>Back to home</Text>
                    </PressableScale>
                )}
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        paddingHorizontal: 22,
        paddingBottom: screenBottomPadding,
        paddingTop: 8,
    },
    scroll: {
        flex: 1,
    },
    content: {
        flexGrow: 1,
        justifyContent: "center",
    },
    heading: {
        ...type.title1,
        lineHeight: 34,
        color: colors.ink,
    },
    card: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderRadius: 20,
        padding: 20,
        marginTop: 18,
    },
    body: {
        ...type.reading,
        color: colors.ink,
    },
    nextBody: {
        marginTop: 12,
    },
    closeRow: {
        flexDirection: "row",
        justifyContent: "flex-end",
    },
    close: {
        width: 44,
        height: 44,
        alignItems: "center",
        justifyContent: "center",
        marginVertical: -10,
        marginRight: -10,
    },
    tile: {
        width: 52,
        height: 52,
        borderRadius: 16,
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 18,
    },
    panel: {
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 12,
        borderRadius: 16,
        paddingVertical: 15,
        paddingHorizontal: 18,
        marginTop: 14,
    },
    panelIcon: {
        marginTop: 1,
    },
    panelText: {
        ...type.callout,
        flex: 1,
    },
    panelBold: {
        fontWeight: "700",
        textDecorationLine: "underline",
    },
    chip: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        backgroundColor: colors.ochreFill,
        borderWidth: 1,
        borderColor: colors.ochreBorder,
        borderRadius: 16,
        paddingVertical: 14,
        paddingHorizontal: 16,
        marginTop: 14,
    },
    chipLeft: {
        flexDirection: "row",
        alignItems: "center",
        gap: 11,
        flexShrink: 1,
    },
    chipText: {
        flexShrink: 1,
    },
    chipTitle: {
        ...type.subhead,
        fontWeight: "700",
        color: colors.ochreInk,
    },
    chipCaption: {
        ...type.caption,
        fontWeight: "400",
        color: colors.ochreInk,
    },
    actions: {
        gap: 10,
        marginTop: 16,
    },
    secondary: {
        minHeight: 44,
        borderRadius: 16,
        padding: 14,
        alignItems: "center",
        justifyContent: "center",
    },
    secondaryLabel: {
        ...type.headline,
        fontSize: 16,
        fontWeight: "600",
        color: colors.muted,
    },
});
