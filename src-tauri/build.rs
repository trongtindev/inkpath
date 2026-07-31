fn main() {
    tauri_typegen::BuildSystem::generate_at_build_time()
        .expect("failed to generate TypeScript bindings via tauri-typegen");

    tauri_build::build()
}
