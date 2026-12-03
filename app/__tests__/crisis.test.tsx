// The crisis content is fixed, never generated, and needs no AI text
// (REQ_F403, REQ_F404, REQ_F405). The backend sends the two hotlines with a
// crisis result; the app's own directory is bundled, so it works offline.
import { Linking } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { CrisisView } from "@/components/crisis-view";
import {
    CRISIS_LINES,
    EMOTIONAL_SUPPORT_LINES,
} from "@/content/hotlines";
import type { Hotline } from "@/types/api";

// Exactly what the backend sends with a crisis result (CRISIS_HOTLINES in main.py)
const HOTLINES: Hotline[] = [
    {
        name: "MIASA Crisis Helpline",
        number: "1800-180-066",
        hours: "24 hours · free and confidential",
    },
    {
        name: "Befrienders KL",
        number: "03-7627 2929",
        hours: "24 hours · emotional support",
    },
];

// The static crisis layout's message, used when no AI response could be written
const STATIC_MESSAGE =
    "If things feel like too much, please reach out. These lines are free, confidential, and open 24 hours.";

async function renderStaticCrisis() {
    await render(
        <CrisisView
            heading="Support is always here"
            message={STATIC_MESSAGE}
            hotlines={HOTLINES}
            onHome={() => {}}
        />,
    );
}

describe("the bundled crisis directory", () => {
    test("REQ_F403: the crisis group has exactly MIASA and Befrienders KL", () => {
        const lines = CRISIS_LINES.map((line) => [line.name, line.number]);
        expect(lines).toEqual([
            ["MIASA Crisis Helpline", "1800-180-066"],
            ["Befrienders KL", "03-7627 2929"],
        ]);
    });

    test("Talian Kasih is in the directory only, not with the crisis lines", () => {
        const crisisNames = CRISIS_LINES.map((line) => line.name);
        expect(crisisNames).not.toContain("Talian Kasih");
        expect(EMOTIONAL_SUPPORT_LINES.map((line) => line.number)).toEqual([
            "15999",
        ]);
    });
});

describe("the crisis screen", () => {
    test("REQ_F405: with no AI response, both hotlines still show", async () => {
        await renderStaticCrisis();

        expect(screen.getByText(STATIC_MESSAGE)).toBeOnTheScreen();
        expect(screen.getByText("1800-180-066")).toBeOnTheScreen();
        expect(screen.getByText("03-7627 2929")).toBeOnTheScreen();
    });

    test("REQ_F404: tapping a hotline dials its number", async () => {
        const openURL = jest
            .spyOn(Linking, "openURL")
            .mockResolvedValue(undefined);
        await renderStaticCrisis();

        await fireEvent.press(
            screen.getByRole("button", {
                name: "Call MIASA Crisis Helpline, 1800-180-066",
            }),
        );

        expect(openURL).toHaveBeenCalledWith("tel:1800180066");
        openURL.mockRestore();
    });

    test("the 999 line is plain text, not a tap target", async () => {
        await renderStaticCrisis();

        const line = screen.getByText("If you're in immediate danger, call 999.");
        expect(line).toBeOnTheScreen();
        expect(
            screen.queryByRole("button", { name: /999/ }),
        ).not.toBeOnTheScreen();
    });
});
