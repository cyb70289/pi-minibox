import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { miniboxPromptSection } from "../src/prompt.ts";
import type { MiniboxState, MiniboxStatus } from "../src/state.ts";

function statusOf(state: MiniboxState, overrides: Partial<MiniboxStatus> = {}): MiniboxStatus {
    return {
        state,
        platform: "darwin",
        backend: state === "enabled" ? "macos-seatbelt" : undefined,
        executable: state === "enabled" ? "/usr/bin/sandbox-exec" : undefined,
        projectRoot: "/work/project",
        agentDir: "/home/user/.pi",
        configPath: "/home/user/.pi/minibox.json",
        enabledByDefault: true,
        sessionOverride: undefined,
        config: { version: 1, enabled: true, allowWrite: [], allowDevices: [] },
        problems: [],
        notes: [],
        policy: undefined,
        reason: "",
        ...overrides,
    };
}

describe("miniboxPromptSection", () => {
    it("provides a non-empty section only while the sandbox is enforced", () => {
        const section = miniboxPromptSection(statusOf("enabled"));
        assert.ok(section !== undefined && section.trim().length > 0);
        for (const state of ["inactive", "disabled", "unavailable", "failed"] as const) {
            assert.equal(miniboxPromptSection(statusOf(state)), undefined, state);
        }
    });

    it("depends only on the state, so renames and path changes do not invalidate the prompt cache", () => {
        // Pi diffs section text; a section that varied with paths or config
        // would force a system-prompt patch and lose prompt caching.
        const other = miniboxPromptSection(
            statusOf("enabled", {
                projectRoot: "/different/project",
                agentDir: "/other/.pi",
                configPath: "/other/.pi/minibox.json",
                config: { version: 1, enabled: true, allowWrite: ["~/custom/"], allowDevices: [] },
            }),
        );
        assert.equal(miniboxPromptSection(statusOf("enabled")), other);
    });
});
