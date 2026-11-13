import { ComponentRef, RefObject, useEffect, useRef } from "react";
import {
    Dimensions,
    Keyboard,
    NativeScrollEvent,
    NativeSyntheticEvent,
    ScrollView,
    View,
} from "react-native";
import { useReducedMotion } from "react-native-reanimated";

// Keeps the card being edited in the middle of the space above the keyboard,
// instead of pressed against the keyboard's top edge. Used by the inline
// edit cards on screens 23 and 26.
//
// The screen gives the ScrollView scrollRef and onScroll, gives the open
// card cardRef and onCardLayout, and adds roomBelow to the list's bottom
// padding while a card is open, so even the last card can rise that far.
// What a card's ref prop takes: the native view behind <View>
export type CardRef = RefObject<ComponentRef<typeof View> | null>;

export function useCentreOnKeyboard() {
    const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
    const cardRef: CardRef = useRef(null);
    const scrollY = useRef(0);
    const reduceMotion = useReducedMotion();

    function centre(keyboardHeight: number) {
        const card = cardRef.current;
        if (card === null) return;
        // Where the card is on screen now, and where it should be
        card.measureInWindow((_x, y, _width, height) => {
            const visible = Dimensions.get("window").height - keyboardHeight;
            const target = Math.max((visible - height) / 2, 0);
            scrollRef.current?.scrollTo({
                y: Math.max(scrollY.current + y - target, 0),
                animated: !reduceMotion,
            });
        });
    }

    // The keyboard opens when the card's input focuses
    useEffect(() => {
        const sub = Keyboard.addListener("keyboardDidShow", (event) => {
            // Wait a frame so KeyboardAvoidingView has made room first
            requestAnimationFrame(() => centre(event.endCoordinates.height));
        });
        return () => sub.remove();
    });

    // A card opened, or grew a line, while the keyboard was already up
    function onCardLayout() {
        const metrics = Keyboard.metrics();
        if (Keyboard.isVisible() && metrics) {
            centre(metrics.height);
        }
    }

    function onScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
        scrollY.current = event.nativeEvent.contentOffset.y;
    }

    return {
        scrollRef,
        cardRef,
        onScroll,
        onCardLayout,
        roomBelow: Dimensions.get("window").height / 2,
    };
}
