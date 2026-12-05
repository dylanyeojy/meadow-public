import { ReactNode, useEffect, useState } from "react";
import {
    KeyboardAvoidingView,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { LayoutAnimationConfig } from "react-native-reanimated";
import { BackLink } from "@/components/back-link";
import { PressableScale } from "@/components/pressable-scale";
import { InfoCard, InfoEyebrow, InfoText } from "@/components/info-card";
import { LoadingCards } from "@/components/loading-blocks";
import { OfflineMessage } from "@/components/offline-message";
import { rowExit, rowSlide } from "@/components/reminder-settings";
import {
    ArchiveIcon,
    InfoIcon,
    PencilIcon,
    RestoreIcon,
    TrashIcon,
} from "@/components/icons";
import {
    archiveMemory,
    deleteMemory,
    editMemory,
    listMemories,
    restoreMemory,
} from "@/lib/api";
import { useBackToClose } from "@/lib/use-back-to-close";
import { CardRef, useCentreOnKeyboard } from "@/lib/use-centre-on-keyboard";
import type { Memory } from "@/types/api";
import { colors, inputFont, segmentShadow, type } from "@/theme";

type Tab = "active" | "historical";

// Which card is open, and how: editing an active fact, or confirming a
// restore or delete on a historical one. Only one card opens at a time.
type Open = { id: string; mode: "edit" | "restore" | "delete" } | null;

// Newest first, by when the fact was first written, so editing or restoring
// a fact never moves it in the list
function newestFirst(list: Memory[]) {
    return [...list].sort((a, b) => b.created_at.localeCompare(a.created_at));
}

// "4 active facts", "1 archived memory"
function countLine(tab: Tab, count: number) {
    if (tab === "active") {
        return `${count} active ${count === 1 ? "fact" : "facts"}`;
    }
    return `${count} archived ${count === 1 ? "memory" : "memories"}`;
}

// The filled circle buttons from the reminder time rows (decision 37)
function CircleButton({
    fill,
    label,
    onPress,
    children,
}: {
    fill: string;
    label: string;
    onPress: () => void;
    children: ReactNode;
}) {
    return (
        <PressableScale
            style={styles.iconTap}
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={label}
        >
            <View style={[styles.iconCircle, { backgroundColor: fill }]}>
                {children}
            </View>
        </PressableScale>
    );
}

// Cancel beside one coloured action, shared by the edit and confirm states
function CardActions({
    question,
    actionLabel,
    actionColor,
    onCancel,
    onAction,
}: {
    question?: string;
    actionLabel: string;
    actionColor: string;
    onCancel: () => void;
    onAction: () => void;
}) {
    return (
        <View style={styles.actionsRow}>
            {question !== undefined && (
                <Text style={styles.question}>{question}</Text>
            )}
            <View style={styles.actions}>
                <PressableScale
                    style={[styles.actionButton, styles.cancelButton]}
                    onPress={onCancel}
                    accessibilityRole="button"
                >
                    <Text style={styles.cancelLabel}>Cancel</Text>
                </PressableScale>
                <PressableScale
                    style={[
                        styles.actionButton,
                        { backgroundColor: actionColor },
                    ]}
                    onPress={onAction}
                    accessibilityRole="button"
                >
                    <Text style={styles.actionLabel}>{actionLabel}</Text>
                </PressableScale>
            </View>
        </View>
    );
}

// An active fact: edit in place, or archive straight away (decision 38)
function ActiveCard({
    memory,
    editing,
    onEdit,
    onArchive,
    onSave,
    onCancel,
    cardRef,
    onCardLayout,
}: {
    memory: Memory;
    editing: boolean;
    onEdit: () => void;
    onArchive: () => void;
    onSave: (text: string) => void;
    onCancel: () => void;
    cardRef: CardRef;
    onCardLayout: () => void;
}) {
    const [draft, setDraft] = useState(memory.fact_text);

    // Each edit starts from the saved text, even after a save that failed
    function edit() {
        setDraft(memory.fact_text);
        onEdit();
    }

    function cancel() {
        setDraft(memory.fact_text);
        onCancel();
    }

    // The Android back button cancels the edit, like Cancel
    useBackToClose(editing, cancel);

    if (editing) {
        return (
            <View
                ref={cardRef}
                onLayout={onCardLayout}
                style={[styles.card, styles.cardOpen]}
            >
                <TextInput
                    style={[styles.factText, styles.factInput]}
                    value={draft}
                    onChangeText={setDraft}
                    multiline
                    autoFocus
                    accessibilityLabel="Memory"
                />
                <CardActions
                    actionLabel="Save"
                    actionColor={colors.sage}
                    onCancel={cancel}
                    onAction={() => onSave(draft)}
                />
            </View>
        );
    }

    return (
        <View style={[styles.card, styles.cardRow]}>
            <Text style={[styles.factText, styles.factFlex]}>
                {memory.fact_text}
            </Text>
            <CircleButton
                fill={colors.sageFill}
                label={`Edit memory: ${memory.fact_text}`}
                onPress={edit}
            >
                <PencilIcon color={colors.sageDeep} size={16} />
            </CircleButton>
            <CircleButton
                fill={colors.subtle}
                label={`Archive memory: ${memory.fact_text}`}
                onPress={onArchive}
            >
                <ArchiveIcon color={colors.muted} size={16} />
            </CircleButton>
        </View>
    );
}

// A historical fact: restore or delete, each asking first in place
function HistoricalCard({
    memory,
    confirming,
    onRestore,
    onDelete,
    onConfirm,
    onCancel,
}: {
    memory: Memory;
    confirming: "restore" | "delete" | null;
    onRestore: () => void;
    onDelete: () => void;
    onConfirm: () => void;
    onCancel: () => void;
}) {
    // The Android back button closes the confirmation, like Cancel
    useBackToClose(confirming !== null, onCancel);

    if (confirming !== null) {
        const restoring = confirming === "restore";
        return (
            <View style={[styles.card, styles.cardOpen]}>
                <Text style={[styles.factText, styles.confirmText]}>
                    {memory.fact_text}
                </Text>
                <CardActions
                    question={
                        restoring
                            ? "Restore this memory?"
                            : "Delete this memory?"
                    }
                    actionLabel={restoring ? "Restore" : "Delete"}
                    actionColor={restoring ? colors.sage : colors.destructive}
                    onCancel={onCancel}
                    onAction={onConfirm}
                />
            </View>
        );
    }

    return (
        <View style={[styles.card, styles.cardRow]}>
            <Text style={[styles.factText, styles.factFlex]}>
                {memory.fact_text}
            </Text>
            <CircleButton
                fill={colors.sageFill}
                label={`Restore memory: ${memory.fact_text}`}
                onPress={onRestore}
            >
                <RestoreIcon color={colors.sageDeep} size={16} />
            </CircleButton>
            {/* The delete modal's clay pair: a light tint with a darker
                icon, like restore beside it (decision 46) */}
            <CircleButton
                fill={colors.clayFill}
                label={`Delete memory: ${memory.fact_text}`}
                onPress={onDelete}
            >
                <TrashIcon color={colors.clayInk} size={16} />
            </CircleButton>
        </View>
    );
}

// Screen 26. Every change saves straight away: PATCH /memories/{id} for an
// edit, POST .../archive and .../restore, and DELETE. Identity fields never
// appear here (REQ_F504).
export default function MemoryScreen() {
    // null until the first load succeeds: the loading state, or the offline
    // state if `failed`
    const [memories, setMemories] = useState<Memory[] | null>(null);
    const [failed, setFailed] = useState(false);
    const [tab, setTab] = useState<Tab>("active");
    const [open, setOpen] = useState<Open>(null);
    const [showInfo, setShowInfo] = useState(false);
    const keyboard = useCentreOnKeyboard();
    const editing = open?.mode === "edit";

    // REQ_F501: both tabs come from one request
    async function load() {
        setFailed(false);
        try {
            setMemories(await listMemories());
        } catch {
            setFailed(true);
        }
    }

    useEffect(() => {
        load();
    }, []);

    const all = memories ?? [];
    const active = newestFirst(all.filter((m) => m.status === "active"));
    const historical = newestFirst(
        all.filter((m) => m.status === "historical"),
    );
    const sections = [
        {
            title: "Durable",
            list: active.filter((m) => m.category === "durable"),
        },
        {
            title: "Temporary",
            list: active.filter((m) => m.category === "temporary"),
        },
    ];

    // Put one fact into the list as given, such as the saved copy the
    // backend sends back
    function put(memory: Memory) {
        setMemories(
            (current) =>
                current &&
                current.map((m) => (m.id === memory.id ? memory : m)),
        );
    }

    // Close the card, unless another one was opened in the meantime
    function close(id: string) {
        setOpen((current) => (current?.id === id ? null : current));
    }

    // Edit and archive show at once, then save, as on Profile and
    // Reminders. The saved copy replaces the shown one; if the save fails,
    // the fact goes back to how it was, since form errors are not designed.
    function saveNow(
        before: Memory,
        shown: Partial<Memory>,
        send: () => Promise<Memory>,
    ) {
        put({ ...before, ...shown });
        setOpen(null);
        send()
            .then(put)
            .catch(() => put(before));
    }

    function switchTab(next: Tab) {
        setTab(next);
        setOpen(null);
    }

    // REQ_F502. Left empty, the fact keeps its saved text, and unchanged
    // text sends nothing.
    function save(memory: Memory, text: string) {
        const trimmed = text.trim();
        if (trimmed === "") return;
        if (trimmed === memory.fact_text) {
            setOpen(null);
            return;
        }
        saveNow(memory, { fact_text: trimmed }, () =>
            editMemory(memory.id, { fact_text: trimmed }),
        );
    }

    // CP-53: no confirmation, since a restore undoes it
    function archive(memory: Memory) {
        saveNow(memory, { status: "historical" }, () =>
            archiveMemory(memory.id),
        );
    }

    // Restore and delete come after a confirmation, so they wait for the
    // backend. If either fails, the confirmation stays open to try again or
    // cancel, and nothing pretends it worked, as on day detail's delete.

    // REQ_F505
    async function restore(memory: Memory) {
        try {
            put(await restoreMemory(memory.id));
            close(memory.id);
        } catch {}
    }

    // REQ_F503: reached only through the confirmation
    async function remove(memory: Memory) {
        try {
            await deleteMemory(memory.id);
            setMemories(
                (current) =>
                    current && current.filter((m) => m.id !== memory.id),
            );
            close(memory.id);
        } catch {}
    }

    function row(memory: Memory, card: ReactNode) {
        return (
            <Animated.View key={memory.id} exiting={rowExit} layout={rowSlide}>
                {card}
            </Animated.View>
        );
    }

    const count = tab === "active" ? active.length : historical.length;

    return (
        <SafeAreaView style={styles.screen}>
            <KeyboardAvoidingView style={styles.keyboard} behavior="padding">
                <ScrollView
                    ref={keyboard.scrollRef}
                    onScroll={keyboard.onScroll}
                    scrollEventThrottle={16}
                    contentContainerStyle={[
                        styles.content,
                        editing && { paddingBottom: keyboard.roomBelow },
                    ]}
                    keyboardShouldPersistTaps="handled"
                >
                    <View style={styles.header}>
                        <BackLink label="More" />
                        <PressableScale
                            style={styles.infoButton}
                            onPress={() => setShowInfo(true)}
                            accessibilityRole="button"
                            accessibilityLabel="About memories"
                        >
                            <InfoIcon color={colors.tertiary} size={22} />
                        </PressableScale>
                    </View>
                    <Text style={styles.title}>What Meadow remembers</Text>
                    <Text style={styles.subtitle}>
                        These help AI responses feel personal. You're in
                        control. Edit or remove anything.
                    </Text>

                    {/* Loading and offline from decision 29: the title stays */}
                    {memories === null && !failed && (
                        <View style={styles.loading}>
                            <LoadingCards count={3} />
                        </View>
                    )}
                    {memories === null && failed && (
                        <View style={styles.offline}>
                            <OfflineMessage onRetry={load} />
                        </View>
                    )}

                    {memories !== null && (
                        <>
                            <View style={styles.segments}>
                                {(["active", "historical"] as const).map((option) => {
                                    const selected = option === tab;
                                    return (
                                        <PressableScale
                                            key={option}
                                            style={[
                                                styles.segment,
                                                selected && styles.segmentOn,
                                            ]}
                                            onPress={() => switchTab(option)}
                                            accessibilityRole="tab"
                                            accessibilityState={{ selected }}
                                        >
                                            <Text
                                                style={[
                                                    styles.segmentLabel,
                                                    selected && styles.segmentLabelOn,
                                                ]}
                                            >
                                                {option === "active"
                                                    ? "Active"
                                                    : "Historical"}
                                            </Text>
                                        </PressableScale>
                                    );
                                })}
                            </View>

                            <Text style={styles.count}>{countLine(tab, count)}</Text>

                            {/* Switching tabs swaps the list without the removal fade */}
                            <LayoutAnimationConfig key={tab} skipEntering skipExiting>
                                {tab === "active" &&
                                    (active.length === 0 ? (
                                        <View style={styles.emptyCard}>
                                            <Text style={styles.emptyTitle}>
                                                Nothing remembered yet
                                            </Text>
                                            <Text style={styles.emptyBody}>
                                                As you check in, Meadow notes small
                                                things that help future AI responses.
                                                They show up here, and you can edit or
                                                remove any of them.
                                            </Text>
                                        </View>
                                    ) : (
                                        sections
                                            .filter(
                                                (section) => section.list.length > 0,
                                            )
                                            .map((section) => (
                                                <View key={section.title}>
                                                    <Text style={styles.sectionLabel}>
                                                        {section.title}
                                                    </Text>
                                                    <View style={styles.list}>
                                                        {section.list.map((memory) =>
                                                            row(
                                                                memory,
                                                                <ActiveCard
                                                                    memory={memory}
                                                                    editing={
                                                                        open?.id ===
                                                                        memory.id
                                                                    }
                                                                    onEdit={() =>
                                                                        setOpen({
                                                                            id: memory.id,
                                                                            mode: "edit",
                                                                        })
                                                                    }
                                                                    onArchive={() =>
                                                                        archive(memory)
                                                                    }
                                                                    onSave={(text) =>
                                                                        save(
                                                                            memory,
                                                                            text,
                                                                        )
                                                                    }
                                                                    onCancel={() =>
                                                                        setOpen(null)
                                                                    }
                                                                    cardRef={
                                                                        keyboard.cardRef
                                                                    }
                                                                    onCardLayout={
                                                                        keyboard.onCardLayout
                                                                    }
                                                                />,
                                                            ),
                                                        )}
                                                    </View>
                                                </View>
                                            ))
                                    ))}

                                {tab === "historical" &&
                                    (historical.length === 0 ? (
                                        <View style={styles.emptyCard}>
                                            <Text style={styles.emptyTitle}>
                                                No archived memories yet.
                                            </Text>
                                        </View>
                                    ) : (
                                        <View style={styles.list}>
                                            {historical.map((memory) =>
                                                row(
                                                    memory,
                                                    <HistoricalCard
                                                        memory={memory}
                                                        confirming={
                                                            open?.id === memory.id &&
                                                            open.mode !== "edit"
                                                                ? open.mode
                                                                : null
                                                        }
                                                        onRestore={() =>
                                                            setOpen({
                                                                id: memory.id,
                                                                mode: "restore",
                                                            })
                                                        }
                                                        onDelete={() =>
                                                            setOpen({
                                                                id: memory.id,
                                                                mode: "delete",
                                                            })
                                                        }
                                                        onConfirm={() =>
                                                            open?.mode === "restore"
                                                                ? restore(memory)
                                                                : remove(memory)
                                                        }
                                                        onCancel={() => setOpen(null)}
                                                    />,
                                                ),
                                            )}
                                        </View>
                                    ))}
                            </LayoutAnimationConfig>
                        </>
                    )}
                </ScrollView>
            </KeyboardAvoidingView>

            {/* One card holds every part of the topic (10, info sheet) */}
            <InfoCard
                visible={showInfo}
                title="About memories"
                onClose={() => setShowInfo(false)}
            >
                {/* Decision 16: where the notes go, in plain words */}
                <InfoText>
                    Meadow keeps short notes from your check-ins so AI responses
                    can be more personal. They are sent to the AI service with
                    each entry when a response is written, and are never shared
                    with anyone else.
                </InfoText>
                <InfoEyebrow>Active</InfoEyebrow>
                <InfoText>
                    These are used in AI responses. Durable notes stay until you
                    change them, and temporary notes are archived once they
                    pass. Editing or archiving one takes effect from your next
                    check-in.
                </InfoText>
                <InfoEyebrow>Historical</InfoEyebrow>
                <InfoText>
                    Notes that have passed, or that you archived. They sit out
                    of the way and are not used in AI responses. Restoring one
                    makes it active again, and deleting one removes it for good.
                </InfoText>
            </InfoCard>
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
    // flexGrow lets the offline state fill the screen below the title
    content: {
        flexGrow: 1,
        paddingHorizontal: 22,
        paddingTop: 4,
        paddingBottom: 24,
    },
    loading: {
        marginTop: 18,
    },
    offline: {
        flex: 1,
    },
    header: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },
    infoButton: {
        width: 44,
        height: 44,
        alignItems: "center",
        justifyContent: "center",
        marginRight: -11,
    },
    title: {
        ...type.title1,
        color: colors.ink,
        marginTop: 2,
    },
    subtitle: {
        ...type.subhead,
        fontWeight: "400",
        lineHeight: 22,
        color: colors.muted,
        marginTop: 4,
    },
    // The segmented control from 10: subtle track, raised surface segment
    segments: {
        flexDirection: "row",
        gap: 4,
        backgroundColor: colors.subtle,
        borderRadius: 16,
        padding: 4,
        marginTop: 18,
    },
    segment: {
        flex: 1,
        minHeight: 44,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 12,
    },
    segmentOn: {
        backgroundColor: colors.surface,
        boxShadow: segmentShadow,
    },
    segmentLabel: {
        ...type.subhead,
        color: colors.muted,
        includeFontPadding: false,
    },
    segmentLabelOn: {
        fontWeight: "700",
        color: colors.forest,
    },
    count: {
        ...type.caption,
        fontWeight: "400",
        color: colors.tertiary,
        marginTop: 16,
        marginHorizontal: 2,
    },
    // Matches "How often" and "Reminder time" on screen 23
    sectionLabel: {
        ...type.subhead,
        color: colors.muted,
        marginTop: 16,
        marginBottom: 10,
    },
    list: {
        gap: 8,
    },
    card: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 16,
        paddingVertical: 14,
        paddingHorizontal: 16,
    },
    // Spaced like the reminder time rows (decision 37)
    cardRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingRight: 12,
    },
    cardOpen: {
        borderWidth: 1.5,
        borderColor: colors.ochreBorder,
    },
    // The whole fact, never cut off (decision 38)
    factText: {
        fontFamily: inputFont,
        fontSize: 15,
        lineHeight: 21,
        color: colors.ink,
    },
    factFlex: {
        flex: 1,
    },
    factInput: {
        padding: 0,
        marginBottom: 18,
    },
    confirmText: {
        marginBottom: 12,
    },
    // Pulled in so a one-line card is 56 tall, like a time row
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
    actionsRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },
    question: {
        ...type.footnote,
        flex: 1,
        fontWeight: "600",
        color: colors.ochreInk,
    },
    actions: {
        flex: 1,
        flexDirection: "row",
        justifyContent: "flex-end",
        gap: 8,
    },
    actionButton: {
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
    cancelLabel: {
        ...type.subhead,
        fontSize: 14,
        fontWeight: "700",
        color: colors.muted,
    },
    actionLabel: {
        ...type.subhead,
        fontSize: 14,
        fontWeight: "700",
        color: colors.surface,
    },
    emptyCard: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 20,
        padding: 18,
        marginTop: 10,
    },
    emptyTitle: {
        ...type.headline,
        color: colors.ink,
    },
    emptyBody: {
        ...type.subhead,
        fontWeight: "400",
        lineHeight: 22,
        color: colors.muted,
        marginTop: 6,
    },
});
