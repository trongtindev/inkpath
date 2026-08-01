use std::collections::VecDeque;
use std::sync::{Arc, Mutex};

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, State};

use crate::error::{AppError, ErrorCode};

const HISTORY_CAP: usize = 100;

/// Default rotation in degrees for new objects.
pub const DEFAULT_ROTATION_DEG: f32 = 0.0;
/// Default pen ID for new objects.
pub const DEFAULT_PEN_ID: u32 = 0;
/// Default fill toggle for new objects.
pub const DEFAULT_FILL: bool = true;
/// Default hatch angle in degrees for new objects.
pub const DEFAULT_HATCH_ANGLE_DEG: f32 = 45.0;
/// Default is_deleted flag for new objects.
pub const DEFAULT_IS_DELETED: bool = false;

fn default_true() -> bool {
    DEFAULT_FILL
}

fn default_hatch_angle_deg() -> f32 {
    DEFAULT_HATCH_ANGLE_DEG
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum ObjectKind {
    #[serde(rename = "text")]
    Text {
        content: String,
        #[serde(rename = "fontFamily")]
        font_family: String,
        #[serde(rename = "fontSizeMm")]
        font_size_mm: f64,
        #[serde(default, rename = "singleLine")]
        single_line: bool,
    },
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DocumentObject {
    pub id: String,
    pub x_mm: f64,
    pub y_mm: f64,
    #[serde(default)]
    pub rotation_deg: f32,
    #[serde(default)]
    pub pen_id: u32,
    #[serde(default = "default_true")]
    pub fill: bool,
    #[serde(default = "default_hatch_angle_deg")]
    pub hatch_angle_deg: f32,
    #[serde(default)]
    pub is_deleted: bool,
    pub kind: ObjectKind,
}

impl DocumentObject {
    /// Short human-readable description for GCode comments and the object
    /// list header. Truncates long text content to keep comments readable.
    pub fn display_name(&self) -> String {
        match &self.kind {
            ObjectKind::Text { content, .. } => {
                let trimmed = content.trim();
                const MAX_LEN: usize = 40;
                if trimmed.chars().count() <= MAX_LEN {
                    trimmed.to_string()
                } else {
                    let truncated: String = trimmed.chars().take(MAX_LEN).collect();
                    format!("{truncated}…")
                }
            }
        }
    }
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DocumentSnapshot {
    pub objects: Vec<DocumentObject>,
    pub selected_id: Option<String>,
    pub can_undo: bool,
    pub can_redo: bool,
}

#[derive(Debug, Clone)]
pub struct HistoryEntry {
    pub objects: Arc<Vec<DocumentObject>>,
}

#[derive(Debug)]
pub struct DocumentState {
    pub objects: Vec<DocumentObject>,
    selected_id: Option<String>,
    next_id: u64,
    history: VecDeque<HistoryEntry>,
    live_index: usize,
    mark_index: Option<usize>,
}

impl Default for DocumentState {
    fn default() -> Self {
        let mut history = VecDeque::new();
        history.push_back(HistoryEntry {
            objects: Arc::new(Vec::new()),
        });
        Self {
            objects: Vec::new(),
            selected_id: None,
            next_id: 0,
            history,
            live_index: 0,
            mark_index: None,
        }
    }
}

impl DocumentState {
    fn next_id(&mut self) -> String {
        let id = format!("obj-{}", self.next_id);
        self.next_id += 1;
        id
    }

    fn snapshot(&self) -> DocumentSnapshot {
        let objects: Vec<DocumentObject> = self
            .objects
            .iter()
            .filter(|o| !o.is_deleted)
            .cloned()
            .collect();
        DocumentSnapshot {
            objects,
            selected_id: self.selected_id.clone(),
            can_undo: self.live_index > 0,
            can_redo: self.live_index + 1 < self.history.len(),
        }
    }

    fn record(&mut self) {
        self.history.truncate(self.live_index + 1);
        self.history.push_back(HistoryEntry {
            objects: Arc::new(self.objects.clone()),
        });
        self.live_index += 1;
        while self.history.len() > HISTORY_CAP {
            self.history.pop_front();
            self.live_index = self.live_index.saturating_sub(1);
        }
    }

    fn restore(&mut self, index: usize) {
        if let Some(entry) = self.history.get(index) {
            self.objects = entry.objects.as_ref().clone();
        }
    }

    pub fn add_text_object(
        &mut self,
        x_mm: f64,
        y_mm: f64,
        content: String,
        font_family: String,
        font_size_mm: f64,
        single_line: bool,
    ) -> Result<DocumentSnapshot, AppError<DocumentErrorCode>> {
        if font_size_mm <= 0.0 {
            return Err(AppError::new(DocumentErrorCode::InvalidFontSize));
        }
        let id = self.next_id();
        let object = DocumentObject {
            id,
            x_mm,
            y_mm,
            rotation_deg: DEFAULT_ROTATION_DEG,
            pen_id: DEFAULT_PEN_ID,
            fill: DEFAULT_FILL,
            hatch_angle_deg: DEFAULT_HATCH_ANGLE_DEG,
            is_deleted: DEFAULT_IS_DELETED,
            kind: ObjectKind::Text {
                content,
                font_family,
                font_size_mm,
                single_line,
            },
        };
        self.objects.push(object);
        self.record();
        Ok(self.snapshot())
    }

    pub fn update_object(
        &mut self,
        object: DocumentObject,
    ) -> Result<DocumentSnapshot, AppError<DocumentErrorCode>> {
        match &object.kind {
            ObjectKind::Text { font_size_mm, .. } => {
                if *font_size_mm <= 0.0 {
                    return Err(AppError::new(DocumentErrorCode::InvalidFontSize));
                }
            }
        }
        let idx = self
            .objects
            .iter()
            .position(|o| o.id == object.id)
            .ok_or_else(|| AppError::new(DocumentErrorCode::ObjectNotFound))?;
        self.objects[idx] = object;
        self.record();
        Ok(self.snapshot())
    }

    pub fn delete_object(
        &mut self,
        id: String,
    ) -> Result<DocumentSnapshot, AppError<DocumentErrorCode>> {
        let idx = self
            .objects
            .iter()
            .position(|o| o.id == id)
            .ok_or_else(|| AppError::new(DocumentErrorCode::ObjectNotFound))?;
        self.objects[idx].is_deleted = true;
        self.record();
        Ok(self.snapshot())
    }

    pub fn clone_object(
        &mut self,
        id: String,
        offset_mm: f64,
    ) -> Result<DocumentSnapshot, AppError<DocumentErrorCode>> {
        let idx = self
            .objects
            .iter()
            .position(|o| o.id == id)
            .ok_or_else(|| AppError::new(DocumentErrorCode::ObjectNotFound))?;
        let source = self.objects[idx].clone();
        let new_id = self.next_id();
        let cloned = DocumentObject {
            id: new_id,
            x_mm: source.x_mm + offset_mm,
            y_mm: source.y_mm + offset_mm,
            rotation_deg: source.rotation_deg,
            pen_id: source.pen_id,
            fill: source.fill,
            hatch_angle_deg: source.hatch_angle_deg,
            is_deleted: false,
            kind: source.kind,
        };
        self.objects.push(cloned);
        self.record();
        Ok(self.snapshot())
    }

    pub fn set_selection(&mut self, id: Option<String>) -> DocumentSnapshot {
        self.selected_id = id;
        self.snapshot()
    }

    pub fn undo(&mut self) -> DocumentSnapshot {
        if self.live_index > 0 {
            self.live_index -= 1;
            self.restore(self.live_index);
        }
        self.snapshot()
    }

    pub fn redo(&mut self) -> DocumentSnapshot {
        if self.live_index + 1 < self.history.len() {
            self.live_index += 1;
            self.restore(self.live_index);
        }
        self.snapshot()
    }

    pub fn mark_history(&mut self) {
        self.mark_index = Some(self.live_index);
    }

    pub fn bail_to_mark(&mut self) -> DocumentSnapshot {
        if let Some(m) = self.mark_index.take() {
            if m < self.history.len() {
                self.history.truncate(m + 1);
                self.restore(m);
                self.live_index = m;
            }
        }
        self.snapshot()
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
pub enum DocumentErrorCode {
    #[serde(rename = "object-not-found")]
    ObjectNotFound,
    #[serde(rename = "invalid-font-size")]
    InvalidFontSize,
}

impl ErrorCode for DocumentErrorCode {}

impl DocumentErrorCode {
    pub const ALL: [DocumentErrorCode; 2] = [
        DocumentErrorCode::ObjectNotFound,
        DocumentErrorCode::InvalidFontSize,
    ];
}

#[tauri::command]
pub fn document_error_codes() -> Vec<DocumentErrorCode> {
    DocumentErrorCode::ALL.to_vec()
}

#[tauri::command]
pub fn list_objects(state: State<'_, Mutex<DocumentState>>) -> DocumentSnapshot {
    let state = state.lock().expect("DocumentState mutex poisoned");
    state.snapshot()
}

#[tauri::command]
pub fn add_text_object(
    state: State<'_, Mutex<DocumentState>>,
    x_mm: f64,
    y_mm: f64,
    content: String,
    font_family: String,
    font_size_mm: f64,
    single_line: bool,
) -> Result<DocumentSnapshot, AppError<DocumentErrorCode>> {
    let mut state = state.lock().expect("DocumentState mutex poisoned");
    state.add_text_object(x_mm, y_mm, content, font_family, font_size_mm, single_line)
}

#[tauri::command]
pub fn update_object(
    state: State<'_, Mutex<DocumentState>>,
    object: DocumentObject,
) -> Result<DocumentSnapshot, AppError<DocumentErrorCode>> {
    let mut state = state.lock().expect("DocumentState mutex poisoned");
    state.update_object(object)
}

#[tauri::command]
pub fn delete_object(
    state: State<'_, Mutex<DocumentState>>,
    id: String,
) -> Result<DocumentSnapshot, AppError<DocumentErrorCode>> {
    let mut state = state.lock().expect("DocumentState mutex poisoned");
    state.delete_object(id)
}

#[tauri::command]
pub fn clone_object(
    app: AppHandle,
    state: State<'_, Mutex<DocumentState>>,
    id: String,
) -> Result<DocumentSnapshot, AppError<DocumentErrorCode>> {
    let settings = crate::settings::read_settings_from_disk(&app).map_err(|e| {
        tracing::error!(source = %format!("{:?}", e), "failed to read settings for clone offset");
        AppError::new(DocumentErrorCode::ObjectNotFound)
    })?;
    let mut state = state.lock().expect("DocumentState mutex poisoned");
    state.clone_object(id, settings.machine.clone_offset_mm)
}

#[tauri::command]
pub fn set_selection(
    state: State<'_, Mutex<DocumentState>>,
    id: Option<String>,
) -> Result<DocumentSnapshot, AppError<DocumentErrorCode>> {
    let mut state = state.lock().expect("DocumentState mutex poisoned");
    Ok(state.set_selection(id))
}

#[tauri::command]
pub fn undo(
    state: State<'_, Mutex<DocumentState>>,
) -> Result<DocumentSnapshot, AppError<DocumentErrorCode>> {
    let mut state = state.lock().expect("DocumentState mutex poisoned");
    Ok(state.undo())
}

#[tauri::command]
pub fn redo(
    state: State<'_, Mutex<DocumentState>>,
) -> Result<DocumentSnapshot, AppError<DocumentErrorCode>> {
    let mut state = state.lock().expect("DocumentState mutex poisoned");
    Ok(state.redo())
}

#[tauri::command]
pub fn mark_history(state: State<'_, Mutex<DocumentState>>) {
    let mut state = state.lock().expect("DocumentState mutex poisoned");
    state.mark_history();
}

#[tauri::command]
pub fn bail_to_mark(
    state: State<'_, Mutex<DocumentState>>,
) -> Result<DocumentSnapshot, AppError<DocumentErrorCode>> {
    let mut state = state.lock().expect("DocumentState mutex poisoned");
    Ok(state.bail_to_mark())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn document_error_code_serializes_to_kebab_case() {
        assert_eq!(
            serde_json::to_string(&DocumentErrorCode::ObjectNotFound).unwrap(),
            "\"object-not-found\""
        );
        assert_eq!(
            serde_json::to_string(&DocumentErrorCode::InvalidFontSize).unwrap(),
            "\"invalid-font-size\""
        );
    }

    #[test]
    fn document_error_codes_covers_every_variant() {
        assert_eq!(document_error_codes().len(), DocumentErrorCode::ALL.len());
    }

    #[test]
    fn object_kind_serializes_with_camel_case_fields() {
        let kind = ObjectKind::Text {
            content: "Hello".to_string(),
            font_family: "Arial".to_string(),
            font_size_mm: 10.0,
            single_line: false,
        };
        let json = serde_json::to_value(&kind).unwrap();
        assert_eq!(
            json,
            serde_json::json!({
                "kind": "text",
                "content": "Hello",
                "fontFamily": "Arial",
                "fontSizeMm": 10.0,
                "singleLine": false,
            })
        );
    }

    #[test]
    fn document_object_serializes_with_camel_case_fields() {
        let object = DocumentObject {
            id: "obj-0".to_string(),
            x_mm: 10.0,
            y_mm: 20.0,
            rotation_deg: 0.0,
            pen_id: 0,
            fill: true,
            hatch_angle_deg: 45.0,
            is_deleted: false,
            kind: ObjectKind::Text {
                content: "Hello".to_string(),
                font_family: "Arial".to_string(),
                font_size_mm: 10.0,
                single_line: false,
            },
        };
        let json = serde_json::to_value(&object).unwrap();
        assert_eq!(
            json,
            serde_json::json!({
                "id": "obj-0",
                "xMm": 10.0,
                "yMm": 20.0,
                "rotationDeg": 0.0,
                "penId": 0,
                "fill": true,
                "hatchAngleDeg": 45.0,
                "isDeleted": false,
                "kind": {
                    "kind": "text",
                    "content": "Hello",
                    "fontFamily": "Arial",
                    "fontSizeMm": 10.0,
                    "singleLine": false,
                },
            })
        );
    }

    #[test]
    fn default_state_is_empty() {
        let state = DocumentState::default();
        let snap = state.snapshot();
        assert!(snap.objects.is_empty());
        assert!(snap.selected_id.is_none());
        assert!(!snap.can_undo);
        assert!(!snap.can_redo);
    }

    #[test]
    fn add_text_object_assigns_unique_incrementing_ids() {
        let mut state = DocumentState::default();
        state
            .add_text_object(0.0, 0.0, "A".to_string(), "Arial".to_string(), 10.0, false)
            .unwrap();
        state
            .add_text_object(0.0, 0.0, "B".to_string(), "Arial".to_string(), 10.0, false)
            .unwrap();
        let snap = state
            .add_text_object(0.0, 0.0, "C".to_string(), "Arial".to_string(), 10.0, false)
            .unwrap();
        let ids: Vec<&str> = snap.objects.iter().map(|o| o.id.as_str()).collect();
        assert_eq!(ids, vec!["obj-0", "obj-1", "obj-2"]);
    }

    #[test]
    fn add_text_object_sets_defaults_for_backend_owned_fields() {
        let mut state = DocumentState::default();
        let snap = state
            .add_text_object(
                10.0,
                20.0,
                "Hi".to_string(),
                "Arial".to_string(),
                12.0,
                false,
            )
            .unwrap();
        assert_eq!(snap.objects.len(), 1);
        let obj = &snap.objects[0];
        assert_eq!(obj.x_mm, 10.0);
        assert_eq!(obj.y_mm, 20.0);
        assert_eq!(obj.rotation_deg, DEFAULT_ROTATION_DEG);
        assert_eq!(obj.pen_id, DEFAULT_PEN_ID);
        assert!(obj.fill);
        assert_eq!(obj.hatch_angle_deg, DEFAULT_HATCH_ANGLE_DEG);
        assert!(!obj.is_deleted);
        match &obj.kind {
            ObjectKind::Text {
                content,
                font_family,
                font_size_mm,
                single_line,
            } => {
                assert_eq!(content, "Hi");
                assert_eq!(font_family, "Arial");
                assert_eq!(*font_size_mm, 12.0);
                assert!(!single_line);
            }
        }
    }

    #[test]
    fn add_text_object_rejects_zero_font_size() {
        let mut state = DocumentState::default();
        let err = state
            .add_text_object(0.0, 0.0, "A".to_string(), "Arial".to_string(), 0.0, false)
            .unwrap_err();
        assert_eq!(err.code, DocumentErrorCode::InvalidFontSize);
    }

    #[test]
    fn add_text_object_rejects_negative_font_size() {
        let mut state = DocumentState::default();
        let err = state
            .add_text_object(0.0, 0.0, "A".to_string(), "Arial".to_string(), -5.0, false)
            .unwrap_err();
        assert_eq!(err.code, DocumentErrorCode::InvalidFontSize);
    }

    #[test]
    fn update_object_errors_on_unknown_id() {
        let mut state = DocumentState::default();
        let object = DocumentObject {
            id: "nonexistent".to_string(),
            x_mm: 0.0,
            y_mm: 0.0,
            rotation_deg: 0.0,
            pen_id: 0,
            fill: true,
            hatch_angle_deg: 45.0,
            is_deleted: false,
            kind: ObjectKind::Text {
                content: "A".to_string(),
                font_family: "Arial".to_string(),
                font_size_mm: 10.0,
                single_line: false,
            },
        };
        let err = state.update_object(object).unwrap_err();
        assert_eq!(err.code, DocumentErrorCode::ObjectNotFound);
    }

    #[test]
    fn update_object_rejects_invalid_font_size() {
        let mut state = DocumentState::default();
        state
            .add_text_object(0.0, 0.0, "A".to_string(), "Arial".to_string(), 10.0, false)
            .unwrap();
        let object = DocumentObject {
            id: "obj-0".to_string(),
            x_mm: 0.0,
            y_mm: 0.0,
            rotation_deg: 0.0,
            pen_id: 0,
            fill: true,
            hatch_angle_deg: 45.0,
            is_deleted: false,
            kind: ObjectKind::Text {
                content: "A".to_string(),
                font_family: "Arial".to_string(),
                font_size_mm: 0.0,
                single_line: false,
            },
        };
        let err = state.update_object(object).unwrap_err();
        assert_eq!(err.code, DocumentErrorCode::InvalidFontSize);
    }

    #[test]
    fn update_object_replaces_fields() {
        let mut state = DocumentState::default();
        state
            .add_text_object(0.0, 0.0, "A".to_string(), "Arial".to_string(), 10.0, false)
            .unwrap();
        let updated = DocumentObject {
            id: "obj-0".to_string(),
            x_mm: 50.0,
            y_mm: 60.0,
            rotation_deg: 0.0,
            pen_id: 2,
            fill: false,
            hatch_angle_deg: 30.0,
            is_deleted: false,
            kind: ObjectKind::Text {
                content: "B".to_string(),
                font_family: "Helvetica".to_string(),
                font_size_mm: 20.0,
                single_line: false,
            },
        };
        let snap = state.update_object(updated).unwrap();
        let obj = &snap.objects[0];
        assert_eq!(obj.x_mm, 50.0);
        assert_eq!(obj.y_mm, 60.0);
        assert_eq!(obj.pen_id, 2);
        assert!(!obj.fill);
        assert_eq!(obj.hatch_angle_deg, 30.0);
        match &obj.kind {
            ObjectKind::Text {
                content,
                font_family,
                font_size_mm,
                ..
            } => {
                assert_eq!(content, "B");
                assert_eq!(font_family, "Helvetica");
                assert_eq!(*font_size_mm, 20.0);
            }
        }
    }

    #[test]
    fn delete_object_errors_on_unknown_id() {
        let mut state = DocumentState::default();
        let err = state.delete_object("nonexistent".to_string()).unwrap_err();
        assert_eq!(err.code, DocumentErrorCode::ObjectNotFound);
    }

    #[test]
    fn delete_object_soft_deletes_and_filters_from_snapshot() {
        let mut state = DocumentState::default();
        state
            .add_text_object(0.0, 0.0, "A".to_string(), "Arial".to_string(), 10.0, false)
            .unwrap();
        let snap = state.delete_object("obj-0".to_string()).unwrap();
        assert!(snap.objects.is_empty());
        assert_eq!(state.objects.len(), 1);
        assert!(state.objects[0].is_deleted);
    }

    #[test]
    fn clone_object_errors_on_unknown_id() {
        let mut state = DocumentState::default();
        let err = state
            .clone_object("nonexistent".to_string(), 10.0)
            .unwrap_err();
        assert_eq!(err.code, DocumentErrorCode::ObjectNotFound);
    }

    #[test]
    fn clone_object_preserves_kind_pen_id_fill_hatch_angle_and_offsets_position() {
        let mut state = DocumentState::default();
        state
            .add_text_object(
                10.0,
                20.0,
                "Hello".to_string(),
                "Arial".to_string(),
                12.0,
                false,
            )
            .unwrap();
        let snap = state.clone_object("obj-0".to_string(), 10.0).unwrap();
        assert_eq!(snap.objects.len(), 2);
        let original = &snap.objects[0];
        let cloned = &snap.objects[1];
        assert_eq!(cloned.id, "obj-1");
        assert_eq!(cloned.x_mm, 20.0);
        assert_eq!(cloned.y_mm, 30.0);
        assert_eq!(cloned.rotation_deg, original.rotation_deg);
        assert_eq!(cloned.pen_id, original.pen_id);
        assert_eq!(cloned.fill, original.fill);
        assert_eq!(cloned.hatch_angle_deg, original.hatch_angle_deg);
        match (&original.kind, &cloned.kind) {
            (
                ObjectKind::Text {
                    font_family: of,
                    font_size_mm: os,
                    ..
                },
                ObjectKind::Text {
                    font_family: cf,
                    font_size_mm: cs,
                    ..
                },
            ) => {
                assert_eq!(cf, of);
                assert_eq!(cs, os);
            }
        }
    }

    #[test]
    fn set_selection_is_ephemeral_and_does_not_record_history() {
        let mut state = DocumentState::default();
        state
            .add_text_object(0.0, 0.0, "A".to_string(), "Arial".to_string(), 10.0, false)
            .unwrap();
        let history_len_before = state.history.len();
        let live_index_before = state.live_index;
        let snap = state.set_selection(Some("obj-0".to_string()));
        assert_eq!(state.history.len(), history_len_before);
        assert_eq!(state.live_index, live_index_before);
        assert_eq!(snap.selected_id, Some("obj-0".to_string()));
    }

    #[test]
    fn undo_after_add_returns_to_empty() {
        let mut state = DocumentState::default();
        state
            .add_text_object(0.0, 0.0, "A".to_string(), "Arial".to_string(), 10.0, false)
            .unwrap();
        let snap = state.undo();
        assert!(snap.objects.is_empty());
        assert!(!snap.can_undo);
        assert!(snap.can_redo);
    }

    #[test]
    fn redo_after_undo_restores_object() {
        let mut state = DocumentState::default();
        state
            .add_text_object(0.0, 0.0, "A".to_string(), "Arial".to_string(), 10.0, false)
            .unwrap();
        state.undo();
        let snap = state.redo();
        assert_eq!(snap.objects.len(), 1);
        assert!(snap.can_undo);
        assert!(!snap.can_redo);
    }

    #[test]
    fn undo_after_delete_resurrects_object() {
        let mut state = DocumentState::default();
        state
            .add_text_object(0.0, 0.0, "A".to_string(), "Arial".to_string(), 10.0, false)
            .unwrap();
        state.delete_object("obj-0".to_string()).unwrap();
        let snap = state.undo();
        assert_eq!(snap.objects.len(), 1);
        assert_eq!(snap.objects[0].id, "obj-0");
        assert!(!snap.objects[0].is_deleted);
    }

    #[test]
    fn bail_to_mark_restores_to_mark_point() {
        let mut state = DocumentState::default();
        state
            .add_text_object(0.0, 0.0, "A".to_string(), "Arial".to_string(), 10.0, false)
            .unwrap();
        state.mark_history();
        state
            .add_text_object(
                10.0,
                10.0,
                "B".to_string(),
                "Arial".to_string(),
                10.0,
                false,
            )
            .unwrap();
        let snap = state.bail_to_mark();
        assert_eq!(snap.objects.len(), 1);
        assert_eq!(snap.objects[0].id, "obj-0");
        assert!(!snap.can_redo);
    }

    #[test]
    fn mark_history_does_not_record() {
        let mut state = DocumentState::default();
        state
            .add_text_object(0.0, 0.0, "A".to_string(), "Arial".to_string(), 10.0, false)
            .unwrap();
        let history_len_before = state.history.len();
        let live_index_before = state.live_index;
        state.mark_history();
        assert_eq!(state.history.len(), history_len_before);
        assert_eq!(state.live_index, live_index_before);
        assert_eq!(state.mark_index, Some(live_index_before));
    }

    #[test]
    fn undo_at_initial_state_is_noop() {
        let mut state = DocumentState::default();
        let snap = state.undo();
        assert!(snap.objects.is_empty());
        assert!(!snap.can_undo);
        assert!(!snap.can_redo);
    }

    #[test]
    fn redo_at_latest_state_is_noop() {
        let mut state = DocumentState::default();
        state
            .add_text_object(0.0, 0.0, "A".to_string(), "Arial".to_string(), 10.0, false)
            .unwrap();
        let snap = state.redo();
        assert_eq!(snap.objects.len(), 1);
        assert!(snap.can_undo);
        assert!(!snap.can_redo);
    }

    #[test]
    fn history_cap_drops_oldest_after_101_records() {
        let mut state = DocumentState::default();
        for i in 0..101 {
            state
                .add_text_object(
                    0.0,
                    0.0,
                    format!("text{}", i),
                    "Arial".to_string(),
                    10.0,
                    false,
                )
                .unwrap();
        }
        assert_eq!(state.history.len(), HISTORY_CAP);
        while state.live_index > 0 {
            state.undo();
        }
        assert!(!state.objects.is_empty());
    }

    #[test]
    fn can_undo_and_can_redo_flags_correct_after_each_op() {
        let mut state = DocumentState::default();

        let snap = state.snapshot();
        assert!(!snap.can_undo);
        assert!(!snap.can_redo);

        let snap = state
            .add_text_object(0.0, 0.0, "A".to_string(), "Arial".to_string(), 10.0, false)
            .unwrap();
        assert!(snap.can_undo);
        assert!(!snap.can_redo);

        let snap = state.undo();
        assert!(!snap.can_undo);
        assert!(snap.can_redo);

        let snap = state.redo();
        assert!(snap.can_undo);
        assert!(!snap.can_redo);
    }
}
