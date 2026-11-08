import { useState } from "react";
import {
    Keyboard,
    KeyboardAvoidingView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { ListIcon } from "@/components/icons";
import { PressableScale } from "@/components/pressable-scale";
import { PrimaryButton } from "@/components/primary-button";
import { TEMPLATES, TemplateSheet } from "@/components/template-sheet";
import { countWords, useCheckIn } from "@/contexts/check-in";
import { colors, type, screenBottomPadding } from "@/theme";

// Screen 7, the journal entry (REQ_F203), with screen 8 as its bottom sheet
export default function JournalScreen() {
    const { draft, update } = useCheckIn();
    const [sheetOpen, setSheetOpen] = useState(false);

    // REQ_F204: under 10 words the counter shows the target and Done is disabled.
    const words = countWords(draft.journal_text);
    const enoughWords = words >= 10;

    // A template writes its headings into the journal as real text (CP-51).
    const template = TEMPLATES.find(
        (option) => option.value === draft.template_used,
    );
    const isFreeForm = draft.template_used === null;
    const hint = isFreeForm ? "Start writing…" : template?.description;
    const pillLabel = isFreeForm ? "Use a template" : template?.name;

    // Untouched headings are not the user's own writing, so swapping them is safe.
    const written = draft.journal_text.trim();
    const hasOwnWriting =
        written !== "" && written !== template?.scaffold.trim();

    return (
        <SafeAreaView style={styles.screen}>
            <KeyboardAvoidingView
                style={styles.keyboard}
                behavior="padding"
                keyboardVerticalOffset={12}
            >
                <View style={styles.header}>
                    <PressableScale
                        style={styles.back}
                        onPress={() => router.back()}
                        accessibilityRole="button"
                    >
                        <Text style={styles.backLabel}>Back</Text>
                    </PressableScale>
                    <Text style={styles.step}>Step 2 of 2</Text>
                </View>
                <Text style={styles.title}>What's on your mind?</Text>
                <Text style={styles.subtitle}>
                    Write freely. This is just for you.
                </Text>
                <View style={styles.card}>
                    <TextInput
                        style={styles.input}
                        multiline
                        textAlignVertical="top"
                        placeholder={hint}
                        placeholderTextColor={colors.tertiary}
                        value={draft.journal_text}
                        onChangeText={(text) => update({ journal_text: text })}
                    />
                    <View style={styles.footer}>
                        <Text
                            style={[
                                styles.counter,
                                enoughWords && styles.counterEnough,
                            ]}
                        >
                            {enoughWords
                                ? `${words} words`
                                : `${words} / 10 words`}
                        </Text>
                        <PressableScale
                            style={styles.pillTap}
                            onPress={() => {
                                Keyboard.dismiss();
                                setSheetOpen(true);
                            }}
                            accessibilityRole="button"
                        >
                            <View style={styles.pill}>
                                <ListIcon color={colors.forest} size={14} />
                                <Text style={styles.pillLabel}>
                                    {pillLabel}
                                </Text>
                            </View>
                        </PressableScale>
                    </View>
                </View>
                <PrimaryButton
                    label="Done"
                    onPress={() => {
                        router.replace("/check-in/processing");
                    }}
                    style={{ marginTop: 16 }}
                    disabled={!enoughWords}
                />
            </KeyboardAvoidingView>
            <TemplateSheet
                visible={sheetOpen}
                selected={draft.template_used}
                hasOwnWriting={hasOwnWriting}
                onChoose={(value) => {
                    const chosen = TEMPLATES.find(
                        (option) => option.value === value,
                    );
                    update({
                        template_used: value,
                        journal_text: chosen?.scaffold ?? "",
                    });
                    setSheetOpen(false);
                }}
                onClose={() => setSheetOpen(false)}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: colors.sand,
        paddingHorizontal: 22,
        paddingTop: 8,
        paddingBottom: screenBottomPadding,
    },
    keyboard: {
        flex: 1,
    },
    header: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },
    // A 44px tap area around the label, without making the row taller.
    back: {
        minHeight: 44,
        justifyContent: "center",
        paddingRight: 12,
        marginVertical: -12,
    },
    backLabel: {
        ...type.headline,
        fontSize: 16,
        color: colors.sage,
    },
    step: {
        ...type.subhead,
        color: colors.muted,
    },
    title: {
        ...type.title1,
        color: colors.ink,
        marginTop: 14,
    },
    subtitle: {
        ...type.subhead,
        fontWeight: "400",
        color: colors.muted,
        marginTop: 4,
    },
    // The bottom padding and the footer's top padding are each 6 less than
    // drawn, so the pill can have a 44px tap area and still look the same.
    card: {
        flex: 1,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 20,
        paddingTop: 18,
        paddingHorizontal: 18,
        paddingBottom: 12,
        marginTop: 16,
    },
    input: {
        ...type.reading,
        flex: 1,
        color: colors.ink,
        padding: 0,
    },
    footer: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 12,
        marginTop: 14,
        paddingTop: 8,
        borderTopWidth: 1,
        borderTopColor: colors.border,
    },
    counter: {
        ...type.footnote,
        fontWeight: "600",
        color: colors.muted,
        flexShrink: 1,
    },
    counterEnough: {
        color: colors.sageDeep,
    },
    pillTap: {
        minHeight: 44,
        justifyContent: "center",
    },
    pill: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        backgroundColor: colors.sageFill,
        borderRadius: 999,
        minHeight: 32,
        paddingVertical: 7,
        paddingHorizontal: 14,
    },
    pillLabel: {
        ...type.footnote,
        fontWeight: "700",
        color: colors.forest,
        includeFontPadding: false,
    },
});
