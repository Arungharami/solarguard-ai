#pragma once
#include <cstdint>

namespace solarguard {
// Fixed-point comparison for the illustrative 9.6 kWp dashboard policy.
// Each power is in W; -1 means missing. Only ordered, equally spaced samples.
struct Sample { int32_t target, weather, peer; bool stale; };
enum class Action { defer, check_references, monitor, wait, inspect };
class Monitor {
    bool previous = false;
public:
    void reset() { previous = false; }
    Action step(Sample s) {
        const bool prior = previous;
        reset();
        if (s.stale || s.target < 0 || s.weather < 900 || s.peer < 900)
            return Action::defer;
        const int64_t w=s.weather, p=s.peer, a=s.target;
        if (100*p < 96*w || 100*p > 104*w)
            return Action::check_references;
        previous = (100*a < 94*w && 100*a < 94*p);
        if (!previous) return Action::monitor;
        return prior ? Action::inspect : Action::wait;
    }
};
}
