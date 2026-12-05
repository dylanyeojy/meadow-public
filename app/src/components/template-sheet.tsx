import { useEffect, useRef, useState } from "react";
import {
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import {
    GestureDetector,
    GestureHandlerRootView,
    usePanGesture,
} from "react-native-gesture-handler";
import Animated, {
    Easing,
    ReduceMotion,
    useAnimatedStyle,
    useReducedMotion,
    useSharedValue,
    withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ConfirmCard } from "@/components/confirm-card";
import { ListIcon } from "@/components/icons";
import { PressableScale } from "@/components/pressable-scale";
import { PrimaryButton } from "@/components/primary-button";
import { colors, type } from "@/theme";

export type Template = {
    value: string | null; // what check_ins.template_used stores
    name: string;
    description: string;
    // A line above the first heading, with no box of its own
    intro: string | null;
    // Fixed headings, each with its own box to write in (CP-70)
    headings: string[];
};

// The optional writing templates, free-form being the default (REQ_F205)
export const TEMPLATES: Template[] = [
    {
        value: null,
        name: "Blank free-form",
        description: "Just start writing. No prompt.",
        intro: null,
        headings: [],
    },
    {
        value: "gratitude",
        name: "Gratitude",
        description: "Three things, big or small, you're thankful for.",
        intro: "Today I'm grateful for",
        headings: [
            "Something small:",
            "Someone in my life:",
            "Something about me:",
        ],
    },
    {
        value: "self_reflection",
        name: "Self-reflection",
        description: "What went well today, and what was hard?",
        intro: null,
        headings: [
            "What went well today:",
            "What was hard:",
            "What might help tomorrow:",
        ],
    },
    {
        value: "brain_dump",
        name: "Brain dump",
        description: "Empty everything on your mind, unfiltered.",
        intro: null,
        headings: ["Everything on my mind right now:"],
    },
];

const SCRIM_OPACITY = 0.32;
const FLICK_SPEED = 1000; // how fast a downward flick must be to close the sheet

// ReduceMotion.Never because this screen keeps its fade under reduced motion
// and drops only the movement, in the styles below.
const timing = {
    duration: 300,
    easing: Easing.bezier(0.32, 0.72, 0, 1),
    reduceMotion: ReduceMotion.Never,
};

type Props = {
    visible: boolean;
    selected: string | null;
    hasOwnWriting: boolean;
    onChoose: (value: string | null) => void;
    onClose: () => void;
};

export function TemplateSheet({
    visible,
    selected,
    hasOwnWriting,
    onChoose,
    onClose,
}: Props) {
    const insets = useSafeAreaInsets();
    const reduceMotion = useReducedMotion();
    const progress = useSharedValue(0);
    const dragY = useSharedValue(0); // how far the finger has pulled the sheet down
    const sheetHeight = useRef(0);
    const [mounted, setMounted] = useState(false);
    // A tap only highlights a card. "Use this prompt" is what applies it.
    const [pending, setPending] = useState(selected);
    const [confirming, setConfirming] = useState(false);

    function handleUsePrompt() {
        if (pending === selected) {
            onClose();
        } else if (hasOwnWriting) {
            setConfirming(true);
        } else {
            onChoose(pending);
        }
    }

    useEffect(() => {
        if (visible) {
            setPending(selected);
            setMounted(true);
            dragY.value = 0;
            progress.value = withTiming(1, timing);
            return;
        }

        // Stay on screen until the sheet has finished sliding away.
        progress.value = withTiming(0, timing);
        const timer = setTimeout(() => setMounted(false), timing.duration);
        return () => clearTimeout(timer);
    }, [visible, selected, progress, dragY]);

    // Dragging is off under reduced motion, since that setting drops movement.
    const dragToClose = usePanGesture({
        enabled: !reduceMotion,
        runOnJS: true,
        activeOffsetY: [-8, 8],
        onUpdate: (event) => {
            dragY.value = Math.max(0, event.translationY);
        },
        onDeactivate: (event) => {
            const farEnough = event.translationY > sheetHeight.current / 3;
            const flicked = event.velocityY > FLICK_SPEED;

            if (farEnough || flicked) {
                onClose();
            } else {
                dragY.value = withTiming(0, timing);
            }
        },
    });

    const scrimStyle = useAnimatedStyle(() => ({
        opacity: progress.value * SCRIM_OPACITY,
    }));

    const sheetStyle = useAnimatedStyle(() =>
        reduceMotion
            ? { opacity: progress.value }
            : {
                  transform: [
                      { translateY: `${(1 - progress.value) * 100}%` },
                      { translateY: dragY.value },
                  ],
              },
    );

    return (
        <Modal
            visible={mounted}
            transparent
            animationType="none"
            statusBarTranslucent
            navigationBarTranslucent
            onRequestClose={() =>
                confirming ? setConfirming(false) : onClose()
            }
        >
            <GestureHandlerRootView style={styles.container}>
                <Animated.View
                    style={[StyleSheet.absoluteFill, styles.scrim, scrimStyle]}
                >
                    <Pressable
                        style={styles.scrimTap}
                        onPress={onClose}
                        accessibilityRole="button"
                        accessibilityLabel="Close"
                    />
                </Animated.View>
                <Animated.View
                    onLayout={(event) => {
                        sheetHeight.current = event.nativeEvent.layout.height;
                    }}
                    style={[
                        styles.sheet,
                        { paddingBottom: Math.max(insets.bottom + 12, 34) },
                        sheetStyle,
                    ]}
                >
                    {/* The top of the sheet is the drag handle, so dragging
                        never competes with the cards or the list scrolling. */}
                    <GestureDetector gesture={dragToClose}>
                        <View style={styles.dragArea} collapsable={false}>
                            <View style={styles.grabber} />
                            <Text style={styles.title}>Choose a prompt</Text>
                            <Text style={styles.subtitle}>
                                Or keep it free-form, which is the default.
                            </Text>
                        </View>
                    </GestureDetector>
                    <ScrollView
                        style={styles.list}
                        contentContainerStyle={styles.listContent}
                        showsVerticalScrollIndicator={false}
                    >
                        {TEMPLATES.map((template) => {
                            const isSelected = pending === template.value;

                            return (
                                <PressableScale
                                    key={template.name}
                                    style={[
                                        styles.option,
                                        isSelected && styles.optionSelected,
                                    ]}
                                    onPress={() => setPending(template.value)}
                                    accessibilityRole="radio"
                                    accessibilityState={{
                                        selected: isSelected,
                                    }}
                                >
                                    <Text
                                        style={[
                                            styles.optionName,
                                            isSelected &&
                                                styles.optionNameSelected,
                                        ]}
                                    >
                                        {template.name}
                                    </Text>
                                    <Text
                                        style={[
                                            styles.optionDescription,
                                            isSelected &&
                                                styles.optionDescriptionSelected,
                                        ]}
                                    >
                                        {template.description}
                                    </Text>
                                </PressableScale>
                            );
                        })}
                    </ScrollView>
                    <PrimaryButton
                        label="Use this prompt"
                        onPress={handleUsePrompt}
                        style={{ marginTop: 16 }}
                    />
                </Animated.View>
                {confirming && (
                    <ConfirmCard
                        icon={
                            <ListIcon
                                color={colors.sage}
                                size={22}
                                strokeWidth={2}
                            />
                        }
                        tileColor={colors.sageFill}
                        title="Replace what you've written?"
                        body="Using this prompt will remove the text already in your journal entry. This can't be undone."
                        confirmLabel="Use this prompt"
                        confirmColor={colors.sage}
                        onConfirm={() => {
                            setConfirming(false);
                            onChoose(pending);
                        }}
                        onCancel={() => setConfirming(false)}
                    />
                )}
            </GestureHandlerRootView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: "flex-end",
    },
    scrim: {
        backgroundColor: colors.forest,
    },
    scrimTap: {
        flex: 1,
    },
    sheet: {
        maxHeight: "90%",
        backgroundColor: colors.surface,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        paddingHorizontal: 22,
    },
    // Reaches the sheet's edges so the whole width of the top can be dragged.
    dragArea: {
        marginHorizontal: -22,
        paddingHorizontal: 22,
        paddingTop: 14,
    },
    grabber: {
        alignSelf: "center",
        width: 38,
        height: 5,
        borderRadius: 999,
        backgroundColor: colors.border,
        marginBottom: 16,
    },
    title: {
        ...type.title3,
        letterSpacing: -0.2,
        color: colors.ink,
    },
    subtitle: {
        ...type.subhead,
        fontWeight: "400",
        color: colors.muted,
        marginTop: 2,
        marginBottom: 16,
    },
    list: {
        flexGrow: 0,
        flexShrink: 1,
    },
    listContent: {
        gap: 10,
    },
    option: {
        backgroundColor: colors.sand,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 16,
        paddingVertical: 15,
        paddingHorizontal: 16,
    },
    optionSelected: {
        backgroundColor: colors.sageFill,
        borderWidth: 1.5,
        borderColor: colors.sage,
    },
    optionName: {
        ...type.callout,
        fontWeight: "700",
        color: colors.ink,
    },
    optionNameSelected: {
        color: colors.forest,
    },
    optionDescription: {
        ...type.footnote,
        color: colors.muted,
        marginTop: 2,
    },
    optionDescriptionSelected: {
        color: colors.sageDeep,
    },
});
