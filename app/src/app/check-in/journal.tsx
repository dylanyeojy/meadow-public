import { useState } from "react";
import {
    Keyboard,
    KeyboardAvoidingView,
    ScrollView,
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
import {
    composeJournal,
    countSectionWords,
    countWords,
    useCheckIn,
} from "@/contexts/check-in";
import { colors, type, screenBottomPadding } from "@/theme";

// Screen 7, the journal entry (REQ_F203), with screen 8 as its bottom sheet
export default function JournalScreen() {
    const { draft, update } = useCheckIn();
    const [sheetOpen, setSheetOpen] = useState(false);

    // A template shows its headings as fixed text, each with its own box to
    // write in (CP-70). Free-form is one box.
    const template = TEMPLATES.find(
        (option) => option.value === draft.template_used,
    );
    const isFreeForm = draft.template_used === null;
    const pillLabel = isFreeForm ? "Use a template" : template?.name;

    // REQ_F204: under 10 words the counter shows the target and Done is
    // disabled. Only the user's own words count, never the headings (CP-68).
    const words = isFreeForm
        ? countWords(draft.journal_text)
        : countSectionWords(draft.sections);
    const enoughWords = words >= 10;

    // Swapping templates asks first only if the user has written something
    const hasOwnWriting = words > 0;

    // Typing in a box rebuilds the text that is sent, headings included
    function writeSection(index: number, text: string) {
        const sections = [...draft.sections];
        sections[index] = text;
        const journal = composeJournal(
            template?.intro ?? null,
            template?.headings ?? [],
            sections,
        );
        update({ sections, journal_text: journal });
    }

    // A new template starts with empty boxes; free-form with an empty page
    function chooseTemplate(value: string | null) {
        const chosen = TEMPLATES.find((option) => option.value === value);
        const headings = chosen?.headings ?? [];
        const sections = headings.map(() => "");
        const journal =
            value === null
                ? ""
                : composeJournal(chosen?.intro ?? null, headings, sections);
        update({ template_used: value, sections, journal_text: journal });
    }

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
                    {isFreeForm ? (
                        <TextInput
                            style={styles.input}
                            multiline
                            textAlignVertical="top"
                            placeholder="Start writing…"
                            placeholderTextColor={colors.tertiary}
                            value={draft.journal_text}
                            onChangeText={(text) =>
                                update({ journal_text: text })
                            }
                        />
                    ) : (
                        // The headings are plain text: tapping one does
                        // nothing, and nothing above the first can be typed.
                        // Each box grows as the user writes, pushing the
                        // headings below it down (CP-70).
                        <ScrollView
                            style={styles.sections}
                            keyboardShouldPersistTaps="handled"
                            showsVerticalScrollIndicator={false}
                        >
                            {template?.intro && (
                                <Text style={styles.heading}>
                                    {template.intro}
                                </Text>
                            )}
                            {template?.headings.map((heading, index) => (
                                <View
                                    key={heading}
                                    style={
                                        index > 0 || template.intro
                                            ? styles.sectionGap
                                            : undefined
                                    }
                                >
                                    <Text
                                        style={styles.heading}
                                        accessibilityRole="header"
                                    >
                                        {heading}
                                    </Text>
                                    <TextInput
                                        style={styles.sectionInput}
                                        multiline
                                        scrollEnabled={false}
                                        textAlignVertical="top"
                                        placeholder="Write here…"
                                        placeholderTextColor={colors.tertiary}
                                        value={draft.sections[index] ?? ""}
                                        onChangeText={(text) =>
                                            writeSection(index, text)
                                        }
                                        accessibilityLabel={heading}
                                    />
                                </View>
                            ))}
                        </ScrollView>
                    )}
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
                    chooseTemplate(value);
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
    sections: {
        flex: 1,
    },
    sectionGap: {
        marginTop: 14,
    },
    // The headings read like the journal's own text; they are the
    // template's words and cannot be changed (CP-70)
    heading: {
        ...type.reading,
        color: colors.ink,
    },
    // 44 tall at least, so an empty box is a tap target
    sectionInput: {
        ...type.reading,
        color: colors.ink,
        padding: 0,
        minHeight: 44,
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
