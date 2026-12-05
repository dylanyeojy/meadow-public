import { useEffect, useState } from "react";
import {
    KeyboardAvoidingView,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated from "react-native-reanimated";
import { BackLink } from "@/components/back-link";
import { PressableScale } from "@/components/pressable-scale";
import { PencilIcon, PlusIcon, TrashIcon } from "@/components/icons";
import {
    fromConfig,
    ReminderSettings,
    Reminders,
    rowExit,
    rowSlide,
    toConfig,
} from "@/components/reminder-settings";
import { useProfile, useSession } from "@/contexts/session";
import {
    addQuote,
    editQuote,
    listQuotes,
    removeQuote,
    updateProfile,
} from "@/lib/api";
import { useBackToClose } from "@/lib/use-back-to-close";
import { CardRef, useCentreOnKeyboard } from "@/lib/use-centre-on-keyboard";
import { colors, type } from "@/theme";

type Quote = { id: string; text: string };

// The id a quote has while it is being added, before it is saved
const NEW_QUOTE = "new";

// One quote card. Editing is inline: the card takes an ochre border, the
// text becomes an input, and Cancel and Save appear beneath.
function QuoteCard({
    quote,
    editing,
    onEdit,
    onRemove,
    onSave,
    onCancel,
    cardRef,
    onCardLayout,
}: {
    quote: Quote;
    editing: boolean;
    onEdit: () => void;
    onRemove: () => void;
    onSave: (text: string) => void;
    onCancel: () => void;
    cardRef: CardRef;
    onCardLayout: () => void;
}) {
    const [draft, setDraft] = useState(quote.text);

    function cancel() {
        setDraft(quote.text);
        onCancel();
    }

    // The Android back button cancels the edit, like Cancel
    useBackToClose(editing, cancel);

    if (editing) {
        return (
            <View
                ref={cardRef}
                onLayout={onCardLayout}
                style={[styles.quoteCard, styles.quoteCardEditing]}
            >
                <TextInput
                    style={[styles.quoteText, styles.quoteInput]}
                    value={draft}
                    onChangeText={setDraft}
                    placeholder="A line that helps you"
                    placeholderTextColor={colors.tertiary}
                    multiline
                    autoFocus
                    accessibilityLabel="Quote"
                />
                <View style={styles.editActions}>
                    <PressableScale
                        style={[styles.editButton, styles.cancelButton]}
                        onPress={cancel}
                        accessibilityRole="button"
                    >
                        <Text style={styles.cancelLabel}>Cancel</Text>
                    </PressableScale>
                    <PressableScale
                        style={[styles.editButton, styles.saveButton]}
                        onPress={() => onSave(draft)}
                        accessibilityRole="button"
                    >
                        <Text style={styles.saveLabel}>Save</Text>
                    </PressableScale>
                </View>
            </View>
        );
    }

    return (
        <View style={[styles.quoteCard, styles.quoteRow]}>
            <Text style={[styles.quoteText, styles.quoteFlex]}>
                {quote.text}
            </Text>
            <PressableScale
                style={styles.iconTap}
                onPress={onEdit}
                accessibilityRole="button"
                accessibilityLabel={`Edit quote: ${quote.text}`}
            >
                <View style={[styles.iconCircle, styles.editCircle]}>
                    <PencilIcon color={colors.sageDeep} size={16} />
                </View>
            </PressableScale>
            <PressableScale
                style={styles.iconTap}
                onPress={onRemove}
                accessibilityRole="button"
                accessibilityLabel={`Remove quote: ${quote.text}`}
            >
                <View style={[styles.iconCircle, styles.deleteCircle]}>
                    <TrashIcon color={colors.clayInk} size={16} />
                </View>
            </PressableScale>
        </View>
    );
}

// Screen 23. Every change saves straight away, as on Profile: PATCH
// /profile for the reminders (REQ_F107), and the /quotes endpoints for the
// quotes (PR-10), the five starter quotes included (CP-71). No notification
// is sent (CP-60).
export default function RemindersScreen() {
    const { setProfile } = useSession();
    const profile = useProfile();
    const [reminders, setReminders] = useState(
        fromConfig(profile.reminder_config),
    );

    // Shown at once, then saved. If the save fails the change is undone, so
    // the screen never shows a setting that is not stored.
    function changeReminders(next: Reminders) {
        const before = reminders;
        setReminders(next);
        updateProfile({ reminder_config: toConfig(next) })
            .then(setProfile)
            .catch(() => setReminders(before));
    }
    const [quotes, setQuotes] = useState<Quote[]>([]);
    const [editingId, setEditingId] = useState<string | null>(null);
    const keyboard = useCentreOnKeyboard();

    // The user's quotes. If they cannot be loaded, the list stays empty and
    // Add still works.
    useEffect(() => {
        listQuotes()
            .then((saved) => {
                const list: Quote[] = [];
                for (const quote of saved) {
                    list.push({ id: quote.id, text: quote.quote_text });
                }
                setQuotes(list);
            })
            .catch(() => {});
    }, []);

    function startAdding() {
        if (editingId === NEW_QUOTE) return;
        setQuotes([
            ...quotes.filter((q) => q.id !== NEW_QUOTE),
            { id: NEW_QUOTE, text: "" },
        ]);
        setEditingId(NEW_QUOTE);
    }

    // Replace one quote in the list, found by its id
    function put(id: string, quote: Quote) {
        setQuotes((current) =>
            current.map((item) => (item.id === id ? quote : item)),
        );
    }

    // Shown at once, then saved. A new quote takes its real id once saved,
    // or goes away if the save fails; an edit goes back to what was saved.
    function save(id: string, text: string) {
        const trimmed = text.trim();
        if (trimmed === "") return;
        const before = quotes.find((quote) => quote.id === id);
        setEditingId(null);

        if (id === NEW_QUOTE) {
            // Its own id while saving, so another Add cannot replace it
            const pending = `pending-${Date.now()}`;
            put(NEW_QUOTE, { id: pending, text: trimmed });
            addQuote(trimmed)
                .then((saved) =>
                    put(pending, { id: saved.id, text: saved.quote_text }),
                )
                .catch(() =>
                    setQuotes((current) =>
                        current.filter((quote) => quote.id !== pending),
                    ),
                );
            return;
        }
        put(id, { id, text: trimmed });
        editQuote(id, trimmed).catch(() => {
            if (before) {
                put(id, before);
            }
        });
    }

    function cancel(id: string) {
        if (id === NEW_QUOTE) {
            setQuotes(quotes.filter((quote) => quote.id !== NEW_QUOTE));
        }
        setEditingId(null);
    }

    // Removed at once, then deleted; if that fails, it comes back in place
    function remove(id: string) {
        const before = quotes;
        setQuotes(quotes.filter((quote) => quote.id !== id));
        removeQuote(id).catch(() => setQuotes(before));
    }

    return (
        <SafeAreaView style={styles.screen}>
            <KeyboardAvoidingView style={styles.keyboard} behavior="padding">
                <ScrollView
                    ref={keyboard.scrollRef}
                    onScroll={keyboard.onScroll}
                    scrollEventThrottle={16}
                    contentContainerStyle={[
                        styles.content,
                        editingId !== null && {
                            paddingBottom: keyboard.roomBelow,
                        },
                    ]}
                    keyboardShouldPersistTaps="handled"
                >
                    <BackLink label="More" />
                    <Text style={styles.title}>Reminders</Text>

                    <View style={styles.settings}>
                        <ReminderSettings
                            value={reminders}
                            onChange={changeReminders}
                        />
                    </View>

                    <View style={styles.quotesHeader}>
                        <Text style={styles.quotesTitle}>
                            Motivational quotes
                        </Text>
                        <PressableScale
                            style={styles.addLink}
                            onPress={startAdding}
                            accessibilityRole="button"
                            accessibilityLabel="Add a quote"
                        >
                            <PlusIcon color={colors.sage} size={14} />
                            <Text style={styles.addLabel}>Add</Text>
                        </PressableScale>
                    </View>

                    <View style={styles.quoteList}>
                        {quotes.map((quote) => (
                            <Animated.View
                                key={quote.id}
                                exiting={rowExit}
                                layout={rowSlide}
                            >
                                <QuoteCard
                                    quote={quote}
                                    editing={editingId === quote.id}
                                    onEdit={() => setEditingId(quote.id)}
                                    onRemove={() => remove(quote.id)}
                                    onSave={(text) => save(quote.id, text)}
                                    onCancel={() => cancel(quote.id)}
                                    cardRef={keyboard.cardRef}
                                    onCardLayout={keyboard.onCardLayout}
                                />
                            </Animated.View>
                        ))}
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: colors.sand,
    },
    keyboard: {
        flex: 1,
    },
    content: {
        paddingHorizontal: 22,
        paddingTop: 4,
        paddingBottom: 24,
    },
    title: {
        ...type.title1,
        color: colors.ink,
        marginTop: 2,
    },
    settings: {
        marginTop: 18,
    },
    quotesHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginTop: 24,
        marginBottom: 10,
    },
    quotesTitle: {
        ...type.subhead,
        color: colors.muted,
    },
    // 44px tall for the tap target, pulled in so the spacing stays as drawn
    addLink: {
        minHeight: 44,
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        paddingLeft: 12,
        marginVertical: -12,
    },
    // No font padding, so the word sits level with the plus icon
    addLabel: {
        ...type.footnote,
        fontWeight: "700",
        color: colors.sage,
        includeFontPadding: false,
    },
    quoteList: {
        gap: 8,
    },
    quoteCard: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 16,
        paddingVertical: 14,
        paddingHorizontal: 16,
    },
    // Spaced like the reminder time rows above (decision 37)
    quoteRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingRight: 12,
    },
    quoteCardEditing: {
        borderWidth: 1.5,
        borderColor: colors.ochreBorder,
    },
    // Lora italic at 15, the one size 10 keeps for Reminders quotes
    quoteText: {
        fontFamily: "Lora",
        fontStyle: "italic",
        fontSize: 15,
        lineHeight: 22,
        color: colors.ink,
    },
    quoteFlex: {
        flex: 1,
    },
    quoteInput: {
        padding: 0,
        marginBottom: 18,
    },
    // Pulled in so a one-line quote card is 56 tall, like a time row
    iconTap: {
        width: 44,
        height: 44,
        marginVertical: -8,
        alignItems: "center",
        justifyContent: "center",
    },
    iconCircle: {
        width: 38,
        height: 38,
        borderRadius: 999,
        alignItems: "center",
        justifyContent: "center",
    },
    editCircle: {
        backgroundColor: colors.sageFill,
    },
    // A light tint with a darker icon, like the edit and restore buttons
    // (decision 46): the delete modal's clay pair
    deleteCircle: {
        backgroundColor: colors.clayFill,
    },
    editActions: {
        flexDirection: "row",
        justifyContent: "flex-end",
        gap: 8,
    },
    editButton: {
        minHeight: 44,
        justifyContent: "center",
        borderRadius: 12,
        paddingHorizontal: 15,
    },
    cancelButton: {
        backgroundColor: colors.sand,
        borderWidth: 1,
        borderColor: colors.border,
    },
    saveButton: {
        backgroundColor: colors.sage,
    },
    cancelLabel: {
        ...type.subhead,
        fontSize: 14,
        fontWeight: "700",
        color: colors.muted,
    },
    saveLabel: {
        ...type.subhead,
        fontSize: 14,
        fontWeight: "700",
        color: colors.surface,
    },
});
