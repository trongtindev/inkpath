use std::collections::HashMap;

use serde::Serialize;

/// Marks a type as a domain's own error code enum. Each domain (e.g.
/// `SettingsErrorCode` in `settings.rs`) defines and owns its own code enum,
/// naming its failure cases, `#[serde(rename)]`s, and typegen-bait command,
/// and only needs to implement this trait to plug into the generic
/// `AppError<C>` envelope below. This module never names a specific code
/// itself; see the "Backend error convention" note in AGENTS.md.
pub trait ErrorCode: Serialize + std::fmt::Debug {}

/// The shape every fallible `#[tauri::command]` in this app returns as its
/// `Err` directly (Tauri serializes it over IPC on its own - no manual
/// JSON-encoding needed, see `from_source` below for why nothing extra is
/// required to plug this into a command signature). Generic over `C` so
/// this module never needs to know which domain's code enum is in play -
/// it's the base every domain builds on, never the other way around. `code`
/// identifies what went wrong; `params` carries only values the frontend's
/// translated message needs to interpolate - never a human-readable
/// sentence or raw error text, that's what `from_source` logs instead of
/// forwarding to the frontend.
#[derive(Debug, Clone, Serialize)]
pub struct AppError<C: ErrorCode> {
    pub code: C,
    pub params: HashMap<String, String>,
}

impl<C: ErrorCode> AppError<C> {
    /// `pub(crate)`, not part of this module's public surface - domains
    /// never freehand-construct an `AppError`. Instead this module owns a
    /// small number of generic constructors below, one per distinct error
    /// *shape*, built on this primitive; domains call the matching shape
    /// constructor directly with their own code. Each domain owns its own
    /// *code type* too, not just the specific variant, since this module
    /// has no business knowing another domain's codes.
    pub(crate) fn new(code: C) -> Self {
        Self {
            code,
            params: HashMap::new(),
        }
    }

    /// Generic constructor for the "wrap a lower-level source error" shape -
    /// the shape every current domain code needs. Domains call this
    /// directly with their own code, e.g.
    /// `.map_err(|e| AppError::from_source(SettingsErrorCode::SettingsReadFailed, e))?`.
    /// `source` is logged here, not carried in `params` - raw OS/library
    /// error text reads as an English sentence, which the frontend must
    /// never receive (only `code` picks the translated message). This is
    /// the one chokepoint every domain's fallible conversions pass through,
    /// so it's also the one place that needs to log for all of them.
    pub(crate) fn from_source(code: C, source: impl ToString) -> Self {
        tracing::error!(code = ?code, source = %source.to_string(), "command failed");
        Self::new(code)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    // A throwaway code type, local to this test module, so these tests
    // prove `AppError<C>`/`from_source` are actually generic rather than
    // secretly depending on a real domain's enum.
    #[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
    #[serde(rename_all = "kebab-case")]
    enum TestErrorCode {
        SomethingFailed,
    }

    impl ErrorCode for TestErrorCode {}

    #[test]
    fn from_source_never_forwards_the_source_text_to_params() {
        let err = AppError::from_source(TestErrorCode::SomethingFailed, "permission denied");
        assert_eq!(err.code, TestErrorCode::SomethingFailed);
        assert!(err.params.is_empty());
    }
}
