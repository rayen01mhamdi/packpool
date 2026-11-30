package com.packpool.api.support;

import java.util.List;

public final class AssistantViews {

    private AssistantViews() {
    }

    public enum Mode {
        AI,
        LOCAL_HELP
    }

    public record Action(String label, AssistantTarget target) {
    }

    public record Reply(String answer, Mode mode, String notice, List<Action> actions) {
    }
}
