// The Memory screen (screen 26): both tabs from one request (REQ_F501),
// delete only after a confirmation and only from Historical (REQ_F503,
// CP-53), archive at once without one (CP-53), and no identity fields
// (REQ_F504). The backend is replaced by fakes, so no request leaves the test.
import { fireEvent, render, screen } from "@testing-library/react-native";
import MemoryScreen from "@/app/memory";
import {
    archiveMemory,
    deleteMemory,
    editMemory,
    listMemories,
    restoreMemory,
} from "@/lib/api";
import type { Memory } from "@/types/api";

jest.mock("expo-router", () => ({
    router: { back: jest.fn(), push: jest.fn() },
}));

jest.mock("@/lib/api", () => ({
    listMemories: jest.fn(),
    editMemory: jest.fn(),
    archiveMemory: jest.fn(),
    restoreMemory: jest.fn(),
    deleteMemory: jest.fn(),
}));

function fact(
    id: string,
    fact_text: string,
    status: Memory["status"],
): Memory {
    return {
        id,
        fact_text,
        category: "durable",
        status,
        created_at: "2026-11-20T10:00:00Z",
        updated_at: "2026-11-20T10:00:00Z",
    };
}

const ACTIVE = fact("a1", "Plays badminton on Thursday evenings", "active");
const HISTORICAL = fact("h1", "Was training for a fun run in March", "historical");

beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(listMemories).mockResolvedValue([ACTIVE, HISTORICAL]);
});

// Render the screen and wait for the facts to load
async function openMemory() {
    await render(<MemoryScreen />);
    await screen.findByText(ACTIVE.fact_text);
}

async function openHistorical() {
    await openMemory();
    await fireEvent.press(screen.getByRole("tab", { name: "Historical" }));
    await screen.findByText(HISTORICAL.fact_text);
}

test("REQ_F501: one request fills both tabs", async () => {
    await openMemory();
    expect(screen.queryByText(HISTORICAL.fact_text)).not.toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("tab", { name: "Historical" }));

    expect(await screen.findByText(HISTORICAL.fact_text)).toBeOnTheScreen();
    expect(listMemories).toHaveBeenCalledTimes(1);
});

test("REQ_F504: identity fields never appear on the Memory screen", async () => {
    await openMemory();

    for (const label of ["Name", "University", "Course", "Year of study"]) {
        expect(screen.queryByText(label)).not.toBeOnTheScreen();
    }
});

test("CP-53: an active fact is archived at once, with no confirmation", async () => {
    jest.mocked(archiveMemory).mockResolvedValue({
        ...ACTIVE,
        status: "historical",
    });
    await openMemory();

    await fireEvent.press(
        screen.getByRole("button", {
            name: `Archive memory: ${ACTIVE.fact_text}`,
        }),
    );

    expect(archiveMemory).toHaveBeenCalledWith(ACTIVE.id);
    expect(screen.queryByText("Delete this memory?")).not.toBeOnTheScreen();
});

test("CP-53: active facts offer no delete", async () => {
    await openMemory();
    expect(
        screen.queryByRole("button", { name: /^Delete memory/ }),
    ).not.toBeOnTheScreen();
});

test("REQ_F503: delete asks first, and nothing is deleted until confirmed", async () => {
    await openHistorical();

    await fireEvent.press(
        screen.getByRole("button", {
            name: `Delete memory: ${HISTORICAL.fact_text}`,
        }),
    );

    expect(screen.getByText("Delete this memory?")).toBeOnTheScreen();
    expect(deleteMemory).not.toHaveBeenCalled();
});

test("REQ_F503: cancelling the confirmation keeps the fact", async () => {
    await openHistorical();
    await fireEvent.press(
        screen.getByRole("button", {
            name: `Delete memory: ${HISTORICAL.fact_text}`,
        }),
    );

    await fireEvent.press(screen.getByRole("button", { name: "Cancel" }));

    expect(deleteMemory).not.toHaveBeenCalled();
    expect(screen.queryByText("Delete this memory?")).not.toBeOnTheScreen();
    expect(screen.getByText(HISTORICAL.fact_text)).toBeOnTheScreen();
});

test("REQ_F503: confirming deletes the fact", async () => {
    jest.mocked(deleteMemory).mockResolvedValue(undefined);
    await openHistorical();
    await fireEvent.press(
        screen.getByRole("button", {
            name: `Delete memory: ${HISTORICAL.fact_text}`,
        }),
    );

    await fireEvent.press(screen.getByRole("button", { name: "Delete" }));

    expect(deleteMemory).toHaveBeenCalledWith(HISTORICAL.id);
    expect(screen.queryByText(HISTORICAL.fact_text)).not.toBeOnTheScreen();
});

test("REQ_F505: a historical fact is restored after confirming", async () => {
    jest.mocked(restoreMemory).mockResolvedValue({
        ...HISTORICAL,
        status: "active",
    });
    await openHistorical();

    await fireEvent.press(
        screen.getByRole("button", {
            name: `Restore memory: ${HISTORICAL.fact_text}`,
        }),
    );
    expect(restoreMemory).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole("button", { name: "Restore" }));

    expect(restoreMemory).toHaveBeenCalledWith(HISTORICAL.id);
});

test("REQ_F502: an edit saves the user's own text", async () => {
    jest.mocked(editMemory).mockResolvedValue({
        ...ACTIVE,
        fact_text: "Plays badminton on Friday evenings",
    });
    await openMemory();
    await fireEvent.press(
        screen.getByRole("button", { name: `Edit memory: ${ACTIVE.fact_text}` }),
    );

    await fireEvent.changeText(
        screen.getByDisplayValue(ACTIVE.fact_text),
        "  Plays badminton on Friday evenings  ",
    );
    await fireEvent.press(screen.getByRole("button", { name: "Save" }));

    expect(editMemory).toHaveBeenCalledWith(ACTIVE.id, {
        fact_text: "Plays badminton on Friday evenings",
    });
});
